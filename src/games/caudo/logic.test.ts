import { describe, expect, it } from 'vitest';
import { createRng } from '../../lib/rng';
import raw from './riddles.json';
import { isCorrect, normalize, parseBank, pickRiddles, type RawBank, type Riddle } from './logic';

const bank = parseBank(raw as unknown as RawBank);
const riddle = (answers: string[]): Riddle => ({
  id: 'X1',
  cat: 'dong_vat',
  diff: 0,
  question: 'Con gì mào đỏ?',
  answers,
  hint: '',
  explanation: '',
});

describe('normalize', () => {
  it('drops case, tone marks, punctuation and leading filler words', () => {
    expect(normalize('  Con GÀ trống! ')).toBe('ga trong');
    expect(normalize('Đó là cái đèn')).toBe('den');
    expect(normalize('quả dừa')).toBe('dua');
    expect(normalize('trái dừa')).toBe('dua');
    expect(normalize('đ')).toBe('d');
  });
  it('keeps a filler word that is the whole answer', () => {
    expect(normalize('con')).toBe('con');
  });
});

describe('isCorrect', () => {
  const gà = riddle(['Con gà trống', 'gà trống']);
  it('accepts the answer with or without tone marks', () => {
    expect(isCorrect(gà, 'con gà trống')).toBe(true);
    expect(isCorrect(gà, 'con ga trong')).toBe(true);
    expect(isCorrect(gà, 'GA TRONG')).toBe(true);
    expect(isCorrect(gà, 'đó là con gà trống.')).toBe(true);
  });
  it('refuses other answers and empty text', () => {
    expect(isCorrect(gà, 'con vịt')).toBe(false);
    expect(isCorrect(gà, 'gà trống thiến')).toBe(false);
    expect(isCorrect(gà, '   ')).toBe(false);
  });
});

describe('the riddle bank', () => {
  it('has 500 riddles in 10 categories, each with an answer, hint and explanation', () => {
    expect(bank.riddles.length).toBeGreaterThanOrEqual(500);
    expect(bank.cats.length).toBe(10);
    for (const r of bank.riddles) {
      expect(r.answers.length, r.id).toBeGreaterThan(0);
      expect(r.question.trim(), r.id).not.toBe('');
      expect(r.explanation.trim(), r.id).not.toBe('');
      expect(
        bank.cats.some((c) => c.id === r.cat),
        r.id,
      ).toBe(true);
      // every riddle can be answered by typing its own answer, with or without tone marks
      expect(isCorrect(r, r.answers[0]), r.id).toBe(true);
      expect(isCorrect(r, normalize(r.answers[0])), r.id).toBe(true);
    }
  });
  it('does not show the answers as plain text in the app files', () => {
    expect(JSON.stringify(raw)).not.toContain('Con gà trống');
  });
});

describe('pickRiddles', () => {
  it('picks distinct riddles of the chosen category', () => {
    const ids = pickRiddles(bank.riddles, 10, createRng(1), { cat: 'do_vat' });
    expect(new Set(ids).size).toBe(10);
    for (const id of ids) expect(bank.byId.get(id)?.cat).toBe('do_vat');
  });
  it('prefers riddles not seen before', () => {
    const pool = bank.riddles.filter((r) => r.cat === 'nghe_nghiep');
    const avoid = new Set(pool.slice(0, pool.length - 5).map((r) => r.id));
    const ids = pickRiddles(bank.riddles, 5, createRng(2), { cat: 'nghe_nghiep', avoid });
    for (const id of ids) expect(avoid.has(id)).toBe(false);
    // asking for more than the unseen ones fills up with seen riddles
    expect(pickRiddles(bank.riddles, 8, createRng(3), { cat: 'nghe_nghiep', avoid })).toHaveLength(
      8,
    );
  });
});

describe('riddle text', () => {
  it('prose questions are one line: only verse (a short line, like lục bát) may break lines', () => {
    const prose = bank.riddles.filter((r) => {
      const lines = r.question.split('\n');
      return lines.length > 1 && lines.every((l) => l.split(/\s+/).length >= 9);
    });
    expect(prose.map((r) => r.id)).toEqual([]);
  });
});
