BEGIN;

-- Telegram and MCP conversations of the full Pavol avatar in /admin/chats, plus an explicit, separately administered
-- unlimited Telegram grant. Business limits for everybody else, and every existing order and contract, are unchanged.

ALTER TABLE public.avatar_chat_conversations
    ADD COLUMN telegram_user_id text CHECK (telegram_user_id ~ '^[0-9]{1,20}$');
ALTER TABLE public.avatar_chat_turns
    ADD COLUMN quota_exempt boolean NOT NULL DEFAULT false;

-- Keyed by the verified avatar account email, so a grant applies only after the Telegram account is linked to it.
CREATE TABLE public.pavol_avatar_channel_grants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL CHECK (email = lower(btrim(email)) AND length(email) BETWEEN 3 AND 254),
    channel text NOT NULL CHECK (channel IN ('telegram')),
    note text NOT NULL DEFAULT '' CHECK (char_length(note) <= 200),
    created_by text NOT NULL CHECK (char_length(created_by) BETWEEN 1 AND 120),
    created_at timestamptz NOT NULL DEFAULT now(),
    revoked_at timestamptz,
    revoked_by text CHECK (revoked_by IS NULL OR char_length(revoked_by) BETWEEN 1 AND 120),
    CHECK ((revoked_at IS NULL) = (revoked_by IS NULL))
);
CREATE UNIQUE INDEX pavol_avatar_channel_grants_active ON public.pavol_avatar_channel_grants (email, channel) WHERE revoked_at IS NULL;
ALTER TABLE public.pavol_avatar_channel_grants ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pavol_avatar_channel_grants FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.pavol_avatar_channel_grants TO service_role;

CREATE FUNCTION public.avatar_has_channel_grant(p_principal_id uuid, p_channel text)
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.pavol_avatar_channel_grants g JOIN public.avatar_principals a ON a.email = g.email
        WHERE a.id = p_principal_id AND g.channel = p_channel AND g.revoked_at IS NULL
    );
$$;

