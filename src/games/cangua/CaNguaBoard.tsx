import { useState } from 'react';
import { useT } from '../../i18n';
import { HOME_CELLS, STABLE_AT, TRACK_CELLS, horseAt } from './geometry';
import {
  ARM,
  COLORS,
  GATE,
  HOME,
  STABLE,
  colorOf,
  movesNow,
  type CaNguaState,
  type Color,
} from './logic';

export const HORSE_COLORS: Record<Color, string> = {
  0: '#e63946',
  1: '#1f78d1',
  2: '#2a9d5c',
  3: '#f2a900',
};
const TINT: Record<Color, string> = {
  0: '#fbd3d6',
  1: '#cfe3f7',
  2: '#cdebd9',
  3: '#fde9b0',
};

/** A small horse head, centred on 0,0, about 0.5 board cells tall. */
const HORSE_PATH =
  'M-0.2 0.26h0.42v-0.07h-0.05l-0.03-0.18c0.06-0.03 0.1-0.09 0.1-0.17 0-0.1-0.07-0.19-0.18-0.2' +
  'l-0.04-0.07-0.06 0.07c-0.1 0.02-0.18 0.1-0.2 0.2l-0.03 0.07 0.07 0.04 0.07-0.05 0.04 0.03' +
  '-0.08 0.16h-0.05z';

/** Grey stand-ins for the colours nobody plays: their stable and home column fade away. */
const OFF = { fill: '#ece3e8', inner: '#f8f3f6', tint: '#f3ecf0', ink: '#d3c4cc' };

/** The cells a horse passed over (not where it started or stopped), for the trail of the last move. */
function passedCells(horse: number, from: number, to: number): string[] {
  const out: string[] = [];
  for (let p = Math.max(0, from + 1); p < to; p++) {
    if (p > GATE && p < HOME) continue;
    const [y, x] = horseAt(horse, p);
    out.push(`${x - 0.5},${y - 0.5}`);
  }
  return out;
}

/**
 * The cross-shaped board with the horses. Horses in `playable` glow and can be tapped; `targets`
 * are where they would land (a dashed outline). Colours nobody plays are greyed out.
 */
