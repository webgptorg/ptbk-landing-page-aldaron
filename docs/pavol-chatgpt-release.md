# Pavol Hejný AI

Edit plugins/pavol-hejny-ai and bump plugin.json version for each catalog change. Keep reviewer credentials in the dashboard only. The package is public. Review both allowlists if adding a file.

- Run npm test -- lib/pavol-avatar/integrations/mcp.test.ts
- Run python3 plugins/pavol-hejny-ai/build.py to validate the public package and produce dist/pavol-hejny-ai-VERSION.zip. The workflow does this on relevant pushes when Actions is enabled. Extract the GitHub artifact wrapper once.
- Next builds the same five files independently at /api/pavol-avatar/chatgpt-plugin. Validate the extracted contents against the local archive before release. ZIP timestamps and headers can differ.
- In the existing AI Web s.r.o. submission at https://platform.openai.com/plugins update Metadata & Skills with the new ZIP, confirm mixed authentication and check MCP discovery. Test Lite (no call), anonymous single question, account-required challenge and linked follow-up before submitting. Provide private review materials in the portal.
- After publication eligible tool-only changes can be picked up by an OpenAI rescan. Do not create a new listing for each release.

The guest budget uses the existing atomic daily counter, UTC. No guest histories are loaded or created. Client-provided subject hints are rate-limit keys only. A shared limit protects the backend from rotating identifiers. The authenticated channel still requires its existing entitlement.
