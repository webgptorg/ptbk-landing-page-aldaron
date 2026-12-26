# From project

Standalone localized lead magnet for indie hackers, game makers and vibe coders. The visitor keeps ownership of the
creative work. The free AI checklist recommends the surrounding operational agendas and infrastructure; the detailed
Markdown and Book are downloadable after mailbox verification. The existing transactional OTP email delivers a link
to unlock the context, or a numeric code; it does not attach raw private context or enroll a user in a newsletter.

- Progressive intake: the input is debounced and persisted after a brief pause; explicit generation flushes the latest
  input. One private lead and one Contact row share a stable ID. A public result never returns input, contact, or context.
- Generation acknowledges the database lease with HTTP 202 and runs the agent via Next.js `after`. The owner reads
  progress and the final checklist from the same status endpoint. A lost acknowledgement triggers read-only recovery.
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

## Business-first checklist and project branding

The first Product row records the project-specific creation milestone. The remaining work focuses on marketing,
sales, support, running a business, legal checks and operations. Keep recommendations concrete and relevant to
the audience. A named launch channel, a first test with a small number of prospects or a domain to check can
be useful. Never imply a purchase, registration, availability or compliance from a URL.

The agent may propose two more completed steps. The server requires matching evidence, reserves PUBLIC_PAGE
for a successfully inspected public homepage and discards all private proof strings before persistence. Only
the resulting done flags are shared. Web, print, PDF, Markdown and Book read the same ordered checklist.
Historic plans keep their text and creation milestone. They are never resubmitted to the model.

The artwork endpoint accepts a project UUID and uses the matching inspected URL stored on that lead.
During generation, only the creator with the matching owner key can load the preview. Once ready, the checklist
reuses the same raster images. A new generation attempt invalidates both the cache and any late capture writes.
The scan shows this static snapshot or project metadata. The visitor's browser never embeds the submitted website.
A 60-second lease and a global daily budget of 150 attempts limit repeated captures. Screenshots are limited
to public homepages including the Czech and English locale roots. Chromium renders a static document offline
with JavaScript and service workers disabled.
The pinned fetcher supplies bounded same-origin resources. Form controls, contact links and contact-like text
are filtered before capture. SVG and ICO icons are rasterized in isolation. If the page cannot be rendered, a
same-origin social preview or the available icon may be used. The header works with just a project title.
No raw HTML, scan metadata, URL parameters, browser cookies or icon source URLs are returned by this endpoint.

The PDF uses the local Inter and Outfit files, a measured A4 layout, the same tick drawings, the branded QR
renderer and the horizontal Promptbook wordmark. Keep section headings with their rows, preserve full step
descriptions and test both short and multi-page exports. Generation retains the existing 4,500-token output cap.