export function CaNguaBoard({
  state,
  playable,
  targets = [],
  onHorse,
}: {
  state: CaNguaState;
  playable: number[];
  targets?: { horse: number; to: number }[];
  onHorse: (horse: number) => void;
}) {
  const t = useT();
  const starts = new Map(COLORS.map((c) => [String(TRACK_CELLS[c * ARM]), c]));
  const plays = (c: Color) => state.colors.includes(c);
  const last = state.last;
  const trail = new Set(last && last.to >= 0 ? passedCells(last.horse, last.from, last.to) : []);
  return (
    <div className="cn-wrap">
      <svg className="cn-board" viewBox="-0.1 -0.1 15.2 15.2" data-testid="cn-board">
        {COLORS.map((c) => {
          const [r, col] = STABLE_AT[c];
          const on = plays(c);
          return (
            <g key={`stable-${c}`} className={on ? undefined : 'cn-off'}>
              <rect
                x={col}
                y={r}
                width={6}
                height={6}
                rx={0.6}
                fill={on ? HORSE_COLORS[c] : OFF.fill}
              />
              <rect
                x={col + 0.7}
                y={r + 0.7}
                width={4.6}
                height={4.6}
                rx={0.5}
                fill={on ? '#fffaf0' : OFF.inner}
              />
              {[0, 1, 2, 3].map((i) => (
                <circle
                  key={i}
                  cx={col + 1.75 + (i % 2) * 2.5}
                  cy={r + 1.75 + Math.floor(i / 2) * 2.5}
                  r={0.72}
                  fill={on ? TINT[c] : OFF.tint}
                  stroke={on ? HORSE_COLORS[c] : OFF.ink}
                  strokeWidth={0.06}
                />
              ))}
            </g>
          );
        })}
        {TRACK_CELLS.map(([r, c], i) => {
          const start = starts.get(String([r, c]));
          const fill =
            start === undefined
              ? trail.has(`${c},${r}`)
                ? 'var(--cn-trail, #fde2ef)'
                : '#fffdf7'
              : plays(start)
                ? HORSE_COLORS[start]
                : OFF.fill;
          // the start cell shows which way the horses run
          const [nr, nc] = TRACK_CELLS[(i + 1) % TRACK_CELLS.length];
          const angle = (Math.atan2(nr - r, nc - c) * 180) / Math.PI;
          return (
            <g key={`t-${i}`}>
              <rect x={c} y={r} width={1} height={1} className="cn-cell" fill={fill} />
              {start !== undefined && (
                <path
                  className="cn-arrow"
                  transform={`translate(${c + 0.5} ${r + 0.5}) rotate(${angle})`}
                  d="M-0.24 -0.22 L0.22 0 L-0.24 0.22 Z"
                  fill={plays(start) ? '#fff' : OFF.ink}
                />
              )}
            </g>
          );
        })}
        {/* the centre cell: where the four home columns meet */}
        {COLORS.map((c) => {
          const pts = {
            0: '7,7 7.5,7.5 7,8',
            1: '7,7 7.5,7.5 8,7',
            2: '8,7 7.5,7.5 8,8',
            3: '7,8 7.5,7.5 8,8',
          }[c];
          return (
            <polygon
              key={`c-${c}`}
              points={pts}
              fill={plays(c) ? HORSE_COLORS[c] : OFF.fill}
              opacity={0.85}
            />
          );
        })}
        {COLORS.map((c) =>
          HOME_CELLS[c].map(([r, col], i) => (
            <g key={`h-${c}-${i}`}>
              <rect
                x={col}
                y={r}
                width={1}
                height={1}
                className="cn-cell"
                fill={plays(c) ? TINT[c] : OFF.tint}
              />
              <text
                x={col + 0.5}
                y={r + 0.66}
                className={`cn-step ${plays(c) ? '' : 'off'}`}
                fill={plays(c) ? HORSE_COLORS[c] : OFF.ink}
              >
                {i + 1}
              </text>
            </g>
          )),
        )}
        {last && (
          <circle
            className="cn-last"
            cx={horseAt(last.horse, last.from)[1]}
            cy={horseAt(last.horse, last.from)[0]}
            r={0.18}
            fill={HORSE_COLORS[colorOf(last.horse)]}
          />
        )}
        {/* where each glowing horse would land with the chosen die */}
        {targets.map(({ horse, to }) => {
          const [y, x] = horseAt(horse, to);
          return (
            <rect
              key={`to-${horse}`}
              className="cn-target"
              x={x - 0.44}
              y={y - 0.44}
              width={0.88}
              height={0.88}
              rx={0.2}
              stroke={HORSE_COLORS[colorOf(horse)]}
              data-testid={`cn-target-${horse}`}
            />
          );
        })}
        {state.horses.map((pos, h) => {
          const c = colorOf(h);
          if (!state.colors.includes(c) && pos < 0) return null;
          const [y, x] = horseAt(h, pos);
          const can = playable.includes(h);
          return (
            <g
              key={h}
              className={`cn-horse ${can ? 'can' : ''} ${last?.horse === h ? 'moved' : ''}`}
              style={{ transform: `translate(${x}px, ${y}px)` }}
              data-testid={`horse-${h}`}
              data-pos={pos}
              role={can ? 'button' : undefined}
              aria-label={can ? t('cnMoveHorse', { color: t(`cnColor${c}`) }) : undefined}
              onPointerDown={(e) => {
                if (!can) return;
                e.preventDefault();
                onHorse(h);
              }}
            >
              {can && <circle r={0.8} className="cn-glow" />}
              {last?.horse === h && !can && <circle r={0.62} className="cn-moved-ring" />}
              {/* as big as a track cell, so horses side by side stay apart and the step numbers
                  show; bigger in the roomy stable. A soft shadow keeps it visible on a cell of
                  its own colour. */}
              <g transform={pos === STABLE ? 'scale(1.5)' : 'scale(1.1)'}>
                <circle r={0.44} cy={0.06} fill="rgba(0, 0, 0, 0.28)" />
                <circle r={0.42} fill={HORSE_COLORS[c]} stroke="#fff" strokeWidth={0.1} />
                {/* drawn horse head (the ♞ character is missing from many fonts) */}
                <path className="cn-horse-face" d={HORSE_PATH} />
              </g>
              {/* fingers: a 2-cell target (≥ 40 px on a 360 px phone), only on horses that can move */}
              {can && <circle r={1} fill="transparent" />}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const PIPS: Record<number, [number, number][]> = {
  1: [[1, 1]],
  2: [
    [0, 0],
    [2, 2],
  ],
  3: [
    [0, 0],
    [1, 1],
    [2, 2],
  ],
  4: [
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ],
  5: [
    [0, 0],
    [0, 2],
    [1, 1],
    [2, 0],
    [2, 2],
  ],
  6: [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 2],
    [1, 2],
    [2, 2],
  ],
};

/** A die face (blank when there is no roll yet). */
export function DieFace({ value, rolling }: { value: number | null; rolling?: boolean }) {
  return (
    <svg
      className={`cn-die ${rolling ? 'rolling' : ''}`}
      viewBox="0 0 3 3"
      data-testid="cn-die"
      data-value={value ?? ''}
      aria-label={value ? String(value) : undefined}
    >
      <rect x={0.05} y={0.05} width={2.9} height={2.9} rx={0.5} className="cn-die-bg" />
      {(value ? PIPS[value] : []).map(([c, r], i) => (
        <circle key={i} cx={0.6 + c * 0.9} cy={0.6 + r * 0.9} r={0.3} className="cn-pip" />
      ))}
    </svg>
  );
}

/**
 * The two dice of a roll, side by side (blank before the first roll). While the player moves,
 * each die they can still use is a button: the chosen one is highlighted, used ones are faded.
 */
export function Dice2({
  dice,
  rolling,
  used = 0,
  usable = [],
  selected = null,
  onPick,
  label,
}: {
  dice: [number, number] | null;
  rolling?: boolean;
  /** bit 0 = first die used, bit 1 = second */
  used?: number;
  /** dice (0, 1) that can move a horse now */
  usable?: number[];
  selected?: number | null;
  onPick?: (die: 0 | 1) => void;
  label?: (n: number) => string;
}) {
  return (
    <div className="cn-dice" data-testid="cn-dice" data-value={dice ? dice.join('') : ''}>
      {([0, 1] as const).map((i) => {
        const value = dice?.[i] ?? null;
        const isUsed = !!(used & (1 << i));
        const can = !rolling && !isUsed && usable.includes(i) && !!onPick;
        const cls = `cn-die-btn ${isUsed ? 'used' : ''} ${can ? 'can' : ''} ${
          can && selected === i ? 'picked' : ''
        }`;
        return can ? (
          <button
            key={i}
            type="button"
            className={cls}
            data-testid={`cn-die-${i}`}
            aria-pressed={selected === i}
            aria-label={value && label ? label(value) : undefined}
            onClick={() => onPick(i)}
          >
            <DieFace value={value} />
          </button>
        ) : (
          <span key={i} className={cls} data-testid={`cn-die-${i}`}>
            <DieFace value={value} rolling={rolling} />
          </span>
        );
      })}
    </div>
  );
}

/**
 * Which die the player moves with: the one they tapped, or else the first die that can move.
 * Returns the dice that can be picked and the horses that can move with the chosen die.
 */
export function useDieChoice(s: CaNguaState, active: boolean) {
  const [pick, setPick] = useState<{ key: string; die: 0 | 1 } | null>(null);
  // a tap only counts for the roll (and the dice left) it was made on
  const key = `${s.rolls}:${s.turn}:${s.used}`;
  const moves = active ? movesNow(s) : [];
  const usable = [...new Set(moves.map((m) => m.die))];
  const selected =
    pick && pick.key === key && usable.includes(pick.die) ? pick.die : (usable[0] ?? null);
  return {
    usable,
    selected,
    playable: moves.filter((m) => m.die === selected).map((m) => m.horse),
    targets: moves.filter((m) => m.die === selected).map((m) => ({ horse: m.horse, to: m.to })),
    pickDie: (die: 0 | 1) => setPick({ key, die }),
  };
}
