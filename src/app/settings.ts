import { useSyncExternalStore } from 'react';
import { load, save } from '../lib/storage';

export type Lang = 'vi' | 'en';
export type ThemeId = 'classic' | 'cute' | 'tet' | 'xmas';
export const THEME_IDS: readonly ThemeId[] = ['classic', 'cute', 'tet', 'xmas'];

export interface Settings {
  /** game sound effects */
  sound: boolean;
  vibrate: boolean;
  /** background music (off by default) */
  music: boolean;
  bigText: boolean;
  lang: Lang;
  theme: ThemeId;
}

export interface Profile {
  name: string;
  avatar: string;
}

/** First launch: Vietnamese devices get Vietnamese, everyone else English. */
function detectLang(): Lang {
  const langs =
    typeof navigator === 'undefined' ? [] : (navigator.languages ?? [navigator.language]);
  return langs.some((l) => l?.toLowerCase().startsWith('vi')) ? 'vi' : 'en';
}

/**
 * `?lang=vi` / `?lang=en` in the link (e.g. trochoigiadinh.com/?lang=vi in a Facebook post) beats
 * the device language; also accepted inside the hash (`/#/?lang=vi`).
 */
export function langFromUrl(search: string, hash = ''): Lang | null {
  const q = (hash.split('?')[1] ?? '').split('#')[0];
  for (const part of [search, q]) {
    const v = new URLSearchParams(part).get('lang')?.toLowerCase();
    if (v === 'vi' || v === 'en') return v;
  }
  return null;
}

export const AVATARS = ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🐯', '🐸', '🐵', '🦄', '🐧', '🐢'];

function createStore<T>(key: string, fallback: T, clean: (v: T) => T) {
  let value = clean(load(key, fallback));
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (patch: Partial<T>) => {
      value = { ...value, ...patch };
      save(key, value);
      listeners.forEach((l) => l());
    },
    subscribe: (l: () => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const pick = <V>(v: unknown, allowed: readonly V[], fallback: V): V =>
  allowed.includes(v as V) ? (v as V) : fallback;
const bool = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);

/** Saved data can be old, hand-edited or corrupt: keep only valid values. */
export function cleanSettings(s: Settings): Settings {
  return {
    sound: bool(s.sound, true),
    // older versions had one switch for sound + vibration
    vibrate: bool(s.vibrate, bool(s.sound, true)),
    music: bool(s.music, false),
    bigText: bool(s.bigText, false),
    lang: pick(s.lang, ['vi', 'en'] as const, detectLang()),
    theme: pick(s.theme, THEME_IDS, 'classic'),
  };
}

export function cleanProfile(p: Profile): Profile {
  return {
    name: typeof p.name === 'string' ? p.name.slice(0, 20) : '',
    avatar: pick(p.avatar, AVATARS, AVATARS[0]),
  };
}

const settingsStore = createStore<Settings>(
  'settings',
  // `vibrate` has no default here on purpose: when it was never saved, cleanSettings
  // derives it from `sound`, so people who had turned off "sound & vibration" stay silent.
  {
    sound: true,
    music: false,
    bigText: false,
    lang: detectLang(),
    theme: 'classic',
  } as Settings,
  cleanSettings,
);
const profileStore = createStore<Profile>(
  'profile',
  { name: '', avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)] },
  cleanProfile,
);

// A language in the link wins over the device language and the saved choice, and is saved.
const urlLang =
  typeof location === 'undefined' ? null : langFromUrl(location.search, location.hash);
if (urlLang && settingsStore.get().lang !== urlLang) settingsStore.set({ lang: urlLang });

export const getSettings = settingsStore.get;
export const setSettings = settingsStore.set;
export const getProfile = profileStore.get;
export const setProfile = profileStore.set;
export const subscribeProfile = profileStore.subscribe;

export function useSettings(): Settings {
  return useSyncExternalStore(settingsStore.subscribe, settingsStore.get);
}

export function useProfile(): Profile {
  return useSyncExternalStore(profileStore.subscribe, profileStore.get);
}
