BEGIN;

-- Secrets: end-to-end encrypted handover of access credentials to the site owner.
-- The database only ever receives ciphertext envelopes, wrapped (passphrase/recovery-protected) private keys and
-- metadata. No public or authenticated database role can read these tables; only the server's service role can,
-- and every state change goes through one of the functions below so its audit row commits atomically with it.

CREATE TABLE public.secret_recipient_keys (
    id uuid PRIMARY KEY,
    public_key jsonb NOT NULL CHECK (
        jsonb_typeof(public_key) = 'object' AND public_key->>'kty' = 'EC' AND public_key->>'crv' = 'P-256'
        AND (public_key->>'x') ~ '^[A-Za-z0-9_-]{43}$' AND (public_key->>'y') ~ '^[A-Za-z0-9_-]{43}$'
        AND public_key - 'kty' - 'crv' - 'x' - 'y' = '{}'::jsonb
    ),
    fingerprint text NOT NULL UNIQUE CHECK (fingerprint ~ '^[a-f0-9]{64}$'),
    wrapped_private_key jsonb CHECK (wrapped_private_key IS NULL OR (jsonb_typeof(wrapped_private_key) = 'object' AND octet_length(wrapped_private_key::text) <= 4096)),
    recovery_wrapped_private_key jsonb CHECK (recovery_wrapped_private_key IS NULL OR (jsonb_typeof(recovery_wrapped_private_key) = 'object' AND octet_length(recovery_wrapped_private_key::text) <= 4096)),
    status text NOT NULL CHECK (status IN ('active', 'retired', 'destroyed')),
    revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
    created_by text NOT NULL CHECK (char_length(created_by) BETWEEN 1 AND 120),
    created_at timestamptz NOT NULL DEFAULT now(),
    retired_at timestamptz,
    destroyed_at timestamptz,
    CHECK ((status = 'destroyed') = (wrapped_private_key IS NULL)),
    CHECK (status = 'destroyed' OR recovery_wrapped_private_key IS NOT NULL)
);
-- At most one key receives new secrets.
CREATE UNIQUE INDEX secret_recipient_keys_one_active ON public.secret_recipient_keys ((true)) WHERE status = 'active';

CREATE TABLE public.secret_items (
    id uuid PRIMARY KEY,
    origin text NOT NULL CHECK (origin IN ('direct', 'requested')),
    language text NOT NULL DEFAULT 'cs' CHECK (language IN ('cs', 'en')),
    title text NOT NULL DEFAULT '' CHECK (char_length(title) <= 160),
    instructions text NOT NULL DEFAULT '' CHECK (char_length(instructions) <= 2000),
    purpose text NOT NULL DEFAULT '' CHECK (char_length(purpose) <= 500),
    sender_name text NOT NULL DEFAULT '' CHECK (char_length(sender_name) <= 120),
    sender_contact text NOT NULL DEFAULT '' CHECK (char_length(sender_contact) <= 200),
    -- Requests: SHA-256 of the one-time link capability. The link itself is stored only encrypted to the owner.
    request_token_hash text UNIQUE CHECK (request_token_hash ~ '^[a-f0-9]{64}$'),
    request_link_ciphertext jsonb CHECK (request_link_ciphertext IS NULL OR (jsonb_typeof(request_link_ciphertext) = 'object' AND octet_length(request_link_ciphertext::text) <= 4096)),
    request_link_key_id uuid REFERENCES public.secret_recipient_keys(id),
    expires_at timestamptz,
    ciphertext jsonb CHECK (ciphertext IS NULL OR (jsonb_typeof(ciphertext) = 'object' AND octet_length(ciphertext::text) <= 65536)),
    key_id uuid REFERENCES public.secret_recipient_keys(id),
    submission_id uuid,
    created_by text NOT NULL DEFAULT '' CHECK (char_length(created_by) <= 120),
    created_at timestamptz NOT NULL DEFAULT now(),
    received_at timestamptz,
    first_viewed_at timestamptz,
    last_viewed_at timestamptz,
    view_count integer NOT NULL DEFAULT 0 CHECK (view_count >= 0),
    revoked_at timestamptz,
    deleted_at timestamptz,
    CHECK (origin = 'requested' OR (request_token_hash IS NULL AND request_link_ciphertext IS NULL AND expires_at IS NULL)),
    CHECK (origin = 'direct' OR expires_at IS NOT NULL),
    CHECK ((ciphertext IS NULL) = (key_id IS NULL)),
    CHECK (deleted_at IS NULL OR (ciphertext IS NULL AND request_token_hash IS NULL AND request_link_ciphertext IS NULL)),
    CHECK (received_at IS NULL OR deleted_at IS NOT NULL OR ciphertext IS NOT NULL),
    CHECK (ciphertext IS NULL OR ciphertext->>'ctx' = (CASE origin WHEN 'direct' THEN 'direct:' ELSE 'request:' END) || id::text),
    CHECK (ciphertext IS NULL OR ciphertext->>'kid' = key_id::text)
);
CREATE INDEX secret_items_created_idx ON public.secret_items (created_at DESC, id);
CREATE INDEX secret_items_key_idx ON public.secret_items (key_id) WHERE key_id IS NOT NULL;
CREATE INDEX secret_items_link_key_idx ON public.secret_items (request_link_key_id) WHERE request_link_key_id IS NOT NULL;

