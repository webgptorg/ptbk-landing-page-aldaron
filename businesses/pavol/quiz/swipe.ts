import type { Kind } from "./protocol";

export type SwipeIntent = "undecided" | "horizontal" | "vertical";
export type SwipeFeedback = { kind: Kind | null; strength: number };
const DRAG_SLOP = 9;

export function swipeIntent(dx: number, dy: number): SwipeIntent {
  const x = Math.abs(dx);
  const y = Math.abs(dy);
  if (x >= DRAG_SLOP && x > y * 1.25) return "horizontal";
  if (y >= DRAG_SLOP && y >= x) return "vertical";
  return "undecided";
}

export function swipeFeedback(dx: number, cardWidth: number): SwipeFeedback {
  const threshold = Math.max(54, Math.min(92, cardWidth * 0.21));
  const strength = Math.max(0, Math.min(1, (Math.abs(dx) - DRAG_SLOP) / (threshold - DRAG_SLOP)));
  return { kind: strength === 0 ? null : dx > 0 ? "human" : "ai", strength };
}

export function swipeGuess(dx: number, dy: number, cardWidth: number): Kind | null {
  if (swipeIntent(dx, dy) !== "horizontal") return null;
  const { kind, strength } = swipeFeedback(dx, cardWidth);
  return strength === 1 ? kind : null;
}
