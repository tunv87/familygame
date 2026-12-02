import type { ReactNode } from 'react';
import { useT } from '../../i18n';
import { Avatar } from '../../ui/components';
import { HORSE_COLORS } from './CaNguaBoard';
import { HOME, horsesOf, type CaNguaState, type Color } from './logic';

/** One thing that happened, shown in the "just now" list (newest first). */
export interface CnEvent {
  id: number;
  color: Color;
  text: string;
}

/** Keeps the newest `max` events. */
export const pushEvent = (list: CnEvent[], color: Color, text: string, max = 3): CnEvent[] => [
  { id: (list[0]?.id ?? 0) + 1, color, text },
  ...list.slice(0, max - 1),
];

/** How many of a colour's horses are in its home column. */
export const homeCount = (s: CaNguaState, c: Color) =>
  horsesOf(c).filter((h) => s.horses[h] >= HOME).length;

/** A small round horse token of one colour (the same horse as on the board). */
export function HorseToken({ color, size = 28 }: { color: Color; size?: number }) {
  return (
    <svg
      className="cn-token"
      width={size}
      height={size}
      viewBox="-0.5 -0.5 1 1"
      aria-hidden="true"
      style={{ flex: 'none' }}
    >
      <circle r={0.46} fill={HORSE_COLORS[color]} stroke="#fff" strokeWidth={0.07} />
      <path
        fill="#fff"
        transform="scale(1.05)"
        d="M-0.2 0.26h0.42v-0.07h-0.05l-0.03-0.18c0.06-0.03 0.1-0.09 0.1-0.17 0-0.1-0.07-0.19-0.18-0.2l-0.04-0.07-0.06 0.07c-0.1 0.02-0.18 0.1-0.2 0.2l-0.03 0.07 0.07 0.04 0.07-0.05 0.04 0.03-0.08 0.16h-0.05z"
      />
    </svg>
  );
}

/**
 * A player: avatar with their horse colour, name, "you" tag, how many horses are home (dots),
 * the games won in this room (online) and, on their turn, a "playing" pill.
 */
export function CnPlayerCard({
  color,
  name,
  avatar,
  me,
  active,
  home,
  wins,
  offline,
  testId,
  extra,
}: {
  color: Color;
  name: string;
  avatar: string;
  me?: boolean;
  active?: boolean;
  home: number;
  wins?: number;
  offline?: boolean;
  testId?: string;
  extra?: ReactNode;
}) {
  const t = useT();
  const ink = HORSE_COLORS[color];
  return (
    <div
      className={`player cn-player ${active ? 'active' : ''} ${offline ? 'offline' : ''}`}
      style={{ ['--cn-ink' as string]: ink }}
      data-testid={testId}
    >
      <span className="avatar-wrap">
        <Avatar emoji={avatar} />
      </span>
      <span className="cn-player-main">
        <span className="cn-player-top">
          <HorseToken color={color} size={20} />
          <span className="name">{name}</span>
          {me && <span className="cn-me">{t('you')}</span>}
        </span>
        <span className="cn-home" aria-label={t('cnHomeCount', { n: home })}>
          <span className="cn-home-dots" aria-hidden="true">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className={i < home ? 'on' : ''} />
            ))}
          </span>
          <span className="cn-home-text">{t('cnHomeShort', { n: home })}</span>
        </span>
      </span>
      <span className="cn-player-side">
        {active && <span className="cn-turn-pill">{t('cnPlaying')}</span>}
        {wins !== undefined && (
          <span
            className="score cn-wins"
            title={t('cnWins', { n: wins })}
            data-testid={testId && `${testId}-score`}
          >
            🏆 {wins}
          </span>
        )}
      </span>
      {extra}
    </div>
  );
}

/** What just happened: the newest line always, the two before it on a computer screen. */
export function CnLog({ events, fallback }: { events: CnEvent[]; fallback?: string }) {
  const t = useT();
  return (
    <div className="cn-log" data-testid="cn-message">
      <span className="cn-log-title">{t('cnJustNow')}</span>
      {events.length === 0 ? (
        <span className="cn-log-row muted">{fallback ?? ''}</span>
      ) : (
        events.map((e, i) => (
          <span key={e.id} className={`cn-log-row ${i ? 'old' : ''}`}>
            <HorseToken color={e.color} size={20} />
            <span>{e.text}</span>
          </span>
        ))
      )}
    </div>
  );
}

/**
 * The dice and the Roll button, in a box coloured like the player whose turn it is. The Roll
 * button only shows when it can be pressed; otherwise the box says whose turn it is.
 */
export function CnTurnPanel({
  turn,
  mine,
  status,
  dice,
  canRoll,
  onRoll,
}: {
  turn: Color;
  /** it is the turn of someone using this screen */
  mine: boolean;
  status: string;
  dice: ReactNode;
  canRoll: boolean;
  onRoll: () => void;
}) {
  const t = useT();
  return (
    <div
      className={`cn-turn ${mine ? 'mine' : 'wait'}`}
      style={{ ['--cn-ink' as string]: HORSE_COLORS[turn] }}
    >
      <div className="cn-turn-head">
        {!mine && <HorseToken color={turn} size={26} />}
        <span className="status-line" data-testid="status">
          {status}
        </span>
      </div>
      <div className="cn-controls">
        {dice}
        {/* always in the page (tests and screen readers find it), shown only when it works */}
        <button
          className={`btn grow cn-roll ${canRoll ? '' : 'off'}`}
          data-testid="cn-roll"
          disabled={!canRoll}
          aria-hidden={!canRoll}
          tabIndex={canRoll ? 0 : -1}
          onClick={onRoll}
        >
          🎲 {t('cnRoll')}
        </button>
      </div>
    </div>
  );
}
