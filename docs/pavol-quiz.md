# Pavol nebo AI?

The Czech quiz is hosted independently at `/pavol-nebo-ai` on both personal domains. No existing public pages or
navigation link to it. Its isolated styles, corpus, swipe gestures, one-card prefetch and retryable vote queue
originate from the standalone Sites quiz. That standalone site and its existing runs are not changed or imported.

Runs begin at Start, even if a player never answers or leaves contact information. The server persists each vote once,
preserves prior runs after reset and appends ten questions to the same run on Continue. One upcoming card reaches the
browser before its turn, with neither the verdict nor its source. Results and reviewed provenance require the completed
checkpoint. The browser's resume key is hashed in the database and not shown in public or admin responses.

The optional contact form is available at completed checkpoints. It writes one standard Contact per run in the same
transaction as its link to the run. The ordinary contacts and CRM pipelines preserve the quiz source and request-only
evidence. Submitting again does not create duplicates, assign marketing consent, verify an address or send email.

`/admin/pavol-nebo-ai` is read-only and independently delegable through the `pavol-quiz` permission. It includes
anonymous, unfinished, completed and reset runs, with contact and per-answer details. Its underlying tables, view and
RPCs are service-role only. The existing production migration runner applies `2026-12-0900-pavol-quiz.sql`.

The focused PGlite test runs the real SQL with an isolated Contact table and verifies anonymous starts, prefetch,
ordered and idempotent votes, continuation, reset, contact evidence, and permission to read the new data.
