BEGIN;

-- No client-facing access. The only lookup is a hash of the exact server-owned
-- agent, instructions, context, source/scope and complete model input.
CREATE TABLE public.website_chat_reply_cache (
    cache_key text PRIMARY KEY CHECK (cache_key ~ '^[0-9a-f]{64}$'),
    reply text CHECK (reply IS NULL OR char_length(reply) BETWEEN 1 AND 48000),
    expires_at timestamptz NOT NULL
);
CREATE INDEX website_chat_reply_cache_expires ON public.website_chat_reply_cache (expires_at);
ALTER TABLE public.website_chat_reply_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.website_chat_reply_cache FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.website_chat_reply_cache TO service_role;

-- A fixed-suggestion warmer can reserve each missing answer once, even across instances.
CREATE FUNCTION public.claim_website_chat_reply_cache(p_key text)
RETURNS boolean LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    WITH claimed AS (
        INSERT INTO public.website_chat_reply_cache (cache_key, reply, expires_at)
        VALUES (p_key, NULL, now() + interval '2 minutes')
        ON CONFLICT (cache_key) DO UPDATE SET reply = NULL, expires_at = EXCLUDED.expires_at
        WHERE public.website_chat_reply_cache.expires_at <= now()
        RETURNING 1
    )
    SELECT EXISTS (SELECT 1 FROM claimed);
$$;
REVOKE ALL ON FUNCTION public.claim_website_chat_reply_cache(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_website_chat_reply_cache(text) TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
