# Secrets

Secrets lets people hand Pavol real access credentials (passwords, API keys, recovery codes) without email or chat.

- **Public page:** `https://pavolhejny.cz/secrets` (Czech) and `https://pavolhejny.com/secrets` (English), rendered with the
  personal site's own `PavolThemeBoundary`, `PavolHeader`, footer, fonts and CSS (`businesses/pavol/secrets`).
- **Administration:** `https://www.ptbk.io/admin/secrets`, in the shared admin navigation and dashboard.

## Scenarios

1. **Direct submission.** Anyone opens `/secrets`, enters the secret (plus optional encrypted note, and optional
   unencrypted purpose, name and contact) and sends it. It appears in the administration; no link is exchanged.
2. **Request.** In the administration, **Vyžádat tajemství** creates a request with a title, instructions for the
   recipient, page language and a validity of 1 hour to 30 days. The resulting link
   `https://pavolhejny.cz/secrets#request=<capability>` is copied once at creation and can be copied again later after
   unlocking the key. The recipient sees only that request's title, instructions and expiry, submits once, and the
   ciphertext is attached to the request.

Both kinds are listed in one table: title/purpose, sender, origin (direct / requested), status (pending, received,
viewed, expired, revoked, deleted), creation and receipt time, expiry, and actions (copy link, explicitly show, copy
secret, revoke, delete).

## Access

`/admin/secrets` and `/api/admin/secrets/**` are **superadmin-only** (the environment `admin` account). The section is
listed in `ADMIN_SUPERADMIN_ONLY_PATHS`, is not in `ADMIN_PERMISSION_DEFINITIONS`, and therefore cannot be granted to a
delegated account; the `admin_users.permissions` constraint also rejects it. Existing delegated accounts gain nothing.
Page (`requireAdminSignedIn` → `canAccessAdminPath`) and every handler (`requireSecretsAdmin`, after the shared
`getUnauthorizedResponseOrNull` with its cross-site guard) check the current identity on each request. Even with
administrative access, reading a secret requires the private key's passphrase or recovery code.

## Cryptography (`lib/secrets/secretCrypto.ts`, Web Crypto only)

- **Recipient key:** ECDH P-256 key pair generated in the administrator's browser.
- **Envelope (ECIES-style hybrid):** an ephemeral P-256 key per message, ECDH → HKDF-SHA-256 (random salt; info binds
  key ID and context) → AES-256-GCM (random IV). The AAD and HKDF info contain `ctx`, which names the stored item
  (`direct:<id>`, `request:<id>` or `request-link:<id>`). The database also requires `ctx` and `kid` to match the row.
  A ciphertext therefore cannot be moved to another item.
- **Private key storage:** PKCS#8 wrapped twice with AES-256-GCM under PBKDF2-SHA-256 (600,000 iterations, random salt,
  AAD bound to the key ID): once by the passphrase (minimum 14 characters), once by a random 160-bit recovery code that
  is shown once. Only the wrapped forms reach the server. An unlocked key is imported **non-extractable**, kept only in
  React memory, and dropped on **Zamknout**, after 10 minutes of inactivity, on `pagehide`, or on reload.
- **Fingerprint:** SHA-256 of the canonical public JWK, shown in administration and on the sender's form. The sender
  page recomputes it from the key it actually encrypts to and refuses a mismatching key.
- **Request capability:** 256 random bits generated in the administrator's browser. The server stores its SHA-256 hash
  (`request_token_hash`) and a copy encrypted to the recipient key (for "copy link"). It travels in the URL fragment,
  which browsers never send to servers or in a Referer. The page strips it from the address bar before any request and
  sends it only in a POST body.

### Recovery and rotation

- **Recovery:** *Změnit heslo / obnovit* opens the key with the current passphrase or the recovery code and sets a new
  passphrase. Using the recovery code always issues a new one. Revision checks reject an edit from a stale tab.
  *Stáhnout zálohu klíče* downloads a JSON file containing only the wrapped forms (no plaintext). Keep it separate from
  the recovery code. The database backup also holds the wrapped forms.
- **Rotation:** *Rotovat klíč* creates a new key in the browser. The previous active key is retired atomically, keeps
  decrypting existing items, and no longer accepts new ones. A sender who encrypted to the old key gets `stale_key` and
  the form re-encrypts to the new key. *Přešifrovat na aktivní klíč* decrypts and re-encrypts old items and pending links
  locally, with each server update conditional on the original key. A retired key with no dependent items can be
  destroyed, which removes both wrapped forms.
- **Lost passphrase and recovery code:** stored secrets cannot be decrypted by anybody, including the operator.

