import { describe, expect, it } from 'vitest';
import { vnDay } from './plays';

describe('vnDay', () => {
  it('uses Vietnam time (UTC+7)', () => {
    expect(vnDay(Date.UTC(2026, 11, 7, 16, 59))).toBe('2026-12-07'); // 23:59 in Vietnam
    expect(vnDay(Date.UTC(2026, 11, 7, 17, 0))).toBe('2026-12-08'); // 00:00 in Vietnam
  });
});
