/**
 * Reactions: a player taps one of a few emoji during an online game and everyone in the room
 * sees it for a moment under that player's card. Stored as rooms/{code}/reactions/{uid} =
 * { e, at } (only the latest one per player; the rules allow one every 1.5 s).
 */
import type { MessageKey } from '../i18n';

export const REACTIONS = [
  ['like', '👍'],
  ['clap', '👏'],
  ['haha', '😂'],
  ['wow', '😮'],
  ['hmm', '🤔'],
  ['oops', '😅'],
  ['cry', '😭'],
  ['sad', '😔'],
  ['angry', '😠'],
  ['cool', '😎'],
  ['thanks', '🙏'],
  ['love', '❤️'],
  ['sleepy', '😴'],
  ['yay', '🎉'],
] as const;

export type ReactionId = (typeof REACTIONS)[number][0];

export const emojiOf = (id: string) => REACTIONS.find(([k]) => k === id)?.[1] ?? null;
export const labelKey = (id: ReactionId) => `rx_${id}` as MessageKey;

/** how long a reaction stays on screen */
export const SHOW_MS = 2600;
/** a player can send one reaction every … (the rules enforce 1.5 s) */
export const COOLDOWN_MS = 2000;

/**
 * Reactions to show now: those newer than what this device has already seen and sent within
 * the last few seconds (so joining or reloading does not replay old ones).
 */
export function freshReactions(
  reactions: Record<string, { e: string; at: number }> | undefined,
  seen: Record<string, number>,
  now: number,
) {
  const out: { uid: string; e: string; at: number }[] = [];
  for (const [uid, r] of Object.entries(reactions ?? {})) {
    if (!r || typeof r.at !== 'number' || !emojiOf(r.e)) continue;
    if (r.at <= (seen[uid] ?? 0)) continue;
    if (now - r.at > 5000) continue;
    out.push({ uid, e: r.e, at: r.at });
  }
  return out;
}

/** What a computer player answers to a reaction (a friendly one, picked with `rand` in [0, 1)). */
const BOT_REPLIES: Record<ReactionId, ReactionId[]> = {
  like: ['thanks', 'cool', 'like'],
  clap: ['thanks', 'cool'],
  haha: ['haha', 'oops'],
  wow: ['cool', 'haha'],
  hmm: ['hmm', 'cool'],
  oops: ['haha', 'hmm'],
  cry: ['love', 'oops'],
  sad: ['love', 'hmm'],
  angry: ['oops', 'haha'],
  cool: ['cool', 'wow'],
  thanks: ['love', 'like'],
  love: ['love', 'thanks'],
  sleepy: ['sleepy', 'haha'],
  yay: ['yay', 'clap'],
};
export function botReply(id: ReactionId, rand: number): ReactionId {
  const opts = BOT_REPLIES[id];
  return opts[Math.min(opts.length - 1, Math.floor(rand * opts.length))];
}
