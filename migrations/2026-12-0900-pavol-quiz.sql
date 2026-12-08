BEGIN;

ALTER TABLE public.admin_users DROP CONSTRAINT admin_users_permissions_check;
ALTER TABLE public.admin_users ADD CONSTRAINT admin_users_permissions_check CHECK (
    array_position(permissions, NULL) IS NULL AND permissions <@ ARRAY[
        'workshops','community','articles','studio','contacts','shortener','discount-codes','messages','agents','chats',
        'shortener:view','shortener:create','shortener:update','shortener:delete','shortener:clicks',
        'promptbook-licensing','promptbook-subscriptions','api-keys','pavol-quiz'
    ]::text[]
);

CREATE TABLE public.pavol_quiz_runs (
    id uuid PRIMARY KEY,
    key_hash text NOT NULL CHECK (key_hash ~ '^[0-9a-f]{64}$'),
    host text NOT NULL CHECK (host IN ('pavolhejny.cz', 'pavolhejny.com')),
    total integer NOT NULL CHECK (total > 0),
    started_at timestamptz NOT NULL DEFAULT now(),
    last_activity_at timestamptz NOT NULL DEFAULT now(),
    reset_at timestamptz,
    contact_id integer REFERENCES public."Contact"(id) ON DELETE SET NULL
);
CREATE INDEX pavol_quiz_runs_started_idx ON public.pavol_quiz_runs (started_at DESC, id DESC);
CREATE INDEX pavol_quiz_runs_contact_idx ON public.pavol_quiz_runs (contact_id) WHERE contact_id IS NOT NULL;

CREATE TABLE public.pavol_quiz_questions (
    run_id uuid NOT NULL REFERENCES public.pavol_quiz_runs(id) ON DELETE CASCADE,
    position integer NOT NULL CHECK (position >= 0),
    ticket uuid NOT NULL,
    kind text NOT NULL CHECK (kind IN ('human', 'ai')),
    text text NOT NULL,
    source jsonb,
    repeated boolean NOT NULL,
    guess text CHECK (guess IN ('human', 'ai')),
    answered_at timestamptz,
    PRIMARY KEY (run_id, position),
    CHECK ((guess IS NULL) = (answered_at IS NULL)),
    CHECK ((kind = 'human' AND jsonb_typeof(source) IS NOT DISTINCT FROM 'object')
        OR (kind = 'ai' AND source IS NULL))
);
CREATE INDEX pavol_quiz_questions_pending_idx ON public.pavol_quiz_questions (run_id, position) WHERE guess IS NULL;

ALTER TABLE public.pavol_quiz_runs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pavol_quiz_questions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pavol_quiz_runs, public.pavol_quiz_questions FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.pavol_quiz_runs, public.pavol_quiz_questions TO service_role;

CREATE FUNCTION public.pavol_quiz_add_questions(p_run_id uuid, p_start integer, p_slots jsonb)
RETURNS void LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    INSERT INTO public.pavol_quiz_questions (run_id, position, ticket, kind, text, source, repeated)
    SELECT p_run_id, p_start + (slot.number - 1)::integer, (slot.item->>'ticket')::uuid,
        slot.item->>'kind', slot.item->>'text', NULLIF(slot.item->'source', 'null'::jsonb), (slot.item->>'repeated')::boolean
    FROM jsonb_array_elements(p_slots) WITH ORDINALITY AS slot(item, number);
$$;

