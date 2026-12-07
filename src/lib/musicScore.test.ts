import { describe, expect, it } from 'vitest';
import { SONGS, composeBar, songsFor } from './musicScore';

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('[AU-10] generated background music', () => {
  it('seven songs with different tempos, chords and several motifs', () => {
    expect(SONGS).toHaveLength(7);
    expect(new Set(SONGS.map((s) => s.bpm)).size).toBe(7);
    for (const s of SONGS) {
      expect(s.chords.length).toBeGreaterThanOrEqual(4);
      expect(s.motifs.length).toBeGreaterThanOrEqual(4);
      // pentatonic or major scale, two octaves
      expect(s.scale).toHaveLength(s.inOrder ? 14 : 10);
      // a tune played in order has one chord per bar
      if (s.inOrder) expect(s.chords).toHaveLength(s.motifs.length);
      for (const m of s.motifs) {
        expect(m).toHaveLength(8);
        for (const d of m) expect(d).toBeLessThan(s.scale.length);
      }
    }
  });

  it('every composed bar stays in the scale and inside the bar', () => {
    for (const s of SONGS) {
      const rand = seeded(7);
      let notes = 0;
      for (let b = 0; b < 200; b++) {
        const bar = composeBar(s, rand, b);
        for (const n of bar) {
          expect(s.scale).toContain(n.freq);
          expect(n.at).toBeGreaterThanOrEqual(0);
          expect(n.at + n.len).toBeLessThanOrEqual(8);
        }
        notes += bar.length;
      }
      expect(notes / 200, `${s.id}: bars should not be empty`).toBeGreaterThan(2);
    }
  });

  it('the melody keeps changing (not the same bar over and over)', () => {
    const rand = seeded(3);
    const bars = new Set(
      Array.from({ length: 40 }, () => JSON.stringify(composeBar(SONGS[0], rand))),
    );
    expect(bars.size).toBeGreaterThan(15);
  });

  it('a carol plays its bars in order, note for note', () => {
    const jingle = SONGS.find((s) => s.id === 'jingle')!;
    const first = composeBar(jingle, seeded(1), 0).map((n) => n.freq);
    expect(first).toHaveLength(6); // jin-gle bells, jin-gle bells
    expect(new Set(first).size).toBe(1);
    expect(composeBar(jingle, seeded(2), 8)).toEqual(composeBar(jingle, seeded(9), 0));
  });

  it('each theme has its own songs', () => {
    const lists = (['classic', 'cute', 'tet', 'xmas'] as const).map((t) =>
      songsFor(t).map((s) => s.id),
    );
    expect(lists[2]).toContain('xuanve');
    expect(lists[2]).toContain('tetque');
    expect(lists[3]).toContain('jingle');
    expect(lists[3]).toContain('deck');
    expect(new Set(lists.map((l) => l[0])).size).toBe(4); // each opens with its own song
  });

  it('the cute theme starts with the bouncy song more often', () => {
    const cute = songsFor('cute').map((s) => s.id);
    expect(cute.filter((id) => id === 'vuichoi').length).toBeGreaterThan(1);
    expect(new Set(songsFor('classic').map((s) => s.id)).size).toBe(3);
  });
});
