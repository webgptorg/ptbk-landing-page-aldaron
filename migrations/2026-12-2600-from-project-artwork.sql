BEGIN;
-- This cache belongs to the public checklist, never to Contact notes or the private scan payload.
ALTER TABLE public.from_project_leads
    ADD COLUMN IF NOT EXISTS public_artwork jsonb,
    ADD COLUMN IF NOT EXISTS artwork_started_at timestamptz;

-- Preserve any customizations in the managed Book.
UPDATE public.workshop_agents SET book_source = rtrim(book_source) || $book$

RULE Treat the initial creation milestone as the first row under Product. A working public homepage is a separate operations achievement. Mark up to two more steps across the checklist only when the supplied evidence supports them. Separate a hosted project page from a custom domain and from production hosting. Never claim domain ownership, a paid plan or a legal check from a URL.
RULE Give the creator a first action they can take today. For instance, for a video tool suggest a 30-second two-person demo on Product Hunt and asking five remote tutors to try the link. For a game suggest a playable itch.io build and a playtest in a relevant genre community. Tailor channels to the actual audience. Where the product only has a platform URL, propose a short domain to check and a suitable hosting option. Do not claim a domain is available.
RULE Write a short benefit sentence for the header. Each row should say what to do, with one concrete example or measure of success. Keep completed rows just as concise. Skip filler, audit narration, compound tasks and generic instructions to make a plan.
$book$
WHERE id = '2824e861-4a80-4c7a-b555-d57c48eea30c';
COMMIT;
