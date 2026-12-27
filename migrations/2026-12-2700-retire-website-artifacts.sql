-- The seeded demo now lives at amonit.demo.ptbk.io. Stop if the old publisher has any other data.
LOCK TABLE public."ShortcodeLink" IN ACCESS EXCLUSIVE MODE;
LOCK TABLE public.website_artifacts IN ACCESS EXCLUSIVE MODE;

DO $$
DECLARE
    amonit_id constant uuid := 'f9bc16dc-d069-4738-8dce-dfa54cef8d95';
BEGIN
    IF EXISTS (SELECT 1 FROM public.website_artifacts WHERE id <> amonit_id) OR EXISTS (
        SELECT 1
        FROM public."ShortcodeLink" AS link
        WHERE link."sourceApp" = 'artifacts'
          AND NOT EXISTS (
              SELECT 1 FROM public.website_artifacts AS artifact
              WHERE artifact.id = amonit_id AND artifact.shortcode_link_id = link.id
          )
    ) THEN
        RAISE EXCEPTION 'Unexpected website artifacts are present; assess their ownership before retiring the publisher';
    END IF;

    -- The FK removes the seeded artifact and the shortener's existing FK removes its click records.
    DELETE FROM public."ShortcodeLink" AS link
    USING public.website_artifacts AS artifact
    WHERE artifact.id = amonit_id AND artifact.shortcode_link_id = link.id AND link."sourceApp" = 'artifacts';

    IF EXISTS (SELECT 1 FROM public.website_artifacts) THEN
        RAISE EXCEPTION 'The seeded artifact is attached to a link outside the artifact publisher';
    END IF;
END $$;

DROP FUNCTION public.create_website_artifact(uuid, text, text, text);
DROP TABLE public.website_artifacts;

ALTER TABLE public."ShortcodeLink" DROP CONSTRAINT "ShortcodeLink_sourceApp_valid";
ALTER TABLE public."ShortcodeLink" ADD CONSTRAINT "ShortcodeLink_sourceApp_valid"
    CHECK ("sourceApp" IN ('admin-shortener', 'online-workshop', 'community', 'messages'));

NOTIFY pgrst, 'reload schema';
