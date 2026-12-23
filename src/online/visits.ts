/**
 * Visit counter: stats/visits/total and stats/visits/daily/<YYYY-MM-DD> (Vietnam time) go up
 * by one when someone opens the website or the app, once per tab (or app launch), not on every
 * reload. Like the play counter it stores nothing about the visitor and is best-effort.
 *
 * A link such as trochoigiadinh.com/?ref=zalo also adds one to stats/refs/zalo (same once per
 * tab), so the owner can see in the Firebase Console which post or group brought visitors. Only
 * the label is sent: lowercase letters, digits and hyphens, at most 24 characters.
 */
import { createLogger } from '../lib/logger';
import { idToken } from './firebase';
import { increment, online, vnDay } from './plays';

const log = createLogger('visits');
const KEY = 'fg:visit-counted';
/** Late enough that the first screen is drawn and in use before Firebase is started. */
const DELAY_MS = 3000;

/** The `?ref=` label of a link (also inside the hash), or null when missing or not a short slug. */
export function refFromUrl(search: string, hash = ''): string | null {
  const q = (hash.split('?')[1] ?? '').split('#')[0];
  for (const part of [search, q]) {
    const v = new URLSearchParams(part).get('ref')?.trim().toLowerCase();
    if (v && /^[a-z0-9-]{1,24}$/.test(v)) return v;
  }
  return null;
}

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
    const label = refFromUrl(location.search, location.hash);
    idToken(true)
      .then((token) =>
        Promise.allSettled([
          increment('stats/visits/total', token),
          increment(`stats/visits/daily/${vnDay()}`, token),
          ...(label ? [increment(`stats/refs/${label}`, token)] : []),
        ]),
      )
      .then((rs) => {
        const failed = rs.find((r) => r.status === 'rejected');
        if (failed) throw failed.reason;
      })
      .catch((e) => log.info('visit not counted', String(e)));
  }, DELAY_MS);
}