CREATE FUNCTION public.pavol_quiz_snapshot(p_run_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    run public.pavol_quiz_runs%ROWTYPE;
    current_question public.pavol_quiz_questions%ROWTYPE;
    next_card jsonb;
    score integer;
    first_score integer;
    first_total integer;
BEGIN
    SELECT r.* INTO STRICT run FROM public.pavol_quiz_runs r WHERE r.id = p_run_id;
    SELECT q.* INTO current_question FROM public.pavol_quiz_questions q
        WHERE q.run_id = p_run_id AND q.guess IS NULL ORDER BY q.position LIMIT 1;

    IF FOUND THEN
        SELECT jsonb_build_object('position', q.position, 'ticket', q.ticket, 'text', q.text)
        INTO next_card FROM public.pavol_quiz_questions q
        WHERE q.run_id = p_run_id AND q.position = current_question.position + 1 AND q.guess IS NULL;

        -- The client sees one upcoming card and no verdict, provenance, or corpus identifiers.
        RETURN jsonb_build_object('phase', 'question', 'quizId', run.id, 'total', run.total,
            'position', current_question.position, 'ticket', current_question.ticket, 'text', current_question.text,
            'next', next_card);
    END IF;

    SELECT count(*) FILTER (WHERE q.guess = q.kind), count(*) FILTER (WHERE NOT q.repeated AND q.guess = q.kind),
        count(*) FILTER (WHERE NOT q.repeated)
    INTO score, first_score, first_total FROM public.pavol_quiz_questions q WHERE q.run_id = p_run_id;
    RETURN jsonb_build_object('phase', 'result', 'quizId', run.id, 'total', run.total, 'score', score,
        'firstTime', jsonb_build_object('score', first_score, 'total', first_total),
        'contactSaved', run.contact_id IS NOT NULL);
END;
$$;

-- Every write for a run passes through the same row lock. Replaying a vote or continue never writes it twice.
CREATE FUNCTION public.pavol_quiz_turn(p_action text, p_run_id uuid, p_key_hash text, p_payload jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE
    run public.pavol_quiz_runs%ROWTYPE;
    slot public.pavol_quiz_questions%ROWTYPE;
    slot_count integer := jsonb_array_length(p_payload->'slots');
    requested_total integer := (p_payload->>'total')::integer;
    review_offset integer := (p_payload->>'offset')::integer;
    review_posts jsonb;
    contact integer;
BEGIN
    IF p_action IN ('start', 'reset') THEN
        IF slot_count IS DISTINCT FROM 10 THEN RETURN jsonb_build_object('error', 'invalid'); END IF;
        INSERT INTO public.pavol_quiz_runs (id, key_hash, host, total)
        VALUES (p_run_id, p_key_hash, p_payload->>'host', slot_count)
        ON CONFLICT (id) DO NOTHING;
        IF FOUND THEN
            PERFORM public.pavol_quiz_add_questions(p_run_id, 0, p_payload->'slots');
            IF p_action = 'reset' THEN
                UPDATE public.pavol_quiz_runs SET reset_at = now(), last_activity_at = now()
                WHERE id = (p_payload->>'previousId')::uuid AND key_hash = p_payload->>'previousHash'
                    AND reset_at IS NULL AND id <> p_run_id;
            END IF;
            RETURN public.pavol_quiz_snapshot(p_run_id);
        END IF;
    END IF;

    SELECT r.* INTO run FROM public.pavol_quiz_runs r
    WHERE r.id = p_run_id AND r.key_hash = p_key_hash AND r.reset_at IS NULL FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('error', CASE WHEN p_action IN ('start', 'reset') THEN 'id_unavailable' ELSE 'no_session' END);
    END IF;

    IF p_action IN ('start', 'reset', 'resume') THEN RETURN public.pavol_quiz_snapshot(p_run_id); END IF;

    IF p_action = 'answer' THEN
        SELECT q.* INTO slot FROM public.pavol_quiz_questions q
        WHERE q.run_id = p_run_id AND q.position = (p_payload->>'position')::integer
            AND q.ticket = (p_payload->>'ticket')::uuid AND q.position < run.total;
        IF NOT FOUND THEN RETURN jsonb_build_object('error', 'out_of_order'); END IF;
        IF slot.guess IS NULL THEN
            IF EXISTS (
                SELECT 1 FROM public.pavol_quiz_questions q
                WHERE q.run_id = p_run_id AND q.position < slot.position AND q.guess IS NULL
            ) THEN RETURN jsonb_build_object('error', 'out_of_order'); END IF;
            UPDATE public.pavol_quiz_questions SET guess = p_payload->>'guess', answered_at = now()
                WHERE run_id = p_run_id AND position = slot.position;
            UPDATE public.pavol_quiz_runs SET last_activity_at = now() WHERE id = p_run_id;
        END IF;
        RETURN public.pavol_quiz_snapshot(p_run_id);
    END IF;

    IF p_action = 'continue' AND requested_total < run.total THEN RETURN public.pavol_quiz_snapshot(p_run_id); END IF;
    IF p_action NOT IN ('continue', 'review', 'contact') THEN RETURN jsonb_build_object('error', 'invalid'); END IF;
    IF requested_total IS DISTINCT FROM run.total
        OR EXISTS (SELECT 1 FROM public.pavol_quiz_questions q WHERE q.run_id = p_run_id AND q.guess IS NULL)
    THEN RETURN jsonb_build_object('error', 'incomplete'); END IF;

    IF p_action = 'continue' THEN
        IF slot_count IS DISTINCT FROM 10 THEN RETURN jsonb_build_object('error', 'invalid'); END IF;
        PERFORM public.pavol_quiz_add_questions(p_run_id, run.total, p_payload->'slots');
        UPDATE public.pavol_quiz_runs SET total = run.total + slot_count, last_activity_at = now() WHERE id = p_run_id;
        RETURN public.pavol_quiz_snapshot(p_run_id);
    END IF;

    IF p_action = 'review' THEN
        IF review_offset IS NULL OR review_offset < 0 OR review_offset >= run.total THEN
            RETURN jsonb_build_object('error', 'invalid');
        END IF;
        SELECT jsonb_agg(
            jsonb_build_object('text', page.text, 'kind', page.kind, 'guess', page.guess)
            || CASE WHEN page.kind = 'human' THEN jsonb_build_object('source', page.source) ELSE '{}'::jsonb END
            ORDER BY page.position
        ) INTO review_posts
        FROM (
            SELECT q.position, q.text, q.kind, q.guess, q.source FROM public.pavol_quiz_questions q
            WHERE q.run_id = p_run_id AND q.position >= review_offset ORDER BY q.position LIMIT 40
        ) page;
        RETURN jsonb_build_object('phase', 'review', 'posts', COALESCE(review_posts, '[]'::jsonb), 'offset', review_offset,
            'nextOffset', CASE WHEN run.total - review_offset > 40 THEN review_offset + 40 ELSE NULL END);
    END IF;

    -- The regular Contact row and its link are created in the same transaction. The usual Contacts/CRM
    -- pipeline receives the source evidence, with no email verification or newsletter consent implied.
    IF run.contact_id IS NULL THEN
        INSERT INTO public."Contact" (fullname, email, "placeName", "appName", "isContacted", url, "submissionEvidence")
        VALUES (NULLIF(p_payload->>'fullname', ''), p_payload->>'email', p_payload->>'source',
            p_payload->>'appName', false, 'https://www.' || run.host || '/pavol-nebo-ai', p_payload->'evidence')
        RETURNING id INTO contact;
        UPDATE public.pavol_quiz_runs SET contact_id = contact, last_activity_at = now() WHERE id = p_run_id;
    END IF;
    RETURN jsonb_build_object('phase', 'contact-saved');
END;
$$;

-- Used only by the server to prefer previously unseen posts when a part is extended.
CREATE FUNCTION public.pavol_quiz_history(p_run_id uuid, p_key_hash text, p_total integer)
RETURNS TABLE(kind text, text text, times integer) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT q.kind, q.text, count(*)::integer
    FROM public.pavol_quiz_runs r
    JOIN public.pavol_quiz_questions q ON q.run_id = r.id
    WHERE r.id = p_run_id AND r.key_hash = p_key_hash AND r.reset_at IS NULL AND r.total = p_total
    GROUP BY q.kind, q.text;
$$;

REVOKE ALL ON FUNCTION public.pavol_quiz_add_questions(uuid,integer,jsonb),
    public.pavol_quiz_snapshot(uuid), public.pavol_quiz_turn(text,uuid,text,jsonb),
    public.pavol_quiz_history(uuid,text,integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.pavol_quiz_add_questions(uuid,integer,jsonb),
    public.pavol_quiz_snapshot(uuid), public.pavol_quiz_turn(text,uuid,text,jsonb),
    public.pavol_quiz_history(uuid,text,integer) TO service_role;

CREATE VIEW public.pavol_quiz_admin_runs WITH (security_invoker = true) AS
SELECT r.id, r.host, r.total, r.started_at, r.last_activity_at, r.reset_at, r.contact_id, c.fullname, c.email,
    progress.answered, progress.correct,
    CASE WHEN r.reset_at IS NOT NULL THEN 'reset'
        WHEN progress.answered = r.total THEN 'completed' ELSE 'in-progress' END AS status
FROM public.pavol_quiz_runs r
LEFT JOIN public."Contact" c ON c.id = r.contact_id
CROSS JOIN LATERAL (
    SELECT count(*) FILTER (WHERE q.guess IS NOT NULL)::integer AS answered,
        count(*) FILTER (WHERE q.guess = q.kind)::integer AS correct
    FROM public.pavol_quiz_questions q WHERE q.run_id = r.id
) progress;

REVOKE ALL ON public.pavol_quiz_admin_runs FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.pavol_quiz_admin_runs TO service_role;
NOTIFY pgrst, 'reload schema';
COMMIT;
