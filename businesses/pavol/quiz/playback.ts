import type { Kind, QuestionCard, QuizState, Vote } from "./protocol";

// One visible card and one prefetched card can receive a tip before the server replies.
export const MAX_QUEUED_VOTES = 2;

function voteFor(card: QuestionCard, votes: readonly Vote[]): Vote | undefined {
  return votes.find((vote) => vote.position === card.position && vote.ticket === card.ticket);
}

export function displayedQuiz(confirmed: QuizState | null, votes: readonly Vote[]) {
  let state = confirmed;
  if (state?.phase === "question" && state.next && voteFor(state, votes)) {
    state = { ...state, ...state.next, next: null };
  }
  const pendingGuess = state?.phase === "question" ? voteFor(state, votes)?.guess ?? null : null;
  return { state, pendingGuess };
}

export function queueVote(confirmed: QuizState, votes: readonly Vote[], ticket: string, guess: Kind): Vote[] | null {
  const view = displayedQuiz(confirmed, votes);
  if (view.state?.phase !== "question" || view.state.ticket !== ticket ||
      view.pendingGuess || votes.length >= MAX_QUEUED_VOTES) return null;
  return [...votes, { position: view.state.position, ticket, guess }];
}

/** Reconcile a retry or a second tab without replaying a tip the server already recorded. */
export function remainingVotes(confirmed: QuizState, votes: readonly Vote[]): Vote[] {
  if (confirmed.phase !== "question") return [];
  const head = voteFor(confirmed, votes);
  if (!head) return [];
  const tail = confirmed.next && voteFor(confirmed.next, votes);
  return tail ? [head, tail] : [head];
}
