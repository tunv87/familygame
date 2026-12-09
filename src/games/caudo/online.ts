/**
 * Đố dân gian online (2–4 players). Everyone sees the same riddle; each may answer as often as
 * they like. The first right answer scores 1 point and shows the answer to all; when the time
 * runs out nobody scores. After a short pause on the answer, the next riddle comes.
 *
 * Every change is a transaction on rooms/{code}/state that names the riddle it is about (`q`),
 * so two players answering at once, or several apps noticing the clock ran out, change it once.
 */
export const REVEAL_MS = 8000;
/** answers sent just before the clock ran out still count when they arrive a little late */
export const LATE_MS = 1500;

export interface CauDoOnlineState {
  uids: string[];
  /** the riddles of this game, in order */
  ids: string[];
  /** seconds per riddle */
  secs: number;
  /** index of the riddle being played */
  q: number;
  /** when the time for riddle q runs out (server clock, ms) */
  deadline: number;
  scores: Record<string, number>;
  /** riddle q is over: who answered it ('' = nobody, time ran out) … */
  by?: string;
  /** … and when the next riddle comes */
  until?: number;
  done?: boolean;
  /** the player with the most points, or 'draw' */
  winner?: string;
}

export function initialCauDoState(
  uids: string[],
  ids: string[],
  secs: number,
  now: number,
): CauDoOnlineState {
  return {
    uids,
    ids,
    secs,
    q: 0,
    deadline: now + secs * 1000,
    scores: Object.fromEntries(uids.map((u) => [u, 0])),
  };
}

/** The state as read back from the database (lists and numbers checked). */
export function clean(s: CauDoOnlineState): CauDoOnlineState {
  const uids = Array.isArray(s.uids) ? s.uids.filter((u) => typeof u === 'string') : [];
  const ids = Array.isArray(s.ids) ? s.ids.filter((u) => typeof u === 'string') : [];
  const scores: Record<string, number> = {};
  for (const u of uids) scores[u] = Number(s.scores?.[u]) || 0;
  return { ...s, uids, ids, scores };
}

/** `uid` typed the right answer to riddle `q`. */
export function applyRight(
  s: CauDoOnlineState,
  uid: string,
  q: number,
  now: number,
): CauDoOnlineState | null {
  if (s.done || s.q !== q || s.until !== undefined || !s.uids.includes(uid)) return null;
  if (now > s.deadline + LATE_MS) return null;
  const c = clean(s);
  return {
    ...c,
    scores: { ...c.scores, [uid]: c.scores[uid] + 1 },
    by: uid,
    until: now + REVEAL_MS,
  };
}

/** The time for riddle `q` ran out with no right answer. */
export function applyTimeUp(s: CauDoOnlineState, q: number, now: number): CauDoOnlineState | null {
  if (s.done || s.q !== q || s.until !== undefined || now < s.deadline + LATE_MS) return null;
  return { ...s, by: '', until: now + REVEAL_MS };
}

/** After the answer of riddle `q` was shown: the next riddle, or the end of the game. */
export function applyNext(s: CauDoOnlineState, q: number, now: number): CauDoOnlineState | null {
  if (s.done || s.q !== q || s.until === undefined || now < s.until) return null;
  const c = clean(s);
  if (q + 1 >= c.ids.length) return { ...c, done: true, winner: winnerOf(c.scores) };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { by, until, ...rest } = c;
  return { ...rest, q: q + 1, deadline: now + c.secs * 1000 };
}

export function winnerOf(scores: Record<string, number>): string {
  const best = Math.max(0, ...Object.values(scores));
  const top = Object.keys(scores).filter((u) => scores[u] === best);
  return best > 0 && top.length === 1 ? top[0] : 'draw';
}
