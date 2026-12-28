import { describe, expect, it } from 'vitest';
import blocked from './blocked.json';
import words from './words.json';

// Nối từ is a children's game: nothing sexual, vulgar, violent, or about drugs, alcohol, tobacco
// or gambling may be accepted or offered. To block a word, add it to blocked.json and run
// `python3 scripts/noitu-apply-blocklist.py`.
const rows = (words as { w: [string, string, number][] }).w;

const BAD_GLOSS =
  /prostitut|taxi dancer|dancing girl|pimp\b|pander|brothel|marijuana|cannabis|\bheroin\b|cocaine|\bopium\b|narcotic|porn|erotic|genital|penis|vagina|naked|\bnude|\brape|slut|whore|fuck|shit|bitch|bastard|genocide|massacre|slaughter|french kiss|virgin|gambl|casino|vulgar|obscene|alcoholic|liquor|tobacco|cigarette|drunk|bloody|\bgory\b/i;
// innocent words that happen to match (a fish, a flower)
const OK = new Set(['cá lăng', 'dâm bụt', 'lâm dâm']);
const BAD_VI =
  /mại dâm|dâm|gái điếm|tình dục|giao cấu|hiếp dâm|ma túy|ma tuý|cờ bạc|đánh bạc|chửi/i;

describe('Nối từ word list is safe for children', () => {
  it('has none of the blocked words', () => {
    const list = new Set(blocked.words);
    expect(list.size).toBeGreaterThan(100);
    const left = rows.map((r) => r[0]).filter((w) => list.has(w));
    expect(left).toEqual([]);
  });

  it('has no entry whose meaning is sexual, vulgar, violent or about drugs, drink, gambling', () => {
    const bad = rows.filter(
      (r) => !OK.has(r[0]) && (BAD_GLOSS.test(r[1]) || BAD_VI.test(r[1]) || BAD_VI.test(r[0])),
    );
    expect(bad.map((r) => `${r[0]} (${r[1]})`)).toEqual([]);
  });
});
