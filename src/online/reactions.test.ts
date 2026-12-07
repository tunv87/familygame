import { describe, expect, it } from 'vitest';
import { REACTIONS, botReply, emojiOf, freshReactions } from './reactions';

describe('[LG-36] reactions', () => {
  it('fourteen different reactions, each with an emoji', () => {
    expect(REACTIONS).toHaveLength(14);
    expect(new Set(REACTIONS.map(([id]) => id)).size).toBe(14);
    expect(emojiOf('haha')).toBe('😂');
    expect(emojiOf('rude')).toBeNull();
  });

  it('shows only new, recent and known reactions', () => {
    const now = 100_000;
    const r = {
      a: { e: 'haha', at: now - 500 }, // new
      b: { e: 'like', at: now - 500 }, // already seen
      c: { e: 'love', at: now - 60_000 }, // old: someone reloading must not replay it
      d: { e: 'rude', at: now - 100 }, // not one of ours
    };
    expect(freshReactions(r, { b: now - 500 }, now)).toEqual([
      { uid: 'a', e: 'haha', at: now - 500 },
    ]);
    expect(freshReactions(undefined, {}, now)).toEqual([]);
  });
});

describe('[LG-36] the computer answers a reaction', () => {
  it('always with a real reaction, for any random number', () => {
    for (const [id] of REACTIONS)
      for (const r of [0, 0.3, 0.6, 0.999]) expect(emojiOf(botReply(id, r))).toBeTruthy();
  });
});