-- One atomic reservation for connections. An exempt turn is checked against a live grant in the same transaction
-- and does not consume the shared allowance; every other turn uses the original quota operation unchanged.
CREATE FUNCTION public.avatar_begin_integration_chat_turn(
    p_principal_id uuid, p_conversation_id uuid, p_request_id uuid, p_question text, p_channel text,
    p_language text, p_period_start timestamptz, p_limit integer, p_attachments jsonb,
    p_agent_id uuid, p_telegram_user_id text, p_quota_exempt boolean
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE result jsonb; existing public.avatar_chat_turns%ROWTYPE; created public.avatar_chat_turns%ROWTYPE; owner uuid;
BEGIN
    IF p_channel NOT IN ('mcp', 'telegram') OR (p_telegram_user_id IS NOT NULL AND (p_channel <> 'telegram' OR p_telegram_user_id !~ '^[0-9]{1,20}$')) THEN
        RAISE EXCEPTION 'avatar_invalid_input';
    END IF;
    IF NOT p_quota_exempt THEN
        result := public.avatar_begin_chat_turn(p_principal_id, p_conversation_id, p_request_id, p_question,
            p_channel, p_language, p_period_start, p_limit, p_attachments);
    ELSE
        IF p_language NOT IN ('cs', 'en') OR length(p_question) NOT BETWEEN 1 AND 4000 THEN RAISE EXCEPTION 'avatar_invalid_input'; END IF;
        PERFORM 1 FROM public.avatar_principals WHERE id = p_principal_id FOR UPDATE;
        IF NOT FOUND THEN RAISE EXCEPTION 'avatar_unknown_principal'; END IF;
        IF NOT public.avatar_has_channel_grant(p_principal_id, p_channel) THEN RAISE EXCEPTION 'avatar_grant_missing'; END IF;
        SELECT * INTO existing FROM public.avatar_chat_turns WHERE principal_id = p_principal_id AND request_id = p_request_id;
        IF FOUND THEN
            IF existing.conversation_id <> p_conversation_id OR existing.question <> p_question OR existing.attachments <> p_attachments THEN
                RAISE EXCEPTION 'avatar_request_conflict';
            END IF;
            RETURN jsonb_build_object('isNew', false, 'turn', to_jsonb(existing));
        END IF;
        SELECT principal_id INTO owner FROM public.avatar_chat_conversations WHERE id = p_conversation_id;
        IF FOUND AND owner <> p_principal_id THEN RAISE EXCEPTION 'avatar_conversation_forbidden'; END IF;
        IF owner IS NULL THEN
            INSERT INTO public.avatar_chat_conversations (id, principal_id, language, channel, title)
                VALUES (p_conversation_id, p_principal_id, p_language, p_channel, left(p_question, 160));
        END IF;
        INSERT INTO public.avatar_chat_turns (principal_id, conversation_id, request_id, period_start, question, attachments, quota_exempt)
            VALUES (p_principal_id, p_conversation_id, p_request_id, p_period_start, p_question, p_attachments, true) RETURNING * INTO created;
        UPDATE public.avatar_chat_conversations SET updated_at = now(), title = CASE WHEN title = '' THEN left(p_question, 160) ELSE title END
            WHERE id = p_conversation_id;
        result := jsonb_build_object('isNew', true, 'turn', to_jsonb(created));
    END IF;
    IF (result->>'isNew')::boolean THEN
        UPDATE public.avatar_chat_turns SET agent_id = p_agent_id WHERE id = (result->'turn'->>'id')::uuid;
    END IF;
    IF p_telegram_user_id IS NOT NULL THEN
        UPDATE public.avatar_chat_conversations SET telegram_user_id = COALESCE(telegram_user_id, p_telegram_user_id)
            WHERE id = p_conversation_id AND principal_id = p_principal_id;
    END IF;
    RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.avatar_has_channel_grant(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avatar_has_channel_grant(uuid, text) TO service_role;
REVOKE ALL ON FUNCTION public.avatar_begin_integration_chat_turn(uuid,uuid,uuid,text,text,text,timestamptz,integer,jsonb,uuid,text,boolean) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avatar_begin_integration_chat_turn(uuid,uuid,uuid,text,text,text,timestamptz,integer,jsonb,uuid,text,boolean) TO service_role;

-- Same signature and behaviour, except that a failed exempt turn returns no allowance it never took.
CREATE OR REPLACE FUNCTION public.avatar_finish_chat_turn(
    p_id uuid, p_reply text DEFAULT NULL, p_error text DEFAULT NULL, p_model text DEFAULT NULL,
    p_input_tokens bigint DEFAULT 0, p_output_tokens bigint DEFAULT 0
) RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE row public.avatar_chat_turns%ROWTYPE;
BEGIN
    IF (p_reply IS NULL) = (p_error IS NULL) THEN RAISE EXCEPTION 'avatar_invalid_result'; END IF;
    UPDATE public.avatar_chat_turns SET reply = p_reply, error_message = p_error,
        status = CASE WHEN p_error IS NULL THEN 'completed' ELSE 'failed' END, finished_at = now(),
        model = p_model, input_tokens = greatest(0, p_input_tokens), output_tokens = greatest(0, p_output_tokens)
        WHERE id = p_id AND status = 'pending' RETURNING * INTO row;
    IF NOT FOUND THEN RETURN false; END IF;
    IF p_error IS NOT NULL AND NOT row.quota_exempt THEN
        UPDATE public.avatar_usage SET used = greatest(0, used - 1) WHERE principal_id = row.principal_id AND period_start = row.period_start;
    END IF;
    RETURN true;
END $$;

-- The read model now names each thread's channel and its external pseudonymous identity. Web keys stay identical.
DROP VIEW public.admin_chat_conversations;
DROP VIEW public.admin_chat_turns;
CREATE VIEW public.admin_chat_turns WITH (security_invoker = true) AS
SELECT
    t.source_key || ':' || COALESCE(t.message_id::text || ':', '') || t.conversation_id::text AS chat_key,
    t.source_key, t.conversation_id, t.message_id, m.title AS message_title,
    CASE
        WHEN t.source_key = 'message' THEN 'message'
        WHEN t.source_key IN ('pavol-cs', 'pavol-en') THEN 'homepage'
        WHEN t.source_key IN ('site-pavol-avatar-cs', 'site-pavol-avatar-en') THEN 'avatar'
        ELSE 'comparison'
    END AS source,
    'web'::text AS channel, NULL::text AS external_identity,
    CASE WHEN m.domain = 'pavolhejny.com' OR right(t.source_key, 3) = '-en' THEN 'en' ELSE 'cs' END AS language,
    NULL::text AS account_email, t.agent_id,
    CASE
        WHEN t.source_key = 'message' THEN m.agent_id
        WHEN t.source_key IN ('pavol-cs', 'pavol-en') THEN 'a3307473-e95b-4e34-9e84-1c15daecf238'::uuid
        WHEN t.source_key IN ('site-pavol-avatar-cs', 'site-pavol-avatar-en') THEN 'cad89f1a-21bf-47f0-a93e-72bc33f5fe3f'::uuid
        ELSE 'd1edb5cf-c3ee-42bd-a19c-bebdd25b4235'::uuid
    END AS legacy_agent_id,
    t.id, t.request_id, t.question, t.introduction, t.reply, t.status, t.error_message, t.created_at, t.completed_at,
    t.attachments, t.voice_status, t.spoken_reply, t.browser_id, t.browser_telemetry,
    NULL::text AS model, NULL::bigint AS input_tokens, NULL::bigint AS output_tokens, false AS quota_exempt
FROM public.message_chat_turns t LEFT JOIN public.messages m ON m.id = t.message_id
WHERE t.source_key IN ('message', 'pavol-cs', 'pavol-en', 'site-pavol-avatar-cs', 'site-pavol-avatar-en', 'site-comparison-cs', 'site-comparison-en')
UNION ALL
SELECT
    CASE c.channel WHEN 'web' THEN 'avatar-account' ELSE 'avatar-' || c.channel END || ':' || c.id::text,
    CASE c.channel WHEN 'web' THEN 'avatar-account' ELSE 'avatar-' || c.channel END,
    c.id, NULL::uuid, NULL::text, 'avatar', c.channel,
    CASE WHEN c.telegram_user_id IS NOT NULL THEN 'telegram:' || c.telegram_user_id END,
    c.language, a.email, t.agent_id, 'cad89f1a-21bf-47f0-a93e-72bc33f5fe3f'::uuid,
    t.id, t.request_id, t.question, ''::text, t.reply, t.status, t.error_message, t.created_at, t.finished_at,
    t.attachments, NULL::text, NULL::text, t.browser_id, t.browser_telemetry, t.model, t.input_tokens, t.output_tokens, t.quota_exempt
FROM public.avatar_chat_turns t
JOIN public.avatar_chat_conversations c ON c.id = t.conversation_id AND c.principal_id = t.principal_id
JOIN public.avatar_principals a ON a.id = c.principal_id;

CREATE VIEW public.admin_chat_conversations WITH (security_invoker = true) AS
SELECT chat_key, source_key, conversation_id, message_id, message_title, source, channel, language, account_email,
    max(external_identity) AS external_identity,
    min(created_at) AS started_at, max(COALESCE(completed_at, created_at)) AS last_activity_at,
    count(*)::int AS turn_count, count(*) FILTER (WHERE status = 'failed')::int AS failed_count,
    count(*) FILTER (WHERE status = 'pending')::int AS pending_count,
    (array_agg(left(question, 240) ORDER BY created_at, id))[1] AS preview,
    CASE WHEN count(agent_id) > 0 THEN array_agg(DISTINCT agent_id) FILTER (WHERE agent_id IS NOT NULL)
        ELSE array_remove(ARRAY[legacy_agent_id], NULL) END AS agent_ids,
    COALESCE((array_agg(agent_id ORDER BY created_at DESC, id DESC) FILTER (WHERE agent_id IS NOT NULL))[1], legacy_agent_id) AS agent_id,
    count(agent_id) = 0 AS legacy_attribution,
    array_remove(array_agg(DISTINCT browser_id), NULL) AS browser_ids
FROM public.admin_chat_turns
GROUP BY chat_key, source_key, conversation_id, message_id, message_title, source, channel, language, account_email, legacy_agent_id;

REVOKE ALL ON public.admin_chat_turns, public.admin_chat_conversations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_chat_turns, public.admin_chat_conversations TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
