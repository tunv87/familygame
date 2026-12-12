/**
 * Đố dân gian: Vietnamese folk riddles answered by typing. The riddles live in riddles.json
 * (built by scripts/build-caudo.mjs from data/caudo/), loaded when the game opens.
 */
import { shuffle } from '../../lib/rng';

export type Difficulty = 0 | 1 | 2; // dễ, trung bình, khó

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export interface Riddle {
  id: string;
  cat: string;
  diff: Difficulty;
  question: string;
  /** the answer to show first, then the other accepted answers */
  answers: string[];
  hint: string;
  explanation: string;
}

export interface RiddleBank {
  cats: Category[];
  riddles: Riddle[];
  byId: Map<string, Riddle>;
}

type RawRow = [string, string, number, string, string, string, string];
export interface RawBank {
  cats: Category[];
  r: RawRow[];
}

function decode(b64: string): string[] {
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const list = JSON.parse(new TextDecoder().decode(bytes));
  return Array.isArray(list) ? list.filter((a) => typeof a === 'string') : [];
}

export function parseBank(raw: RawBank): RiddleBank {
  const riddles: Riddle[] = raw.r.map(([id, cat, diff, question, key, hint, explanation]) => ({
    id,
    cat,
    diff: (diff === 1 || diff === 2 ? diff : 0) as Difficulty,
    question,
    answers: decode(key),
    hint,
    explanation,
  }));
  return { cats: raw.cats, riddles, byId: new Map(riddles.map((r) => [r.id, r])) };
}

let bank: Promise<RiddleBank> | null = null;
/** The riddles, downloaded once (they are a separate file of the app). */
export function loadBank(): Promise<RiddleBank> {
  bank ??= import('./riddles.json')
    .then((m) => parseBank((m.default ?? m) as unknown as RawBank))
    .catch((e) => {
      bank = null; // try again next time
      throw e;
    });
  return bank;
}

/** words people put before an answer that do not change it ("con gà" = "gà", "đó là gà") */
const FILLERS = [
  'chinh la',
  'do la',
  'day la',
  'la',
  'mot',
  'con',
  'cai',
  'chiec',
  'qua',
  'trai',
  'cay',
  'bong',
];

/** Lower case, no tone marks, no punctuation, no leading filler words. */
export function normalize(s: string): string {
  let v = s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
  for (let changed = true; changed;) {
    changed = false;
    for (const f of FILLERS) {
      if (v.startsWith(f + ' ') && v.length > f.length + 1) {
        v = v.slice(f.length + 1);
        changed = true;
      }
    }
  }
  return v;
}

/** Is this typed text one of the riddle's answers? Tone marks and case do not matter. */
export function isCorrect(riddle: Riddle, typed: string): boolean {
  const v = normalize(typed);
  return v !== '' && riddle.answers.some((a) => normalize(a) === v);
}

/**
 * `count` riddles in random order: from one category (or all), riddles not in `avoid` first
 * (those seen recently).
 */
export function pickRiddles(
  all: readonly Riddle[],
  count: number,
  rand: () => number,
  opts: { cat?: string; avoid?: ReadonlySet<string> } = {},
): string[] {
  const pool = all.filter((r) => !opts.cat || r.cat === opts.cat);
  const fresh = shuffle(
    pool.filter((r) => !opts.avoid?.has(r.id)),
    rand,
  );
  const seen = shuffle(
    pool.filter((r) => opts.avoid?.has(r.id)),
    rand,
  );
  return [...fresh, ...seen].slice(0, count).map((r) => r.id);
}

export const COUNTS = [5, 10, 15, 20] as const;
export const SECONDS = [30, 60, 90] as const;
export const DEFAULT_COUNT = 10;
export const DEFAULT_SECS = 60;
