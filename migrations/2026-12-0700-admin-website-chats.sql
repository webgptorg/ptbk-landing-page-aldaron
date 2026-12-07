BEGIN;

ALTER TABLE public.admin_users DROP CONSTRAINT admin_users_permissions_check;
ALTER TABLE public.admin_users ADD CONSTRAINT admin_users_permissions_check CHECK (
    array_position(permissions, NULL) IS NULL AND permissions <@ ARRAY[
        'workshops','community','articles','studio','contacts','shortener','discount-codes','messages','agents','chats',
        'shortener:view','shortener:create','shortener:update','shortener:delete','shortener:clicks',
        'promptbook-licensing','promptbook-subscriptions','api-keys'
    ]::text[]
);

-- Historical agent IDs are intentionally not foreign keys: reassigning or removing a Book must not rewrite them.
ALTER TABLE public.message_chat_turns
    ADD COLUMN agent_id uuid,
    ADD COLUMN browser_id uuid,
    ADD COLUMN browser_telemetry jsonb CHECK (jsonb_typeof(browser_telemetry) = 'object' AND octet_length(browser_telemetry::text) <= 384);
ALTER TABLE public.avatar_chat_turns
    ADD COLUMN agent_id uuid,
    ADD COLUMN browser_id uuid,
    ADD COLUMN browser_telemetry jsonb CHECK (jsonb_typeof(browser_telemetry) = 'object' AND octet_length(browser_telemetry::text) <= 384);

CREATE INDEX message_chat_turns_admin_conversation_idx ON public.message_chat_turns(conversation_id,source_key,created_at,id);

-- Keep the existing account ownership, retry and quota operation atomic with the web-specific metadata.
CREATE FUNCTION public.avatar_begin_website_chat_turn(
    p_principal_id uuid, p_conversation_id uuid, p_request_id uuid, p_question text,
    p_language text, p_period_start timestamptz, p_limit integer, p_attachments jsonb,
    p_agent_id uuid, p_browser_id uuid, p_browser_telemetry jsonb
) RETURNS jsonb LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE result jsonb;
BEGIN
    result := public.avatar_begin_chat_turn(p_principal_id, p_conversation_id, p_request_id, p_question,
        'web', p_language, p_period_start, p_limit, p_attachments);
    IF (result->>'isNew')::boolean THEN
        UPDATE public.avatar_chat_turns SET agent_id = p_agent_id, browser_id = p_browser_id,
            browser_telemetry = p_browser_telemetry WHERE id = (result->'turn'->>'id')::uuid;
    END IF;
    RETURN result;
END $$;

REVOKE ALL ON FUNCTION public.avatar_begin_website_chat_turn(uuid,uuid,uuid,text,text,timestamptz,integer,jsonb,uuid,uuid,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.avatar_begin_website_chat_turn(uuid,uuid,uuid,text,text,timestamptz,integer,jsonb,uuid,uuid,jsonb) TO service_role;

-- One administrative read model, not another transcript store. Cascades and account deletion still remove the history.
-- All legacy anonymous placements previously shown in administration remain available. Avatar integrations are not website chats.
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
    NULL::text AS model, NULL::bigint AS input_tokens, NULL::bigint AS output_tokens
FROM public.message_chat_turns t LEFT JOIN public.messages m ON m.id = t.message_id
WHERE t.source_key IN ('message', 'pavol-cs', 'pavol-en', 'site-pavol-avatar-cs', 'site-pavol-avatar-en', 'site-comparison-cs', 'site-comparison-en')
UNION ALL
SELECT
    'avatar-account:' || c.id::text, 'avatar-account', c.id, NULL::uuid, NULL::text, 'avatar', c.language,
    a.email, t.agent_id, 'cad89f1a-21bf-47f0-a93e-72bc33f5fe3f'::uuid,
    t.id, t.request_id, t.question, ''::text, t.reply, t.status, t.error_message, t.created_at, t.finished_at,
    t.attachments, NULL::text, NULL::text, t.browser_id, t.browser_telemetry, t.model, t.input_tokens, t.output_tokens
FROM public.avatar_chat_turns t
JOIN public.avatar_chat_conversations c ON c.id = t.conversation_id AND c.principal_id = t.principal_id
JOIN public.avatar_principals a ON a.id = c.principal_id
WHERE c.channel = 'web';

CREATE VIEW public.admin_chat_conversations WITH (security_invoker = true) AS
SELECT chat_key, source_key, conversation_id, message_id, message_title, source, language, account_email,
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
GROUP BY chat_key, source_key, conversation_id, message_id, message_title, source, language, account_email, legacy_agent_id;

REVOKE ALL ON public.admin_chat_turns, public.admin_chat_conversations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.admin_chat_turns, public.admin_chat_conversations TO service_role;

NOTIFY pgrst, 'reload schema';
COMMIT;
