# ChatGPT and Pavol Hejný AI

Configure Streamable HTTP at https://www.pavolhejny.com/api/pavol-avatar/mcp with OAuth, CIMD and the avatar.consult scope. Use the www host to avoid redirects. The client metadata and stable issuer-aware callback are pinned to ChatGPT. No client secret, new environment variable or migration is required. Existing CLI keys remain valid.

The member signs in on the same host, returns to the consent tab and reloads if necessary. Only active Agent members can approve. A pending connector row stores a hash bound to the S256 challenge for two minutes. The exchange atomically replaces it with a hashed, revocable ChatGPT credential. It expires after 30 days without a refresh grant. Remove expired or abandoned entries from the connector list if needed. The 20-entry limit includes these rows.

After deployment, verify both discovery routes on www, then connect a test Agent member. Call consult_pavol with a fictional business question. Confirm one quota debit and reuse conversationId on a follow-up. Revoke ChatGPT on the avatar page, verify rejection, then test a free account. Publish only after the actual ChatGPT flow works. Never paste connector tokens into chat or a plugin archive.