## Storage (`migrations/2026-12-1700-secrets.sql`)

Tables `secret_recipient_keys`, `secret_items`, `secret_audit_events` and `secret_rate_limits` have RLS enabled without
policies and no privileges for `anon`/`authenticated`. All writes go through `SECURITY INVOKER` functions granted only to
`service_role`, so every state change and its audit row commit in one transaction:

| Function | Purpose |
|---|---|
| `secret_create_recipient_key` | Locks the table, retires the active key, inserts the new active key; audit |
| `secret_rewrap_recipient_key` | Revision-checked passphrase/recovery replacement; audit |
| `secret_destroy_recipient_key` | Refuses the active key and keys still in use |
| `secret_create_request` | Bounded expiry (≤ 31 days), envelope bound to the row, active key only |
| `secret_read_request` | The only public read: title, instructions, expiry, state of one capability hash |
| `secret_submit_requested` | `FOR UPDATE` single use; retry with the same submission ID succeeds idempotently |
| `secret_submit_direct` | Client-generated ID; identical retry is idempotent, a different payload conflicts |
| `secret_reveal` | Returns ciphertext and records the view in the same statement |
| `secret_reencrypt[_link]` | Conditional on the original key, active target key only |
| `secret_revoke_request` / `secret_delete` | Deletion removes ciphertext, link capability and its encrypted copy |
| `secret_rate_limit_hit` | Fixed windows keyed by an HMAC of the client address (no raw IPs) |

The admin list reads `secret_admin_items`, which exposes only *whether* ciphertext/link exist. Audit rows contain an
action, actor, item/key ID and time, never content.

Deletion removes the ciphertext from the live database. It does not, and is not claimed to, remove copies in earlier
database backups or provider logs. Those copies are ciphertext encrypted to the recipient key.

## Leak prevention

- Plaintext never leaves the sender's or administrator's browser. It is not written to `localStorage`,
  `sessionStorage`, IndexedDB, cookies or URLs. The sender form keeps it only in component state and clears it after
  success. Retry state holds ciphertext only.
- `/secrets`, `/cs|en/pavol/secrets`, `/api/secrets/**` and `/admin/**` are excluded from Google Analytics, the shared
  analytics component, LogRocket (whose network sanitizer drops requests on excluded pages), the cookie panel and the AI chat
  widget. Inputs carry `data-private` and password-manager opt-outs as defence in depth. URL sanitizers drop the query
  and fragment of Secrets URLs.
- Responses are `Cache-Control: private, no-store`, `Referrer-Policy: no-referrer`, `X-Robots-Tag: noindex`. The page is
  not in any sitemap.
- Handlers never log request bodies and map every failure to fixed messages; database errors are not echoed.
  Unknown, used, revoked and expired links receive the same public answer.
- No Secrets content is sent to any AI model. The page has no chat widget, and the Telegram and avatar paths never read
  these tables.

## Rate limiting and failure handling

Per client address: 30 request lookups and 10 submissions per 10 minutes; at most 200 direct submissions per day in
total. The limiter fails closed when its storage is unavailable. Bodies are size-bounded (72 KB) and the database caps
ciphertext at 64 KiB. A lost response can be retried with the identical ciphertext. Concurrent submissions to one
request serialize on the row lock, and exactly one wins.

## Limits of the design (honest threat model)

- A **compromised website or deployment** could serve modified JavaScript or a substitute public key to *future*
  senders. The displayed fingerprint lets a sender compare against a value Pavol publishes elsewhere. Pages served by
  the site itself cannot rule this out. Past ciphertexts stay protected while the passphrase and recovery code stay
  secret.
- A compromised administrator browser or device can see what is decrypted there.
- Unencrypted metadata (title, instructions, purpose, sender name/contact, times) is visible to anyone with database
  access.
- Physical erasure from backups, replicas or provider logs is not guaranteed.

## Activation and review checklist

1. Apply the migration through the approved path (production `prebuild`/startup or `npm run migrate-database`).
2. Open `/admin/secrets` as the superadmin, choose **Nastavit šifrování**, and store the recovery code and key backup
   separately.
3. With **fictional values only**, test: direct submission; request creation, link copy, submission, second submission
   (refused), revoke, expiry; show and copy (audit increments); delete; rotation with re-encryption and key
   destruction; recovery-code reset; locking after inactivity; analytics and LogRocket absent in DevTools network.
4. Use real credentials only after this review and the above test pass.

Automated coverage: `lib/secrets/*.test.ts` (crypto, PGlite migration, API boundary, routing/tracking) and
`businesses/pavol/secrets/PavolSecretForm.test.tsx`.
