export type Kind = "human" | "ai";
export const QUESTIONS_PER_PART = 10;

export function isQuizRunId(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(value);
}

/** The internal ID identifies the run. The independent key authorizes this browser. */
export type QuizAccess = { id: string; key: string };

export type Source = {
  platform: "Facebook" | "LinkedIn" | "GitHub";
  date: string;
  url: string;
};

export type Tone = "below" | "chance" | "above";

export type QuestionCard = {
  position: number;
  ticket: string;
  text: string;
};

export type Question = QuestionCard & {
  phase: "question";
  quizId: string;
  total: number;
  next: QuestionCard | null;
};

export type Vote = Pick<QuestionCard, "position" | "ticket"> & { guess: Kind };

export type Result = {
  phase: "result";
  quizId: string;
  score: number;
  total: number;
  partSize: number;
  tone: Tone;
  firstTime: { score: number; total: number };
  contactSaved: boolean;
};
export type QuizState = Question | Result;

export type RevealedPost = {
  text: string;
  guess: Kind;
} & ({ kind: "human"; source: Source } | { kind: "ai" });

export type Review = { phase: "review"; offset: number; nextOffset: number | null; posts: RevealedPost[] };
export type ContactSaved = { phase: "contact-saved" };

export type Action =
  | { action: "start"; access: QuizAccess }
  | { action: "resume"; access: QuizAccess }
  | { action: "reset"; access: QuizAccess; next: QuizAccess }
  | { action: "continue"; access: QuizAccess; total: number }
  | { action: "review"; access: QuizAccess; total: number; offset: number }
  | { action: "contact"; access: QuizAccess; total: number; fullname: string; email: string;
      noticeVersion: string; noticeLanguage: string; marketingConsent: boolean }
  | ({ action: "answer"; access: QuizAccess } & Vote);
