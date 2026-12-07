import type { MessageKey } from '../i18n';
import { useSettings, type ThemeId } from './settings';

export interface ThemeAssets {
  /** caro marks for X (first player) and O */
  x: string;
  o: string;
  confetti: string[];
  gameEmoji: Record<'numbers' | 'caro' | 'coganh' | 'oanquan' | 'noitu' | 'cangua', string>;
  /** hub title decoration */
  titleEmoji: string;
  themeColor: string;
  /** name shown in the theme picker */
  label: MessageKey;
  /** big picture on the theme card */
  pickEmoji: string;
  /** which recorded sound set (public/sounds/<set>) the theme uses */
  soundSet: 'classic' | 'cute';
  /** theme card colours: background, main colour, second colour, text */
  swatch: [string, string, string, string];
}

export const THEMES: Record<ThemeId, ThemeAssets> = {
  classic: {
    x: '✕',
    o: '◯',
    confetti: ['🎉', '⭐', '🎈', '✨', '🏆'],
    gameEmoji: {
      numbers: '🔢',
      caro: '⭕',
      coganh: '⚫',
      oanquan: '🪨',
      noitu: '🔗',
      cangua: '🐴',
    },
    titleEmoji: '',
    themeColor: '#ffb703',
    label: 'themeClassic',
    pickEmoji: '🎲',
    soundSet: 'classic',
    swatch: ['#fff8e7', '#ffb703', '#219ebc', '#1f2937'],
  },
  cute: {
    x: '💖',
    o: '⭐',
    confetti: ['💖', '🌸', '🦄', '✨', '🎀'],
    gameEmoji: {
      numbers: '🦄',
      caro: '💖',
      coganh: '🌸',
      oanquan: '🐚',
      noitu: '🧸',
      cangua: '🎠',
    },
    titleEmoji: '🎀',
    themeColor: '#ff8fc8',
    label: 'themeCute',
    pickEmoji: '🦄',
    soundSet: 'cute',
    swatch: ['#fff0f7', '#ff8fc8', '#b388ff', '#5b2147'],
  },
  tet: {
    x: '🧧',
    o: '🌼',
    confetti: ['🧧', '🌼', '🏮', '🎆', '🪙'],
    gameEmoji: {
      numbers: '🧧',
      caro: '🏮',
      coganh: '🎋',
      oanquan: '🪙',
      noitu: '🎆',
      cangua: '🐎',
    },
    titleEmoji: '🏮',
    themeColor: '#c1121f',
    label: 'themeTet',
    pickEmoji: '🧧',
    soundSet: 'classic',
    swatch: ['#fff3e0', '#c1121f', '#ffc233', '#6a0d12'],
  },
  xmas: {
    x: '🎄',
    o: '⛄',
    confetti: ['🎄', '❄️', '🎁', '⭐', '🔔'],
    gameEmoji: {
      numbers: '🎁',
      caro: '🎄',
      coganh: '⛄',
      oanquan: '🍪',
      noitu: '🔔',
      cangua: '🦌',
    },
    titleEmoji: '🎄',
    themeColor: '#1f7a4d',
    label: 'themeXmas',
    pickEmoji: '🎅',
    soundSet: 'cute',
    swatch: ['#eef7f1', '#c8102e', '#1f7a4d', '#123d2a'],
  },
};

export function useTheme(): ThemeAssets {
  return THEMES[useSettings().theme];
}
