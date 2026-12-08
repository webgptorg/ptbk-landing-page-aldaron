"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import Image from "next/image";
import { createContactNoticeFields } from "@/lib/contacts/contactSubmissionPolicy";
import { QUESTIONS_PER_PART, type Action, type ContactSaved, type Kind, type QuizState, type RevealedPost, type Review, type Tone } from "./protocol";
import { PAVOL_QUIZ_API_PATH } from "./quizPaths";
import { QuizFollowUp } from "./QuizFollowUp";
import { displayedQuiz, queueVote, remainingVotes } from "./playback";
import { createQuizAccess, enterQuizAction, readSavedQuiz, rememberQuiz, type SavedQuiz } from "./session";
import { swipeFeedback, swipeGuess, swipeIntent, type SwipeFeedback, type SwipeIntent } from "./swipe";

const guesses = { human: "Napsal Pavol", ai: "Napsala AI" } satisfies Record<Kind, string>;
const choiceOrder = ["ai", "human"] as const;
const resultCopy = {
  below: "Nespletl sis tlačítka? Kdybys tipy obrátil, dopadl bys líp.",
  chance: "Mince by to zvládla zhruba stejně.",
  above: "Dobrá práce. Zatím jsi nad náhodným tipováním.",
} satisfies Record<Tone, string>;

const DAY = new Intl.DateTimeFormat("cs-CZ", { dateStyle: "long", timeZone: "UTC" });
const MONTH = new Intl.DateTimeFormat("cs-CZ", { month: "long", year: "numeric", timeZone: "UTC" });

function displayDate(iso: string) {
  const date = new Date((iso.length === 7 ? iso + "-01" : iso) + "T12:00:00Z");
  return (iso.length === 7 ? MONTH : DAY).format(date);
}

type IconName = "feed" | "heart" | "bubble" | "globe" | "dots" | "check" | "miss" | "link" | "chevron";

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, React.ReactNode> = {
    feed: <><rect x="4" y="4.5" width="16" height="15" rx="3"/><path d="M8 9h8m-8 4h6m-6 3.5h3"/></>,
    heart: <path d="M20.5 9c0 3.8-8.5 8.5-8.5 8.5S3.5 12.8 3.5 9a4 4 0 0 1 8.5-.2 4 4 0 0 1 8.5.2Z"/>,
    bubble: <path d="M20 11.4a7.5 7.5 0 0 1-7.9 7 9 9 0 0 1-2.8-.5l-4.1 1.4 1.2-3.1a6.6 6.6 0 0 1-2.3-4.8 7.5 7.5 0 0 1 7.9-7 7.5 7.5 0 0 1 8 7Z"/>,
    globe: <><circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c3 2.4 3 13.6 0 16-3-2.4-3-13.6 0-16Z"/></>,
    dots: <><circle cx="5" cy="12" r=".7"/><circle cx="12" cy="12" r=".7"/><circle cx="19" cy="12" r=".7"/></>,
    check: <path d="m5 12 4 4 10-10"/>,
    miss: <path d="m7 7 10 10M17 7 7 17"/>,
    link: <><path d="M10 14a4 4 0 0 0 5.7 0l3.3-3.3a4 4 0 0 0-5.7-5.7l-1.6 1.6"/><path d="M14 10a4 4 0 0 0-5.7 0L5 13.3a4 4 0 1 0 5.7 5.7l1.6-1.6"/></>,
    chevron: <path d="m6 9 6 6 6-6"/>,
  };
  return <svg aria-hidden="true" focusable="false" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Avatar({ large = false }: { large?: boolean }) {
  return <span className={large ? "avatar portrait avatar-large" : "avatar portrait"} aria-hidden="true">
    <Image src="/people/pavol-hejny-studio-neat.webp" alt="" width={1080} height={1440} draggable={false} unoptimized/>
  </span>;
}

function Progress({ position, total }: { position: number; total: number }) {
  return <div className="progress">
    <span className="feed-mark"><Icon name="feed" size={18}/></span>
    <div className="progress-bars" role="progressbar" aria-label="Příspěvky" aria-valuemin={0} aria-valuemax={total}
      aria-valuenow={position + 1} aria-valuetext={"Příspěvek " + (position + 1) + " z " + total}>
      {total <= 20 ? Array.from({ length: total }, (_, index) =>
        <span key={index} data-progress={index < position ? "done" : index === position ? "now" : "later"}/>) :
        <span className="progress-linear" style={{ "--filled": ((position + 1) / total * 100) + "%" } as CSSProperties}/>}
    </div>
    <span className="progress-number" aria-hidden="true"><strong>{position + 1}</strong><span> / {total}</span></span>
  </div>;
}

