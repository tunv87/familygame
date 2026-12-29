import { registerSW } from 'virtual:pwa-register';
import { createLogger } from './logger';
import { isNative } from './native';

const log = createLogger('pwa');
const CHECK_EVERY_MS = 15 * 60 * 1000;

/**
 * Register the service worker and make sure players get new versions quickly.
 * iOS keeps home-screen web apps alive for a long time, so besides the check on
 * start we re-check whenever the app comes back to the foreground and every
 * 15 minutes. With registerType 'autoUpdate' the page reloads itself as soon as
 * a new version is installed.
 */
export function setupPwa() {
  // Native apps ship their files inside the app bundle: no service worker there.
  if (!('serviceWorker' in navigator) || import.meta.env.DEV || isNative) return;
  // A new service worker that takes over (skipWaiting + clientsClaim) means this page still runs the
  // old build: reload once so a returning visitor gets the new version at once, not after a manual reload.
  const hadController = !!navigator.serviceWorker.controller;
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    reloading = true;
    log.info('new service worker in control, reloading');
    window.location.reload();
  });
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(url, reg) {
      log.info('service worker registered', { url });
      if (!reg) return;
      const check = () => {
        if (navigator.onLine) reg.update().catch((e) => log.warn('update check failed', String(e)));
      };
      check(); // right away, not only after the first 15 minutes
      setInterval(check, CHECK_EVERY_MS);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') check();
      });
    },
    onNeedRefresh() {
      log.info('new version available, reloading');
      void updateSW(true);
    },
    onRegisterError(e) {
      log.error('service worker registration failed', e);
    },
  });
}
