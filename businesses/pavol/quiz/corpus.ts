import "server-only";
import type { Source } from "./protocol";
import type { Pool } from "./sampling";
import human from "./human.json";
import ai from "./ai.json";

// Keep this module and both banks in the server build. The UI imports protocol types only.
export const corpus: Pool = {
  human: human.map(({ text, source }) => ({ kind: "human", text, source: source as Source })),
  ai: ai.map((text) => ({ kind: "ai", text })),
};
