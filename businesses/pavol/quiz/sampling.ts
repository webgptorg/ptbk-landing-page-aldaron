import type { Kind, Source, Tone } from "./protocol";

export type Post = ({ kind: "human"; source: Source } | { kind: "ai" }) & { text: string };
export type Pool = Record<Kind, readonly Post[]>;
export type SeenPost = { kind: Kind; text: string; times: number };

/** Use rejection sampling so every index is equally likely. The category toss is separate. */
export function randomBelow(limit: number): number {
  if (!Number.isInteger(limit) || limit < 1 || limit > 0x100000000) throw new RangeError("Invalid range");
  const stop = Math.floor(0x100000000 / limit) * limit;
  const word = new Uint32Array(1);
  do crypto.getRandomValues(word); while (word[0] >= stop);
  return word[0] % limit;
}

export function drawPosts(pool: Pool, count: number, random = randomBelow, history: readonly SeenPost[] = []): Post[] {
  if (!Number.isSafeInteger(count) || count < 1 || !pool.human.length || !pool.ai.length) {
    throw new RangeError("A positive round length and two nonempty pools are required");
  }
  const seen = new Map(history.map(({ kind, text, times }) => [kind + "\0" + text, times]));
  const countFor = (post: Post) => seen.get(post.kind + "\0" + post.text) ?? 0;
  let last: Post | undefined;
  return Array.from({ length: count }, () => {
    const kind = random(2) === 0 ? "human" : "ai";
    // Prefer unseen texts, then the least-played ones in this category. This
    // keeps the category toss unbiased even when one bank runs out first.
    const least = pool[kind].reduce((min, post) => Math.min(min, countFor(post)), Infinity);
    let candidates = pool[kind].filter((post) => countFor(post) === least);
    if (last && least > 0) {
      const different = candidates.filter((post) => post.text !== last?.text);
      if (different.length) candidates = different;
    }
    const post = candidates[random(candidates.length)];
    seen.set(kind + "\0" + post.text, least + 1);
    last = post;
    return post;
  });
}

export function classifyScore(score: number, total: number): Tone {
  if (score * 5 < total * 2) return "below";
  if (score * 5 > total * 3) return "above";
  return "chance";
}
