import { MAX_QUEUED_VOTES } from "./playback";
import { isQuizRunId, type Action, type QuizAccess, type Vote } from "./protocol";

type Store = Pick<Storage, "getItem" | "setItem">;
export type SavedQuiz = { access: QuizAccess; pending?: { previous?: QuizAccess }; votes?: Vote[] };
const STORAGE_KEY = "pavol-nebo-ai:run:v2";

function isAccess(value: unknown): value is QuizAccess {
  if (!value || typeof value !== "object") return false;
  const { id, key } = value as QuizAccess;
  return typeof id === "string" && /^[a-f0-9-]{36}$/.test(id) &&
    typeof key === "string" && /^[a-f0-9]{64}$/.test(key);
}

function isVote(value: unknown): value is Vote {
  if (!value || typeof value !== "object") return false;
  const { position, ticket, guess } = value as Record<string, unknown>;
  return typeof position === "number" && Number.isSafeInteger(position) && position >= 0 &&
    isQuizRunId(ticket) && (guess === "human" || guess === "ai");
}

function validVotes(value: unknown): value is Vote[] {
  return Array.isArray(value) && value.length <= MAX_QUEUED_VOTES && value.every(isVote) &&
    value.every((vote, index) => index === 0 || vote.position === value[index - 1].position + 1);
}

function browserStores(): Store[] {
  const stores: Store[] = [];
  for (const kind of ["sessionStorage", "localStorage"] as const) {
    try { stores.push(window[kind]); } catch { /* Storage can be restricted in an embed. */ }
  }
  return stores;
}

export function readSavedQuiz(stores: Store[] = browserStores()): SavedQuiz | null {
  for (const store of stores) {
    try {
      const state = JSON.parse(store.getItem(STORAGE_KEY) ?? "null") as SavedQuiz | null;
      if (state && isAccess(state.access) && (!state.pending || !state.pending.previous || isAccess(state.pending.previous))) {
        const { votes, ...saved } = state;
        return !saved.pending && validVotes(votes) ? { ...saved, votes } : saved;
      }
    } catch { /* Try the other storage area or start the welcome screen. */ }
  }
  return null;
}

export function rememberQuiz(quiz: SavedQuiz, stores: Store[] = browserStores()) {
  const serialized = JSON.stringify(quiz);
  for (const store of stores) {
    try { store.setItem(STORAGE_KEY, serialized); } catch { /* The mounted page can still play without storage. */ }
  }
}

export function createQuizAccess(): QuizAccess {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  const key = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return { id: crypto.randomUUID(), key };
}

export function enterQuizAction(saved: SavedQuiz): Action {
  if (!saved.pending) return { action: "resume", access: saved.access };
  if (saved.pending.previous) return { action: "reset", access: saved.pending.previous, next: saved.access };
  return { action: "start", access: saved.access };
}
