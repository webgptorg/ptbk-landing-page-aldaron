ALTER TABLE public."ShortcodeLink" DROP CONSTRAINT "ShortcodeLink_sourceApp_valid";
ALTER TABLE public."ShortcodeLink" ADD CONSTRAINT "ShortcodeLink_sourceApp_valid"
    CHECK ("sourceApp" IN ('admin-shortener', 'online-workshop', 'community', 'messages', 'artifacts'));

CREATE TABLE public.website_artifacts (
    id uuid PRIMARY KEY,
    shortcode_link_id bigint NOT NULL UNIQUE REFERENCES public."ShortcodeLink"(id) ON DELETE CASCADE,
    title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
    html text NOT NULL CHECK (octet_length(html) BETWEEN 1 AND 524288 AND btrim(html) <> ''),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX website_artifacts_recent_idx ON public.website_artifacts (created_at DESC, id DESC);
ALTER TABLE public.website_artifacts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.website_artifacts FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON public.website_artifacts TO service_role;

CREATE FUNCTION public.create_website_artifact(
    target_id uuid, target_title text, target_html text, target_shortcode text
) RETURNS TABLE (artifact_id uuid, artifact_title text, artifact_shortcode text)
LANGUAGE plpgsql SET search_path = public, pg_temp AS $$
DECLARE
    stored_title text;
    stored_html text;
    stored_shortcode text;
    new_link_id bigint;
BEGIN
    SELECT artifact.title, artifact.html, link.shortcode INTO stored_title, stored_html, stored_shortcode
    FROM public.website_artifacts AS artifact
    JOIN public."ShortcodeLink" AS link ON link.id = artifact.shortcode_link_id
    WHERE artifact.id = target_id;

    IF FOUND THEN
        IF stored_title IS DISTINCT FROM target_title OR stored_html IS DISTINCT FROM target_html THEN
            RAISE EXCEPTION 'This artifact ID already exists with different content' USING ERRCODE = '22023';
        END IF;
        RETURN QUERY SELECT target_id, stored_title, stored_shortcode;
        RETURN;
    END IF;

    IF target_shortcode !~ '^[A-Za-z0-9][A-Za-z0-9-]{0,39}$' THEN
        RAISE EXCEPTION 'Invalid artifact shortcode' USING ERRCODE = '22023';
    END IF;

    INSERT INTO public."ShortcodeLink" (shortcode, url, note, "landingPage", type, "ownerEmail", "isAdHoc", "sourceApp", domains)
    VALUES (
        target_shortcode, ARRAY['https://www.ptbk.io/artifacts/' || target_id::text], target_title, NULL,
        'CUSTOM', NULL, true, 'artifacts', ARRAY['ptbk.io']
    )
    RETURNING id INTO new_link_id;

    INSERT INTO public.website_artifacts (id, shortcode_link_id, title, html)
    VALUES (target_id, new_link_id, target_title, target_html);
    RETURN QUERY SELECT target_id, target_title, target_shortcode;
END $$;

REVOKE ALL ON FUNCTION public.create_website_artifact(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_website_artifact(uuid, text, text, text) TO service_role;

NOTIFY pgrst, 'reload schema';
