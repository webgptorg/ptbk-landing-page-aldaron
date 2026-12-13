BEGIN;

-- Shared agents use the same source in the catalogue, site chats and workshops.
ALTER TABLE public.workshop_agents
    DROP CONSTRAINT workshop_agents_book_source_check,
    ADD CONSTRAINT workshop_agents_book_source_check CHECK (char_length(btrim(book_source)) >= 3);

COMMIT;
