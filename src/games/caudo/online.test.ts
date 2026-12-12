import { describe, expect, it } from 'vitest';
import {
  LATE_MS,
  REVEAL_MS,
  applyNext,
  applyRight,
  applyTimeUp,
  initialCauDoState,
  winnerOf,
} from './online';

const T0 = 1_000_000;
const start = () => initialCauDoState(['a', 'b', 'c'], ['R1', 'R2'], 30, T0);

describe('Đố dân gian online', () => {
  it('the first right answer scores 1 and shows the answer; a second one changes nothing', () => {
    const s1 = applyRight(start(), 'b', 0, T0 + 5000)!;
    expect(s1.scores).toEqual({ a: 0, b: 1, c: 0 });
    expect(s1.by).toBe('b');
    expect(s1.until).toBe(T0 + 5000 + REVEAL_MS);
    expect(applyRight(s1, 'a', 0, T0 + 5100)).toBeNull();
  });

  it('refuses answers to another riddle, from outsiders, or long after the time ran out', () => {
    expect(applyRight(start(), 'a', 1, T0)).toBeNull();
    expect(applyRight(start(), 'zz', 0, T0)).toBeNull();
    expect(applyRight(start(), 'a', 0, T0 + 30_000 + LATE_MS + 1)).toBeNull();
    // just after the clock: still counts (it was sent in time)
    expect(applyRight(start(), 'a', 0, T0 + 30_000 + 500)).not.toBeNull();
  });

  it('time up: nobody scores, only once the clock (and the late margin) ran out', () => {
    expect(applyTimeUp(start(), 0, T0 + 30_000)).toBeNull();
    const s = applyTimeUp(start(), 0, T0 + 30_000 + LATE_MS)!;
    expect(s.by).toBe('');
    expect(s.scores).toEqual({ a: 0, b: 0, c: 0 });
    expect(applyTimeUp(s, 0, T0 + 40_000)).toBeNull();
  });

  it('next riddle after the pause, then the end with the winner', () => {
    const s1 = applyRight(start(), 'c', 0, T0 + 1000)!;
    expect(applyNext(s1, 0, T0 + 1000)).toBeNull(); // still showing the answer
    const s2 = applyNext(s1, 0, s1.until!)!;
    expect(s2.q).toBe(1);
    expect(s2.by).toBeUndefined();
    expect(s2.until).toBeUndefined();
    expect(s2.deadline).toBe(s1.until! + 30_000);
    expect(applyNext(s1, 0, s1.until!)).not.toBeNull(); // pure function: same input, same output
    const s3 = applyRight(s2, 'c', 1, s2.deadline - 1)!;
    const end = applyNext(s3, 1, s3.until!)!;
    expect(end.done).toBe(true);
    expect(end.winner).toBe('c');
    expect(applyNext(end, 1, end.until! + 1)).toBeNull();
  });

  it('a tie at the top, or no points at all, is a draw', () => {
    expect(winnerOf({ a: 2, b: 2, c: 1 })).toBe('draw');
    expect(winnerOf({ a: 0, b: 0 })).toBe('draw');
    expect(winnerOf({ a: 1, b: 3 })).toBe('b');
  });
});