function PostHeader() {
  return <header className="post-header">
    <Avatar/>
    <div className="byline"><span>Pavol Hejný</span><Icon name="globe" size={14}/></div>
    <span className="post-dots"><Icon name="dots" size={18}/></span>
  </header>;
}

function RevealCard({ post, index }: { post: RevealedPost; index: number }) {
  const correct = post.kind === post.guess;
  return <li className="reveal-card">
    <header className="reveal-header">
      <span className="reveal-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
      <h3>{post.kind === "human" ? "Pavol Hejný" : "Pavol Hejný AI"}</h3>
      <span className={correct ? "mark correct" : "mark incorrect"}><Icon name={correct ? "check" : "miss"} size={14}/>{correct ? "Správně" : "Vedle"}</span>
    </header>
    <p className="reveal-text">{post.text}</p>
    <footer className="reveal-footer">
      <span>Tvůj tip: {guesses[post.guess]}</span>
      {post.kind === "human" && <a href={post.source.url} target="_blank" rel="noopener noreferrer"
        aria-label={"Otevřít originál na " + post.source.platform + " z " + displayDate(post.source.date)}>
        <Icon name="link" size={15}/><span>{post.source.platform} <span aria-hidden="true">·</span> <time dateTime={post.source.date}>{displayDate(post.source.date)}</time></span>
      </a>}
    </footer>
  </li>;
}

class QuizError extends Error {}

async function request<T extends QuizState | Review | ContactSaved>(action: Action): Promise<T> {
  const response = await fetch(PAVOL_QUIZ_API_PATH, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(action),
    signal: AbortSignal.timeout(12000),
  });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok || !payload || typeof payload !== "object" || !("phase" in payload)) {
    const code = payload && typeof payload === "object" && "error" in payload ? payload.error : "unavailable";
    throw new QuizError(typeof code === "string" ? code : "unavailable");
  }
  return payload as T;
}

type GameSession = { saved: SavedQuiz | null; confirmed: QuizState | null };
const EMPTY_GAME: GameSession = { saved: null, confirmed: null };

function showGame({ saved, confirmed }: GameSession) {
  return displayedQuiz(confirmed, saved?.votes ?? []);
}

function screenKey(state: QuizState | null) {
  if (!state) return "intro";
  return state.phase === "question" ? state.ticket : "result-" + state.total;
}

type Drag = { id: number; x: number; y: number; intent: SwipeIntent; ticket: string };
type SwipeMotion = SwipeFeedback & { offset: number; tracking: boolean };
const REST: SwipeMotion = { kind: null, strength: 0, offset: 0, tracking: false };
type ReviewPage = { posts: RevealedPost[]; nextOffset: number | null };
const percentage = (n: number, total: number) => total ? Math.round(n / total * 100) : 0;

