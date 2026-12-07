/**
 * Google Analytics 4 — website only (the iOS / Android app never loads it).
 * Runs only when VITE_GA_MEASUREMENT_ID is set and the page is the real site: not the app,
 * not the emulators, not localhost, not an automated browser (tests, store screenshots).
 * No advertising features: Google signals and ad personalisation are off.
 */
import { isNative } from './native';

type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

const env = import.meta.env;
const ID: string = (env.VITE_GA_MEASUREMENT_ID || '').trim();

export function analyticsEnabled(): boolean {
  if (!/^G-[A-Z0-9]+$/.test(ID)) return false;
  if (isNative || env.VITE_USE_EMULATOR === '1' || env.MODE === 'test') return false;
  if (typeof window === 'undefined' || navigator.webdriver) return false;
  const host = location.hostname;
  return !(host === 'localhost' || host === '127.0.0.1' || host === '' || host.endsWith('.local'));
}

let started = false;

// eslint-disable-next-line @typescript-eslint/no-unused-vars -- typed signature; the body pushes `arguments`
function gtag(..._args: unknown[]) {
  if (!started) return;
  // gtag.js reads the `arguments` object itself, so push it as-is
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer!.push(arguments);
}

export function setupAnalytics() {
  if (started || !analyticsEnabled()) return;
  started = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', ID, {
    // The app uses hash routes (#/caro), so page views are sent by trackPage on each route change.
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    app_version: __APP_VERSION__,
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ID)}`;
  document.head.append(s);
}

/** One page view per screen; the hash route (#/caro) becomes the page path (/caro). */
export function trackPage(path: string) {
  gtag('event', 'page_view', {
    page_path: path,
    page_location: `${location.origin}${path}`,
    page_title: document.title,
  });
}

/** A game round started (same moment the shared play counter counts it). */
export function trackGameStart(game: string) {
  gtag('event', 'game_start', { game });
}
