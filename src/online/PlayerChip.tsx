import type { ReactNode, CSSProperties } from 'react';
import { Avatar } from '../ui/components';
import { inkOf } from '../games/numbers/NumbersBoard';
import { useTheme } from '../app/theme';
import { ReactionBubble } from './Reactions';
import type { RoomPlayer } from './types';

export function PlayerChip({
  player,
  mark,
  stone,
  score,
  active,
  color,
  testId,
  note,
  ready,
  className = '',
  style,
  youLabel,
}: {
  player?: RoomPlayer;
  mark?: 'x' | 'o';
  /** Cờ gánh piece colour */
  stone?: 'black' | 'white';
  score?: number;
  active?: boolean;
  color?: string;
  testId?: string;
  /** small note before the score, e.g. "3 từ" in Nối từ */
  note?: ReactNode;
  /** waiting room: this player tapped Ready */
  ready?: boolean;
  className?: string;
  style?: CSSProperties;
  /** a "You" tag on this chip */
  youLabel?: string;
}) {
  const theme = useTheme();
  return (
    <div
      className={`player ${active ? 'active' : ''} ${player && !player.online ? 'offline' : ''} ${
        ready ? 'ready' : ''
      } ${className}`}
      style={color ? { borderColor: color, ...style } : style}
      data-you={youLabel}
      data-testid={testId}
    >
      <span className="avatar-wrap">
        <Avatar emoji={player?.avatar ?? '❔'} />
        {mark ? <span className={`badge ${mark}`}>{mark === 'x' ? theme.x : theme.o}</span> : null}
        {stone ? <span className={`badge cg-badge ${stone}`} /> : null}
        {ready ? (
          <span className="badge ready-badge" data-testid={testId && `${testId}-ready`}>
            ✅
          </span>
        ) : null}
      </span>
      <span className="name">{player?.name ?? '…'}</span>
      {note ? (
        <span className="player-note" data-testid={testId && `${testId}-note`}>
          {note}
        </span>
      ) : null}
      {score !== undefined && (
        <span
          className={`score ${note ? 'with-note' : ''}`}
          style={color ? { color: inkOf(color) } : undefined}
          data-testid={testId && `${testId}-score`}
        >
          {score}
        </span>
      )}
      <ReactionBubble player={player} />
    </div>
  );
}
