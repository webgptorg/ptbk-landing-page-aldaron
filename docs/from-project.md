# From project

Standalone localized lead magnet for indie hackers, game makers and vibe coders. The visitor keeps ownership of the
creative work. The free AI checklist recommends the surrounding operational agendas and infrastructure; the detailed
Markdown and Book are downloadable after mailbox verification. The existing transactional OTP email delivers a link
to unlock the context, or a numeric code; it does not attach raw private context or enroll a user in a newsletter.

- Progressive intake: the input is debounced and persisted after a brief pause; explicit generation flushes the latest
  input. One private lead and one Contact row share a stable ID. A public result never returns input, contact, or context.
- Editable managed Book: `Promptbook · From project` (Admin → Agents); default model uses the existing runtime's
  `gpt-6-luna`, optionally overridden by server-only `FROM_PROJECT_MODEL`. It returns bounded structured output.
- Public HTML is fetched without cookies or credentials, using a pinned public IPv4 address, bounded redirect/deadline/
  byte counts and no query or fragment. No JS execution or private repository access; describe inaccessible projects.
- Daily limits: 5 model attempts per client IP and 100 globally, max 2 per lead. Draft intake and verification mail
  have separate durable limits. The cost budget is an attempt/token cap, not a guarantee of absolute spend.
- One lead's Contact note includes progress, unverified discovered contact and eventual verified mailbox status.
  Twenty's existing five-minute reconciliation projects updated provenance under the same external ID. Verified
  email is read from the private project record, not from editable notes. Shared/public addresses remain reviewable.
  No outbound prospecting or affiliate providers are implemented.
- Public result uses the shared shortener. The support context unlock is bound to the owner or a verified-email
  capability cookie on the API. Unlisted checklist links are shareable, not access control; don't enter secrets.
  No analytics on these routes, no homepage/nav/sitemap link.
- Production uses current `DATABASE_URL`, Supabase Auth email callback allowlist/template and OPENAI_API_KEY,
  existing Twenty sync configuration. Migration runs through the normal production web prebuild. No new account or
  licence is created in Promptbook billing; Supabase email authentication may register an auth identity.
- Manual verification: submit a non-sensitive test project, inspect the free checklist and PDF/QR, confirm public
  link in a different browser does not unlock context or show contact, request email only to a controlled address,
  verify OTP/link, download .book/.md; inspect the same internal Contact and Twenty source after its cron runs.
  Don't send email to a discovered third-party address as a production smoke test.
