/**
 * Visit counter: stats/visits/total and stats/visits/daily/<YYYY-MM-DD> (Vietnam time) go up
 * by one when someone opens the website or the app, once per tab (or app launch), not on every
 * reload. Like the play counter it stores nothing about the visitor and is best-effort.
 */
import { useEffect, useState } from 'react';
import { createLogger } from '../lib/logger';
import { idToken, restUrl } from './firebase';
import { increment, online, vnDay } from './plays';

const log = createLogger('visits');
const KEY = 'fg:visit-counted';
/** Late enough that the first screen is drawn and in use before Firebase is started. */
const DELAY_MS = 3000;

function alreadyCounted(): boolean {
  try {
    if (sessionStorage.getItem(KEY)) return true;
    sessionStorage.setItem(KEY, '1');
  } catch {
    /* storage blocked: count it */
  }
  return false;
}

/** Counts this visit once per tab; call when the app starts. */
export function countVisit() {
  setTimeout(() => {
    if (!online() || alreadyCounted()) return;
    idToken(true)
      .then((token) =>
        Promise.allSettled([
          increment('stats/visits/total', token),
          increment(`stats/visits/daily/${vnDay()}`, token),
        ]),
      )
      .then((rs) => {
        const failed = rs.find((r) => r.status === 'rejected');
        if (failed) throw failed.reason;
      })
      .catch((e) => log.info('visit not counted', String(e)));
  }, DELAY_MS);
}

/** Total visits, read when the page opens; null until known (or when offline). */
export function useVisitCount(): number | null {
  const [n, setN] = useState<number | null>(null);
  useEffect(() => {
    let live = true;
    const id = setTimeout(() => {
      if (!online()) return;
      fetch(restUrl('stats/visits/total'))
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`read ${r.status}`))))
        .then((v: unknown) => live && setN(Number(v) || 0))
        .catch((e) => log.info('visit count unavailable', String(e)));
    }, 300);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, []);
  return n;
}
