import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sfx } from '../lib/sound';
import { ReactionPicker } from '../online/Reactions';
import { SHOW_MS, botReply, type ReactionId } from '../online/reactions';

type Shown = Record<string, { id: ReactionId; at: number }>;

/**
 * Reactions against the computer: the player taps one (shown under their card as 'me') and a
 * moment later one of the computer players answers under its own card.
 */
export function useBotReactions(bots: string[]) {
  const [shown, setShown] = useState<Shown>({});
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((id) => window.clearTimeout(id)), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
  const show = (key: string, id: ReactionId) => {
    const at = Date.now();
    sfx.pop();
    setShown((s) => ({ ...s, [key]: { id, at } }));
    later(
      () =>
        setShown((s) => {
          if (s[key]?.at !== at) return s;
          const next = { ...s };
          delete next[key];
          return next;
        }),
      SHOW_MS,
    );
  };
  const send = (id: ReactionId) => {
    show('me', id);
    if (!bots.length) return;
    const bot = bots[Math.floor(Math.random() * bots.length)];
    const reply = botReply(id, Math.random());
    later(() => show(bot, reply), 900 + Math.random() * 700);
  };
  return { of: (key: string) => shown[key] ?? null, send };
}

/** The status line with the 😊 button beside it (only when playing the computer). */
export function RxRow({
  on,
  onSend,
  children,
}: {
  on: boolean;
  onSend: (id: ReactionId) => void;
  children: ReactNode;
}) {
  if (!on) return <>{children}</>;
  return (
    <div className="rx-row">
      <span aria-hidden />
      {children}
      <ReactionPicker onSend={onSend} />
    </div>
  );
}