export default function PavolQuiz() {
  const [game, setGame] = useState<GameSession>(EMPTY_GAME);
  const { saved } = game;
  const { state, pendingGuess } = showGame(game);
  const screen = screenKey(state);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<"missing" | "retry" | null>(null);
  const [review, setReview] = useState<ReviewPage | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [swipe, setSwipe] = useState<SwipeMotion>(REST);
  // Event handlers and the sender share the latest queue even before React paints.
  const latest = useRef<GameSession>(EMPTY_GAME);
  const drag = useRef<Drag | null>(null);
  const locked = useRef(false);
  const sending = useRef(false);
  const focusTarget = useRef<HTMLElement | null>(null);
  const reviewTarget = useRef<HTMLHeadingElement | null>(null);
  const resetDialog = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const restored = { saved: readSavedQuiz(), confirmed: null };
    latest.current = restored;
    setGame(restored);
    setReady(true);
  }, []);

  useEffect(() => {
    if (screen === "intro") return;
    focusTarget.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [screen]);

  useEffect(() => {
    if (reviewOpen) reviewTarget.current?.focus();
  }, [reviewOpen]);

  function updateGame(saved: SavedQuiz, confirmed: QuizState | null) {
    const next = { saved, confirmed };
    if (screenKey(showGame(latest.current).state) !== screenKey(showGame(next).state)) {
      drag.current = null;
      setSwipe(REST);
      setReviewOpen(false);
      setReview(null);
    }
    latest.current = next;
    rememberQuiz(saved);
    setGame(next);
  }

  function adopt(record: SavedQuiz, next: QuizState) {
    const votes = remainingVotes(next, record.votes ?? []);
    updateGame(votes.length ? { access: record.access, votes } : { access: record.access }, next);
  }

  async function enter(record: SavedQuiz) {
    if (locked.current || sending.current) return;
    locked.current = true;
    setWaiting(true);
    setError(null);
    setVoteError(null);
    // Keep the new credentials even before the response, so Retry uses the same ID.
    updateGame(record, null);
    try {
      const next = await request<QuizState>(enterQuizAction(record));
      adopt(record, next);
    } catch (reason) {
      setError(reason instanceof QuizError && reason.message === "no_session"
        ? "Tenhle průchod se nepodařilo obnovit. Můžeš to zkusit znovu nebo kvíz resetovat."
        : "Kvíz se nepodařilo načíst. Zkus to znovu. Žádný nový průchod se sám nevytvoří.");
    } finally {
      setWaiting(false);
      locked.current = false;
    }
    if (latest.current.confirmed) void flushVotes();
  }

  function start(reset = false) {
    const access = createQuizAccess();
    const previous = reset ? saved?.pending?.previous ?? saved?.access : undefined;
    void enter({ access, pending: { previous } });
  }

  async function flushVotes() {
    if (sending.current || locked.current || !latest.current.saved?.votes?.length) return;
    sending.current = true;
    setSyncing(true);
    setVoteError(null);
    try {
      while (true) {
        const record = latest.current.saved;
        const vote = record?.votes?.[0];
        if (!record || !vote || record.pending || !latest.current.confirmed) break;
        let next: QuizState;
        try {
          next = await request<QuizState>({ action: "answer", access: record.access, ...vote });
        } catch (reason) {
          if (!(reason instanceof QuizError && reason.message === "out_of_order")) throw reason;
          next = await request<QuizState>({ action: "resume", access: record.access });
        }
        const current = latest.current.saved;
        if (!current || current.access.id !== record.access.id) break;
        if (next.quizId !== record.access.id || (next.phase === "question" && next.position < vote.position)) {
          throw new QuizError("out_of_order");
        }
        // A fast tap on the prefetched card may have appended a second vote while the first was saving.
        // A reply that made no progress must leave the vote available for a manual retry.
        const stillQueued = remainingVotes(next, current.votes ?? []);
        if (stillQueued[0]?.ticket === vote.ticket) throw new QuizError("out_of_order");
        adopt(current, next);
      }
    } catch (reason) {
      setVoteError(reason instanceof QuizError && reason.message === "no_session" ? "missing" : "retry");
    } finally {
      sending.current = false;
      setSyncing(false);
    }
  }

  function choose(guess: Kind, ticket: string) {
    const { saved, confirmed } = latest.current;
    if (!saved || saved.pending || !confirmed || locked.current || voteError === "missing") return;
    const votes = queueVote(confirmed, saved.votes ?? [], ticket, guess);
    if (!votes) return;
    updateGame({ ...saved, votes }, confirmed);
    void flushVotes();
  }

  async function continueQuiz() {
    if (!saved || saved.pending || state?.phase !== "result" || locked.current || sending.current) return;
    locked.current = true;
    setWaiting(true);
    setError(null);
    try {
      const next = await request<QuizState>({ action: "continue", access: saved.access, total: state.total });
      adopt(saved, next);
    } catch {
      setError("Další otázky se nepodařilo načíst. Dosavadní výsledek zůstal uložený.");
    } finally {
      setWaiting(false);
      locked.current = false;
    }
  }

  async function submitContact(fullname: string, email: string): Promise<string | null> {
    const { saved: record, confirmed } = latest.current;
    if (!record || record.pending || confirmed?.phase !== "result" || locked.current || sending.current) {
      return "Kontakt se nepodařilo uložit. Zkus to znovu u výsledku.";
    }
    locked.current = true;
    setWaiting(true);
    try {
      await request<ContactSaved>({ action: "contact", access: record.access, total: confirmed.total,
        fullname, email, ...createContactNoticeFields("cs") });
      adopt(record, { ...confirmed, contactSaved: true });
      return null;
    } catch (reason) {
      return reason instanceof QuizError && reason.message === "notice_changed"
        ? "Formulář se změnil. Obnov stránku a zkus to znovu."
        : "Kontakt se nepodařilo uložit. Zkus to znovu. Výsledek kvízu je uložený.";
    } finally {
      locked.current = false;
      setWaiting(false);
    }
  }

  async function loadReview(from = 0) {
    if (!saved || saved.pending || state?.phase !== "result" || locked.current || sending.current) return;
    locked.current = true;
    setWaiting(true);
    setError(null);
    try {
      const page = await request<Review>({ action: "review", access: saved.access, total: state.total, offset: from });
      setReview((existing) => ({
        posts: page.offset === 0 ? page.posts : [...(existing?.posts ?? []), ...page.posts],
        nextOffset: page.nextOffset,
      }));
      setReviewOpen(true);
    } catch {
      setError("Rozpis se nepodařilo načíst. Zkus to znovu.");
    } finally {
      setWaiting(false);
      locked.current = false;
    }
  }

  function toggleReview() {
    if (!review) void loadReview();
    else setReviewOpen((open) => !open);
  }

  function pointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || !event.isPrimary || locked.current || drag.current || state?.phase !== "question" ||
        pendingGuess !== null || voteError === "missing" ||
        (event.target instanceof Element && event.target.closest("button, a"))) return;
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, intent: "undecided", ticket: state.ticket };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function pointerMove(event: PointerEvent<HTMLDivElement>) {
    const action = drag.current;
    if (!action || action.id !== event.pointerId) return;
    const dx = event.clientX - action.x;
    const dy = event.clientY - action.y;
    if (action.intent === "undecided") action.intent = swipeIntent(dx, dy);
    if (action.intent === "horizontal") {
      setSwipe({ ...swipeFeedback(dx, event.currentTarget.clientWidth), tracking: true, offset: Math.max(-120, Math.min(120, dx)) });
    }
  }

  function cancelDrag(id: number) {
    if (drag.current?.id !== id) return;
    drag.current = null;
    setSwipe(REST);
  }

  function pointerUp(event: PointerEvent<HTMLDivElement>) {
    const action = drag.current;
    if (!action || action.id !== event.pointerId) return;
    const dx = event.clientX - action.x;
    const guess = action.intent === "vertical" ? null : swipeGuess(dx, event.clientY - action.y, event.currentTarget.clientWidth);
    cancelDrag(event.pointerId);
    if (guess) choose(guess, action.ticket);
  }

  const busy = waiting || syncing;
  const activeChoice = pendingGuess ?? swipe.kind;
  const intensity = pendingGuess ? 1 : swipe.strength;
  const scorePercent = state?.phase === "result" ? percentage(state.score, state.total) : 0;

  return <main className="feed-shell">
    {state && <h1 className="sr-only">Pavol nebo AI?</h1>}
    {saved && <div className="quiz-toolbar">
      <button className="text-button" type="button" onClick={() => resetDialog.current?.showModal()} disabled={busy}>Resetovat</button>
    </div>}
    {!state && <section className="welcome-card result-card" aria-labelledby="welcome-title">
      <Avatar large/>
      <h1 id="welcome-title">Pavol nebo AI?</h1>
      <p>Tipni si, kdo napsal příspěvek. Začni s {QUESTIONS_PER_PART} otázkami a pak můžeš pokračovat.</p>
      <button className="primary-button" type="button" disabled={!ready || waiting}
        onClick={() => saved ? void enter(saved) : start()}>
        {waiting ? "Načítám kvíz…" : saved?.pending ? "Zkusit znovu" : saved ? "Pokračovat v kvízu" : "Spustit kvíz"}
      </button>
    </section>}
    {state?.phase === "question" && <>
      <Progress position={state.position} total={state.total}/>
      <div className="swipe-stage" key={state.ticket} onPointerDown={pointerDown} onPointerMove={pointerMove}
        onPointerUp={pointerUp} onPointerCancel={(event) => cancelDrag(event.pointerId)}
        onLostPointerCapture={(event) => cancelDrag(event.pointerId)}>
        <div className={swipe.tracking ? "swipe-frame tracking" : "swipe-frame"}
          style={{ "--drag-x": swipe.offset + "px", "--drag-angle": swipe.offset / 23 + "deg" } as CSSProperties}>
          <article className="post-card" ref={(node) => { focusTarget.current = node; }}
            tabIndex={-1} aria-label={"Příspěvek " + (state.position + 1) + " z " + state.total}>
            <PostHeader/>
            <p className="post-text">{state.text}</p>
            <div className="social" aria-hidden="true">
              <div className="social-bar"><span className="reaction"><Icon name="heart" size={14}/></span><Icon name="bubble" size={18}/></div>
            </div>
          </article>
        </div>
      </div>
      <div className="choices" role="group" aria-label="Kdo to napsal?" data-tracking={swipe.tracking || undefined}
        style={{ "--vote-intensity": intensity * 100 + "%", "--vote-depth": intensity * 3 + "px" } as CSSProperties}>
        {choiceOrder.map((kind) =>
          <button key={kind} type="button" className="choice" data-kind={kind}
            data-feedback={activeChoice === null ? undefined : activeChoice === kind ? "active" : "muted"}
            disabled={pendingGuess !== null || voteError === "missing"} onClick={() => choose(kind, state.ticket)}>{guesses[kind]}</button>
        )}
      </div>
      {pendingGuess !== null && syncing
        ? <p className="sync-status" role="status">Ukládám tip…</p>
        : <p className="swipe-hint"><span aria-hidden="true">←</span> Vlevo AI <span aria-hidden="true">·</span> Vpravo Pavol <span aria-hidden="true">→</span></p>}
    </>}
    {state?.phase === "result" && <>
      <section className="result-card arriving" tabIndex={-1} ref={(node) => { focusTarget.current = node; }}
        aria-labelledby="score-value">
        <div className="result-icon" aria-hidden="true"><Icon name="check" size={23}/></div>
        <p className="result-kicker">Celkový výsledek</p>
        <h2 className="score" id="score-value" aria-label={state.score + " správně z " + state.total}>
          <strong aria-hidden="true">{state.score}</strong> <span aria-hidden="true">/ {state.total}</span>
        </h2>
        <p className="result-percent">{scorePercent} % správně</p>
        <p className="result-line">{resultCopy[state.tone]}</p>
        {state.firstTime.total < state.total && <p className="first-time">
          U příspěvků, které jsi viděl poprvé, máš {state.firstTime.score} z {state.firstTime.total} správně
          {" "}({percentage(state.firstTime.score, state.firstTime.total)} %).
        </p>}
        <div className="result-actions">
          <button type="button" className="primary-button" onClick={continueQuiz} disabled={waiting}>
            Pokračovat o dalších {state.partSize}
          </button>
          <button type="button" className="review-button" onClick={toggleReview} disabled={waiting} aria-expanded={reviewOpen}>
            {reviewOpen ? "Skrýt rozpis" : "Zobrazit rozpis odpovědí"}
            <span className={reviewOpen ? "chevron is-open" : "chevron"}><Icon name="chevron" size={17}/></span>
          </button>
        </div>
      </section>
      <QuizFollowUp key={state.quizId} busy={waiting} received={state.contactSaved} onSubmit={submitContact}/>
      {reviewOpen && review && <section className="review" aria-labelledby="review-heading">
        <h2 id="review-heading" className="sr-only" tabIndex={-1} ref={reviewTarget}>Rozpis příspěvků</h2>
        <ol>{review.posts.map((post, index) => <RevealCard key={index} post={post} index={index}/>)}</ol>
        {review.nextOffset !== null && <button className="review-button review-more" type="button" disabled={waiting}
          onClick={() => void loadReview(review.nextOffset ?? 0)}>Načíst další odpovědi</button>}
      </section>}
    </>}
    {error && <div className="error-card" role="alert">{error}</div>}
    {voteError && <div className="error-card" role="alert">
      {voteError === "missing"
        ? "Tenhle průchod už není dostupný. Nový můžeš spustit tlačítkem Resetovat."
        : "Tipy se zatím nepodařilo potvrdit. Můžeš je odeslat znovu bez změny odpovědí."}
      {voteError === "retry" && <button className="text-button" type="button" onClick={() => void flushVotes()}>Zkusit znovu</button>}
    </div>}
    <dialog className="reset-dialog" ref={resetDialog} aria-labelledby="reset-title" aria-describedby="reset-detail">
      <h2 id="reset-title">Opravdu začít nový kvíz?</h2>
      <p id="reset-detail">Tenhle průchod ukončíš a skóre začne od nuly.</p>
      <form method="dialog" className="reset-actions">
        <button className="review-button" type="submit" autoFocus>Ne, pokračovat</button>
        <button className="primary-button" type="button" onClick={() => {
          resetDialog.current?.close();
          start(true);
        }}>Ano, začít nový</button>
      </form>
    </dialog>
    <noscript><p className="error-card">Pro kvíz zapni JavaScript.</p></noscript>
  </main>;
}
