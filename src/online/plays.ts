/**
 * Play counter shared by everyone: stats/plays/<game> is a number that goes up by one when a
 * game starts (a new round on one device, or a new online round, counted once by the host).
 * The same play is also added to stats/daily/<YYYY-MM-DD>/<game> (day in Vietnam time), so
 * plays per day can be seen in the Firebase Console.
 * Nothing about the player is stored. It uses plain HTTPS requests (no live database
 * connection on pages without online play) and is best-effort: offline or blocked, a play is
 * skipped silently and the numbers are simply not shown.
 */
import { useEffect, useRef, useState } from 'react';
import { createLogger } from '../lib/logger';
import { idToken, isOnlineConfigured, restUrl } from './firebase';
import type { GameId } from './types';

const log = createLogger('plays');

export type PlayCounts = Partial<Record<GameId, number>>;

export const online = () =>
  isOnlineConfigured && (typeof navigator === 'undefined' || navigator.onLine !== false);

/** Today's date in Vietnam time (UTC+7, no daylight saving), as YYYY-MM-DD. */
export function vnDay(now = Date.now()): string {
  return new Date(now + 7 * 3600_000).toISOString().slice(0, 10);
}

/** One database increment: no read first, so plays from many devices never overwrite each other. */
export async function increment(path: string, token: string) {
  const res = await fetch(restUrl(path, token), {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ '.sv': { increment: 1 } }),
  });
  if (!res.ok) throw new Error(`write ${path} ${res.status}`);
}

/**
 * Adds one play to the total and to today's count. Two separate requests, so a failure of
 * one (for example the daily rules not yet published) never loses the other.
 */
async function addOne(game: GameId) {
  const token = await idToken(true);
  const results = await Promise.allSettled([
    increment(`stats/plays/${game}`, token),
    increment(`stats/daily/${vnDay()}/${game}`, token),
  ]);
  const failed = results.find((r) => r.status === 'rejected');
  if (failed) throw failed.reason;
}

/**
 * Counting waits a moment after the game opens: the game screen appears without extra work
 * (signing in, starting Firebase), and a page reloaded at once sends nothing instead of a
 * request cut off halfway, which Safari reports as an error. Returns a cancel function.
 */
const DELAY_MS = 1000;

export function countPlay(game: GameId): () => void {
  const id = setTimeout(() => {
    if (!online()) return;
    addOne(game).catch((e) => log.info('play not counted', { game, e: String(e) }));
  }, DELAY_MS);
  return () => clearTimeout(id);
}

/** Counts a play each time `round` changes (once per round, also under StrictMode). */
export function useCountPlay(game: GameId, round: number, enabled = true) {
  const last = useRef<number | null>(null);
  useEffect(() => {
    if (!enabled || last.current === round) return;
    last.current = round;
    countPlay(game);
  }, [game, round, enabled]);
}

/** Play counts of every game, read when the page opens; null until known (or when offline). */
export function usePlayCounts(): PlayCounts | null {
  const [counts, setCounts] = useState<PlayCounts | null>(null);
  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      if (!online()) return;
      fetch(restUrl('stats/plays'))
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`read ${r.status}`))))
        .then((v: PlayCounts | null) => live && setCounts(v ?? {}))
        .catch((e) => log.info('play counts unavailable', String(e)));
    }, 300); // not during the page's first render, and not for pages left at once
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, []);
  return counts;
}

export function totalPlays(c: PlayCounts) {
  return Object.values(c).reduce<number>((a, n) => a + (Number(n) || 0), 0);
}

/** Plays of every game today (Vietnam time); null until known (or when offline). */
export function useTodayPlays(): number | null {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      if (!online()) return;
      fetch(restUrl(`stats/daily/${vnDay()}`))
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`read ${r.status}`))))
        .then((v: PlayCounts | null) => live && setN(totalPlays(v ?? {})))
        .catch((e) => log.info('today plays unavailable', String(e)));
    }, 300);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, []);
  return n;
}
