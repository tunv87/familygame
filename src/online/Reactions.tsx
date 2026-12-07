import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { useT } from '../i18n';
import { createLogger } from '../lib/logger';
import { sfx } from '../lib/sound';
import { serverNow } from './firebase';
import {
  COOLDOWN_MS,
  REACTIONS,
  SHOW_MS,
  emojiOf,
  freshReactions,
  labelKey,
  type ReactionId,
} from './reactions';
import { sendReaction } from './room';
import type { Room, RoomPlayer } from './types';

const log = createLogger('reactions');

type Shown = Record<string, { id: ReactionId; until: number; at: number }>;
const Ctx = createContext<(p?: RoomPlayer) => { id: ReactionId; at: number } | null>(() => null);

/** The reaction a player sent a moment ago, if any (shown under their card). */
export const useReactionOf = (p?: RoomPlayer) => useContext(Ctx)(p);

/** Watches the room's reactions and shows each new one for a couple of seconds. */
export function ReactionsProvider({ room, children }: { room: Room; children: ReactNode }) {
  const [shown, setShown] = useState<Shown>({});
  const seen = useRef<Record<string, number> | null>(null);

  useEffect(() => {
    // the first time: whatever is there was sent before we arrived
    if (seen.current === null) {
      seen.current = {};
      for (const [u, r] of Object.entries(room.reactions ?? {}))
        if (r && typeof r.at === 'number') seen.current[u] = r.at;
      return;
    }
    const fresh = freshReactions(room.reactions, seen.current, serverNow());
    if (!fresh.length) return;
    for (const f of fresh) seen.current[f.uid] = f.at;
    sfx.pop();
    setShown((s) => {
      const next = { ...s };
      for (const f of fresh)
        next[f.uid] = { id: f.e as ReactionId, at: f.at, until: Date.now() + SHOW_MS };
      return next;
    });
  }, [room.reactions]);

  // take each one away when its time is up
  useEffect(() => {
    const ends = Object.values(shown).map((v) => v.until);
    if (!ends.length) return;
    const id = window.setTimeout(
      () =>
        setShown((s) =>
          Object.fromEntries(Object.entries(s).filter(([, v]) => v.until > Date.now())),
        ),
      Math.max(0, Math.min(...ends) - Date.now()) + 30,
    );
    return () => window.clearTimeout(id);
  }, [shown]);

  const players = room.players ?? {};
  const of = (p?: RoomPlayer) => {
    if (!p) return null;
    // chips get the player object, not the uid: match it (same name and join time)
    const uid = Object.keys(players).find(
      (u) => players[u] === p || (players[u].joinedAt === p.joinedAt && players[u].name === p.name),
    );
    const r = uid ? shown[uid] : undefined;
    return r ? { id: r.id, at: r.at } : null;
  };
  return <Ctx.Provider value={of}>{children}</Ctx.Provider>;
}

/** The bubble under a player's card. */
export function ReactionBubble({ player }: { player?: RoomPlayer }) {
  return <RxBubble r={useReactionOf(player)} />;
}

/** A reaction bubble (put it inside a `.player` card). */
export function RxBubble({ r }: { r: { id: ReactionId; at: number } | null | undefined }) {
  const t = useT();
  if (!r) return null;
  return (
    <span className="rx-bubble" key={r.at} data-testid="rx-bubble" data-rx={r.id}>
      {emojiOf(r.id)}
      <small>{t(labelKey(r.id))}</small>
    </span>
  );
}

/** 😊 button for players: opens the tray of reactions. */
export function ReactionButton({ code, uid }: { code: string; uid: string }) {
  return (
    <ReactionPicker
      onSend={(id) => {
        sendReaction(code, uid, id).catch((e) => log.warn('send failed', String(e)));
      }}
    />
  );
}

/** The 😊 button and its tray; `onSend` gets at most one reaction every COOLDOWN_MS. */
export function ReactionPicker({ onSend }: { onSend: (id: ReactionId) => void }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const [cooling, setCooling] = useState(false);
  const send = (id: ReactionId) => {
    setOpen(false);
    if (Date.now() - last.current < COOLDOWN_MS) return;
    last.current = Date.now();
    setCooling(true);
    window.setTimeout(() => setCooling(false), COOLDOWN_MS);
    onSend(id);
  };
  return (
    <div className="rx-wrap">
      <button
        className="icon-btn rx-btn"
        aria-label={t('reactions')}
        aria-expanded={open}
        disabled={cooling}
        onClick={() => {
          sfx.tap();
          setOpen((o) => !o);
        }}
        data-testid="rx-open"
      >
        😊
      </button>
      {open && (
        <>
          <div className="rx-scrim" onClick={() => setOpen(false)} />
          <div className="rx-tray" role="menu" data-testid="rx-tray">
            {REACTIONS.map(([id, emoji]) => (
              <button key={id} role="menuitem" onClick={() => send(id)} data-testid={`rx-${id}`}>
                <b>{emoji}</b>
                <span>{t(labelKey(id))}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