-- Metadata only. Never secret content, request links or ciphertext.
CREATE TABLE public.secret_audit_events (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    item_id uuid,
    key_id uuid,
    action text NOT NULL CHECK (action IN (
        'key_created', 'key_rewrapped', 'key_retired', 'key_destroyed',
        'request_created', 'request_revoked', 'secret_received', 'secret_viewed', 'secret_reencrypted', 'secret_deleted'
    )),
    actor text NOT NULL CHECK (char_length(actor) BETWEEN 1 AND 120),
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX secret_audit_events_item_idx ON public.secret_audit_events (item_id, created_at);

CREATE TABLE public.secret_rate_limits (
    key text PRIMARY KEY CHECK (key ~ '^[a-z-]+:[a-f0-9]{64}$'),
    window_start timestamptz NOT NULL,
    hits integer NOT NULL CHECK (hits >= 0)
);

ALTER TABLE public.secret_recipient_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_audit_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.secret_rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.secret_recipient_keys, public.secret_items, public.secret_audit_events, public.secret_rate_limits
    FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.secret_recipient_keys, public.secret_items, public.secret_audit_events TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.secret_rate_limits TO service_role;

-- Fixed windows; rows of finished windows are reused. Returns whether this hit is allowed.
CREATE FUNCTION public.secret_rate_limit_hit(p_key text, p_limit integer, p_window_seconds integer)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_hits integer;
BEGIN
    IF p_limit < 1 OR p_window_seconds < 1 THEN RAISE EXCEPTION 'secret_invalid_input'; END IF;
    INSERT INTO public.secret_rate_limits AS r (key, window_start, hits) VALUES (p_key, now(), 1)
    ON CONFLICT (key) DO UPDATE SET
        hits = CASE WHEN r.window_start <= now() - make_interval(secs => p_window_seconds) THEN 1 ELSE r.hits + 1 END,
        window_start = CASE WHEN r.window_start <= now() - make_interval(secs => p_window_seconds) THEN now() ELSE r.window_start END
    RETURNING hits INTO v_hits;
    DELETE FROM public.secret_rate_limits WHERE window_start < now() - interval '2 days';
    RETURN v_hits <= p_limit;
END $$;

CREATE FUNCTION public.secret_create_recipient_key(
    p_id uuid, p_public_key jsonb, p_fingerprint text, p_wrapped jsonb, p_recovery_wrapped jsonb, p_actor text
) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_retired uuid;
BEGIN
    -- Serialize rotations so two simultaneous rotations cannot leave two active keys or lose an audit row.
    LOCK TABLE public.secret_recipient_keys IN SHARE ROW EXCLUSIVE MODE;
    FOR v_retired IN UPDATE public.secret_recipient_keys SET status = 'retired', retired_at = now(), revision = revision + 1
        WHERE status = 'active' RETURNING id LOOP
        INSERT INTO public.secret_audit_events (key_id, action, actor) VALUES (v_retired, 'key_retired', p_actor);
    END LOOP;
    INSERT INTO public.secret_recipient_keys (id, public_key, fingerprint, wrapped_private_key, recovery_wrapped_private_key, status, created_by)
        VALUES (p_id, p_public_key, p_fingerprint, p_wrapped, p_recovery_wrapped, 'active', p_actor);
    INSERT INTO public.secret_audit_events (key_id, action, actor) VALUES (p_id, 'key_created', p_actor);
END $$;

CREATE FUNCTION public.secret_rewrap_recipient_key(p_id uuid, p_revision integer, p_wrapped jsonb, p_recovery_wrapped jsonb, p_actor text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    UPDATE public.secret_recipient_keys SET wrapped_private_key = p_wrapped, recovery_wrapped_private_key = p_recovery_wrapped,
        revision = revision + 1 WHERE id = p_id AND revision = p_revision AND status <> 'destroyed';
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO public.secret_audit_events (key_id, action, actor) VALUES (p_id, 'key_rewrapped', p_actor);
    RETURN true;
END $$;

-- A key may be destroyed only once nothing stored still needs it.
CREATE FUNCTION public.secret_destroy_recipient_key(p_id uuid, p_actor text)
RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_status text;
BEGIN
    SELECT status INTO v_status FROM public.secret_recipient_keys WHERE id = p_id FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    IF v_status = 'active' THEN RETURN 'active'; END IF;
    IF v_status = 'destroyed' THEN RETURN 'destroyed'; END IF;
    PERFORM 1 FROM public.secret_items WHERE (key_id = p_id OR request_link_key_id = p_id) FOR UPDATE;
    IF FOUND THEN RETURN 'in_use'; END IF;
    UPDATE public.secret_recipient_keys SET status = 'destroyed', wrapped_private_key = NULL, recovery_wrapped_private_key = NULL,
        destroyed_at = now(), revision = revision + 1 WHERE id = p_id;
    INSERT INTO public.secret_audit_events (key_id, action, actor) VALUES (p_id, 'key_destroyed', p_actor);
    RETURN 'destroyed';
END $$;

CREATE FUNCTION public.secret_create_request(
    p_id uuid, p_language text, p_title text, p_instructions text, p_expires_at timestamptz,
    p_token_hash text, p_link_ciphertext jsonb, p_link_key_id uuid, p_actor text
) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    IF p_expires_at <= now() OR p_expires_at > now() + interval '31 days' THEN RAISE EXCEPTION 'secret_invalid_expiry'; END IF;
    IF p_link_ciphertext->>'ctx' IS DISTINCT FROM 'request-link:' || p_id::text OR p_link_ciphertext->>'kid' IS DISTINCT FROM p_link_key_id::text THEN
        RAISE EXCEPTION 'secret_invalid_envelope';
    END IF;
    PERFORM 1 FROM public.secret_recipient_keys WHERE id = p_link_key_id AND status = 'active' FOR SHARE;
    IF NOT FOUND THEN RAISE EXCEPTION 'secret_key_not_active'; END IF;
    INSERT INTO public.secret_items (id, origin, language, title, instructions, expires_at, request_token_hash,
        request_link_ciphertext, request_link_key_id, created_by)
        VALUES (p_id, 'requested', p_language, p_title, p_instructions, p_expires_at, p_token_hash, p_link_ciphertext, p_link_key_id, p_actor);
    INSERT INTO public.secret_audit_events (item_id, action, actor) VALUES (p_id, 'request_created', p_actor);
END $$;

-- The only public read: a pending request's own title and instructions, by its capability hash.
CREATE FUNCTION public.secret_read_request(p_token_hash text)
RETURNS TABLE (id uuid, language text, title text, instructions text, expires_at timestamptz, state text)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT i.id, i.language, i.title, i.instructions, i.expires_at,
        CASE WHEN i.deleted_at IS NOT NULL OR i.revoked_at IS NOT NULL THEN 'closed'
             WHEN i.received_at IS NOT NULL THEN 'received'
             WHEN i.expires_at <= now() THEN 'expired' ELSE 'pending' END
    FROM public.secret_items i WHERE i.request_token_hash = p_token_hash AND i.origin = 'requested';
$$;

-- Single use: the conditional update is the lock. A retry of the same submission reports success idempotently.
CREATE FUNCTION public.secret_submit_requested(
    p_token_hash text, p_submission_id uuid, p_ciphertext jsonb, p_sender_name text, p_sender_contact text
) RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_item public.secret_items%ROWTYPE; v_key uuid;
BEGIN
    SELECT * INTO v_item FROM public.secret_items WHERE request_token_hash = p_token_hash AND origin = 'requested' FOR UPDATE;
    IF NOT FOUND THEN RETURN 'not_found'; END IF;
    IF v_item.received_at IS NOT NULL THEN
        RETURN CASE WHEN v_item.submission_id = p_submission_id THEN 'received' ELSE 'already_received' END;
    END IF;
    IF v_item.deleted_at IS NOT NULL OR v_item.revoked_at IS NOT NULL THEN RETURN 'closed'; END IF;
    IF v_item.expires_at <= now() THEN RETURN 'expired'; END IF;
    BEGIN v_key := (p_ciphertext->>'kid')::uuid; EXCEPTION WHEN others THEN RETURN 'invalid'; END;
    IF p_ciphertext->>'ctx' IS DISTINCT FROM 'request:' || v_item.id::text THEN RETURN 'invalid'; END IF;
    PERFORM 1 FROM public.secret_recipient_keys WHERE id = v_key AND status = 'active' FOR SHARE;
    IF NOT FOUND THEN RETURN 'stale_key'; END IF;
    UPDATE public.secret_items SET ciphertext = p_ciphertext, key_id = v_key, submission_id = p_submission_id,
        sender_name = p_sender_name, sender_contact = p_sender_contact, received_at = now()
        WHERE id = v_item.id;
    INSERT INTO public.secret_audit_events (item_id, key_id, action, actor) VALUES (v_item.id, v_key, 'secret_received', 'public-request');
    RETURN 'received';
END $$;

CREATE FUNCTION public.secret_submit_direct(
    p_id uuid, p_ciphertext jsonb, p_purpose text, p_sender_name text, p_sender_contact text, p_language text
) RETURNS text LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_key uuid; v_existing public.secret_items%ROWTYPE;
BEGIN
    BEGIN v_key := (p_ciphertext->>'kid')::uuid; EXCEPTION WHEN others THEN RETURN 'invalid'; END;
    IF p_ciphertext->>'ctx' IS DISTINCT FROM 'direct:' || p_id::text THEN RETURN 'invalid'; END IF;
    PERFORM 1 FROM public.secret_recipient_keys WHERE id = v_key AND status = 'active' FOR SHARE;
    IF NOT FOUND THEN RETURN 'stale_key'; END IF;
    INSERT INTO public.secret_items (id, origin, language, purpose, sender_name, sender_contact, ciphertext, key_id, submission_id, received_at, created_by)
        VALUES (p_id, 'direct', p_language, p_purpose, p_sender_name, p_sender_contact, p_ciphertext, v_key, p_id, now(), 'public-direct')
        ON CONFLICT (id) DO NOTHING;
    IF NOT FOUND THEN
        SELECT * INTO v_existing FROM public.secret_items WHERE id = p_id;
        RETURN CASE WHEN v_existing.origin = 'direct' AND v_existing.ciphertext = p_ciphertext THEN 'received' ELSE 'conflict' END;
    END IF;
    INSERT INTO public.secret_audit_events (item_id, key_id, action, actor) VALUES (p_id, v_key, 'secret_received', 'public-direct');
    RETURN 'received';
END $$;

-- Reading ciphertext for display is recorded in the same statement which returns it.
CREATE FUNCTION public.secret_reveal(p_id uuid, p_actor text)
RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_item public.secret_items%ROWTYPE;
BEGIN
    UPDATE public.secret_items SET view_count = view_count + 1, last_viewed_at = now(), first_viewed_at = COALESCE(first_viewed_at, now())
        WHERE id = p_id AND ciphertext IS NOT NULL AND deleted_at IS NULL RETURNING * INTO v_item;
    IF NOT FOUND THEN RETURN NULL; END IF;
    INSERT INTO public.secret_audit_events (item_id, key_id, action, actor) VALUES (p_id, v_item.key_id, 'secret_viewed', p_actor);
    RETURN v_item.ciphertext;
END $$;

CREATE FUNCTION public.secret_reencrypt(p_id uuid, p_from_key uuid, p_ciphertext jsonb, p_actor text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_key uuid;
BEGIN
    BEGIN v_key := (p_ciphertext->>'kid')::uuid; EXCEPTION WHEN others THEN RETURN false; END;
    PERFORM 1 FROM public.secret_recipient_keys WHERE id = v_key AND status = 'active' FOR SHARE;
    IF NOT FOUND THEN RETURN false; END IF;
    UPDATE public.secret_items SET ciphertext = p_ciphertext, key_id = v_key
        WHERE id = p_id AND key_id = p_from_key AND deleted_at IS NULL;
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO public.secret_audit_events (item_id, key_id, action, actor) VALUES (p_id, v_key, 'secret_reencrypted', p_actor);
    RETURN true;
END $$;

CREATE FUNCTION public.secret_reencrypt_link(p_id uuid, p_from_key uuid, p_link_ciphertext jsonb, p_actor text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_key uuid;
BEGIN
    BEGIN v_key := (p_link_ciphertext->>'kid')::uuid; EXCEPTION WHEN others THEN RETURN false; END;
    IF p_link_ciphertext->>'ctx' IS DISTINCT FROM 'request-link:' || p_id::text THEN RETURN false; END IF;
    PERFORM 1 FROM public.secret_recipient_keys WHERE id = v_key AND status = 'active' FOR SHARE;
    IF NOT FOUND THEN RETURN false; END IF;
    UPDATE public.secret_items SET request_link_ciphertext = p_link_ciphertext, request_link_key_id = v_key
        WHERE id = p_id AND request_link_key_id = p_from_key AND deleted_at IS NULL;
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO public.secret_audit_events (item_id, key_id, action, actor) VALUES (p_id, v_key, 'secret_reencrypted', p_actor);
    RETURN true;
END $$;

CREATE FUNCTION public.secret_revoke_request(p_id uuid, p_actor text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    UPDATE public.secret_items SET revoked_at = now()
        WHERE id = p_id AND origin = 'requested' AND received_at IS NULL AND revoked_at IS NULL AND deleted_at IS NULL;
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO public.secret_audit_events (item_id, action, actor) VALUES (p_id, 'request_revoked', p_actor);
    RETURN true;
END $$;

-- Removes the stored ciphertext and the link capability from the live row. Earlier backups are outside this scope.
CREATE FUNCTION public.secret_delete(p_id uuid, p_actor text)
RETURNS boolean LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    UPDATE public.secret_items SET ciphertext = NULL, key_id = NULL, request_token_hash = NULL, request_link_ciphertext = NULL,
        request_link_key_id = NULL, deleted_at = now(), revoked_at = CASE WHEN received_at IS NULL THEN COALESCE(revoked_at, now()) ELSE revoked_at END
        WHERE id = p_id AND deleted_at IS NULL;
    IF NOT FOUND THEN RETURN false; END IF;
    INSERT INTO public.secret_audit_events (item_id, action, actor) VALUES (p_id, 'secret_deleted', p_actor);
    RETURN true;
END $$;

DO $$
DECLARE v_signature text;
BEGIN
    FOREACH v_signature IN ARRAY ARRAY[
        'secret_rate_limit_hit(text,integer,integer)',
        'secret_create_recipient_key(uuid,jsonb,text,jsonb,jsonb,text)',
        'secret_rewrap_recipient_key(uuid,integer,jsonb,jsonb,text)',
        'secret_destroy_recipient_key(uuid,text)',
        'secret_create_request(uuid,text,text,text,timestamptz,text,jsonb,uuid,text)',
        'secret_read_request(text)',
        'secret_submit_requested(text,uuid,jsonb,text,text)',
        'secret_submit_direct(uuid,jsonb,text,text,text,text)',
        'secret_reveal(uuid,text)',
        'secret_reencrypt(uuid,uuid,jsonb,text)',
        'secret_reencrypt_link(uuid,uuid,jsonb,text)',
        'secret_revoke_request(uuid,text)',
        'secret_delete(uuid,text)'
    ] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', v_signature);
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', v_signature);
    END LOOP;
END $$;

-- Administrative read models: the list never carries ciphertext or link envelopes, only whether they exist.
CREATE VIEW public.secret_admin_items WITH (security_invoker = true) AS
SELECT id, origin, language, title, instructions, purpose, sender_name, sender_contact, expires_at, key_id, request_link_key_id,
    ciphertext IS NOT NULL AS has_ciphertext, request_link_ciphertext IS NOT NULL AS has_link, created_by, created_at, received_at,
    first_viewed_at, last_viewed_at, view_count, revoked_at, deleted_at
FROM public.secret_items;
CREATE VIEW public.secret_admin_keys WITH (security_invoker = true) AS
SELECT k.id, k.public_key, k.fingerprint, k.status, k.revision, k.wrapped_private_key, k.recovery_wrapped_private_key,
    k.created_by, k.created_at, k.retired_at, k.destroyed_at,
    (SELECT count(*) FROM public.secret_items i WHERE i.key_id = k.id)::int AS secret_count,
    (SELECT count(*) FROM public.secret_items i WHERE i.request_link_key_id = k.id)::int AS link_count
FROM public.secret_recipient_keys k;
REVOKE ALL ON public.secret_admin_items, public.secret_admin_keys FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.secret_admin_items, public.secret_admin_keys TO service_role;

-- The functions are SECURITY INVOKER and need these grants; server code writes only through the functions above.
GRANT INSERT, UPDATE ON public.secret_recipient_keys, public.secret_items TO service_role;
GRANT INSERT ON public.secret_audit_events TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
