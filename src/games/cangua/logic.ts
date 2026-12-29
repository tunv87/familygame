/**
 * Cờ cá ngựa rules engine (pure, no React).
 *
 * Board: a cross-shaped track of 56 cells around the centre, walked clockwise (it turns through
 * the four corner cells of the centre square, no diagonal steps). Each of the four
 * colours (0 red, 1 blue, 2 green, 3 yellow) has a stable (chuồng) in a corner, a start cell on
 * the track (the first cell next to its stable) and a home column of 6 steps (bậc 1–6) leading
 * to the centre.
 *
 * A horse's position is stored relative to its own colour:
 *   -1        in the stable
 *   0 … 55    on the track, 0 = its start cell, 55 = its gate (the cell in front of its home)
 *   56 … 61   home steps 1 … 6
 * Its track cell is (14 × colour + position) mod 56.
 *
 * Rules (as chosen for this app, common Vietnamese family rules, two dice):
 *  - Roll both dice. Each die is a move of its own: the player picks a die and a horse, then
 *    uses the other die, for the same horse or another one (in either order).
 *  - A die showing 1 or 6 may bring a horse out of the stable onto its start cell.
 *  - On the track a horse moves exactly the number on the die. It may not jump over any horse,
 *    may not land on a horse of its own colour, and may not go past its gate.
 *  - Landing exactly on another colour's horse kicks it back to its stable (đá).
 *  - Home steps: from the gate, a die showing n climbs straight to step n (steps 1 … n must be
 *    free). On step k, only a die showing k + 1 climbs one more step.
 *  - A die that can move must be used; a die that cannot is skipped. The turn ends when both
 *    dice are used or skipped.
 *  - 1-1, 1-6, 6-1 and 6-6 give another roll (also when nothing could move).
 *  - The first colour with its four horses on steps 3, 4, 5 and 6 wins.
 */

export type Color = 0 | 1 | 2 | 3;
export const COLORS: Color[] = [0, 1, 2, 3];
export const TRACK = 56;
export const ARM = 14; // track cells between two start cells
export const GATE = 55;
export const HOME = 56; // position of home step 1
export const STEPS = 6;
export const HORSES = 4;
export const STABLE = -1;
/** guard against endless games (every roll counts) */
export const MAX_ROLLS = 3000;

/** The two dice of one roll, each 1 … 6. */
export type Dice = [number, number];

export interface Move {
  horse: number; // 0 … 15 (colour × 4 + i)
  /** which die (0 or 1) the move uses */
  die: 0 | 1;
  to: number;
  /** index of the horse that is kicked back to its stable */
  kick?: number;
}

export interface CaNguaState {
  /** colours that play, in turn order */
  colors: Color[];
  /** 16 positions, see above (horses of colours not playing stay in their stable) */
  horses: number[];
  turn: Color;
  /** the dice of the current roll, or null when the player must roll */
  roll: Dice | null;
  /** dice of `roll` already used: bit 0 = first die, bit 1 = second */
  used: number;
  rolls: number;
  winner: Color | null;
  /** last roll and move, for the screen */
  lastRoll?: { color: Color; dice: Dice; passed?: boolean };
  last?: { horse: number; from: number; to: number; kick?: number };
}

export const colorOf = (horse: number) => Math.floor(horse / HORSES) as Color;
export const horsesOf = (c: Color) => [0, 1, 2, 3].map((i) => c * HORSES + i);
export const startCell = (c: Color) => c * ARM;
/** absolute track cell of a horse, or null when it is in its stable or home column */
export function cellOf(horse: number, pos: number): number | null {
  if (pos < 0 || pos > GATE) return null;
  return (startCell(colorOf(horse)) + pos) % TRACK;
}

export function initialState(colors: Color[]): CaNguaState {
  const list = COLORS.filter((c) => colors.includes(c));
  if (list.length < 2) throw new Error('needs two colours');
  return {
    colors: list,
    horses: Array(16).fill(STABLE),
    turn: list[0],
    roll: null,
    used: 0,
    rolls: 0,
    winner: null,
  };
}

/** horse standing on a track cell, if any */
function onCell(s: CaNguaState, cell: number): number | null {
  for (let h = 0; h < 16; h++) if (cellOf(h, s.horses[h]) === cell) return h;
  return null;
}

export const validDice = (d: unknown): d is Dice =>
  Array.isArray(d) && d.length === 2 && d.every((x) => Number.isInteger(x) && x >= 1 && x <= 6);
/** 1-1, 1-6, 6-1, 6-6 roll again */
export const rollsAgain = ([a, b]: Dice) => (a === 1 || a === 6) && (b === 1 || b === 6);
export const canLeaveStable = ([a, b]: Dice) => a === 1 || a === 6 || b === 1 || b === 6;

/** Every move of the player to move with one die showing `d` (at most one per horse). */
function movesWithDie(s: CaNguaState, d: number, die: 0 | 1): Move[] {
  const c = s.turn;
  const out: Move[] = [];
  let leftStable = false;
  for (const h of horsesOf(c)) {
    const p = s.horses[h];
    if (p === STABLE) {
      if ((d !== 1 && d !== 6) || leftStable) continue;
      leftStable = true; // one choice is enough: the horses in the stable are all the same
      const other = onCell(s, startCell(c));
      if (other !== null && colorOf(other) === c) continue;
      out.push(other === null ? { horse: h, die, to: 0 } : { horse: h, die, to: 0, kick: other });
    } else if (p < GATE) {
      const to = p + d;
      if (to > GATE) continue; // cannot go past the gate
      let blocked = false;
      for (let q = p + 1; q < to && !blocked; q++)
        blocked = onCell(s, (startCell(c) + q) % TRACK) !== null;
      if (blocked) continue;
      const other = onCell(s, (startCell(c) + to) % TRACK);
      if (other !== null && colorOf(other) === c) continue;
      out.push(other === null ? { horse: h, die, to } : { horse: h, die, to, kick: other });
    } else if (p === GATE) {
      const to = GATE + d; // step d
      if (!horsesOf(c).some((o) => s.horses[o] > GATE && s.horses[o] <= to))
        out.push({ horse: h, die, to });
    } else {
      const step = p - GATE;
      if (step >= STEPS || d !== step + 1) continue;
      if (!horsesOf(c).some((o) => s.horses[o] === p + 1)) out.push({ horse: h, die, to: p + 1 });
    }
  }
  return out;
}

/**
 * Every legal move for the player to move with `dice`, for each die not yet `used` (when both
 * dice show the same number only the first one is listed).
 */
export function legalMoves(s: CaNguaState, dice: Dice, used = 0): Move[] {
  if (s.winner !== null) return [];
  const out: Move[] = [];
  for (const die of [0, 1] as const) {
    if (used & (1 << die)) continue;
    if (die === 1 && !(used & 1) && dice[0] === dice[1]) continue;
    out.push(...movesWithDie(s, dice[die], die));
  }
  return out;
}

/** Legal moves of the current roll (none while the player must roll). */
export const movesNow = (s: CaNguaState) => (s.roll ? legalMoves(s, s.roll, s.used) : []);

export function nextColor(s: CaNguaState, c: Color = s.turn): Color {
  const i = s.colors.indexOf(c);
  return s.colors[(i + 1) % s.colors.length];
}

export function hasWon(s: CaNguaState, c: Color) {
  const top = horsesOf(c)
    .map((h) => s.horses[h])
    .sort((a, b) => a - b);
  return top.join() === [HOME + 2, HOME + 3, HOME + 4, HOME + 5].join();
}

/** Horses of colour `c` that are home: on steps 3 … 6, the cells that win the game. */
export function homeCount(s: CaNguaState, c: Color) {
  return horsesOf(c).filter((h) => s.horses[h] >= HOME + 2).length;
}

/** The player to move rolls `dice`. With no legal move the turn passes at once. */
export function applyRoll(s: CaNguaState, dice: Dice): CaNguaState | null {
  if (s.winner !== null || s.roll !== null || !validDice(dice)) return null;
  const d: Dice = [dice[0], dice[1]];
  const rolls = s.rolls + 1;
  const moves = legalMoves(s, d);
  if (moves.length > 0)
    return {
      ...s,
      roll: d,
      used: 0,
      rolls,
      lastRoll: { color: s.turn, dice: d },
      last: undefined,
    };
  const out: CaNguaState = {
    ...s,
    roll: null,
    used: 0,
    rolls,
    turn: rollsAgain(d) ? s.turn : nextColor(s),
    lastRoll: { color: s.turn, dice: d, passed: true },
    last: undefined,
  };
  return rolls >= MAX_ROLLS ? { ...out, winner: leader(out) } : out;
}

/**
 * Moves `horse` with die `die` of the roll (0 or 1; when left out, the first die that can move
 * it). The turn goes on while the other die can still move.
 */
export function applyMove(s: CaNguaState, horse: number, die?: 0 | 1): CaNguaState | null {
  if (s.roll === null || s.winner !== null) return null;
  const all = legalMoves(s, s.roll, s.used);
  let m = all.find((x) => x.horse === horse && (die === undefined || x.die === die));
  // the same number on both dice: the moves are listed once, for the first die
  if (!m && die === 1 && s.roll[0] === s.roll[1] && !(s.used & 1))
    m = all.find((x) => x.horse === horse);
  if (!m) return null;
  const horses = s.horses.slice();
  const from = horses[horse];
  horses[horse] = m.to;
  if (m.kick !== undefined) horses[m.kick] = STABLE;
  const used = s.used | (1 << m.die);
  const moved: CaNguaState = {
    ...s,
    horses,
    used,
    last:
      m.kick !== undefined ? { horse, from, to: m.to, kick: m.kick } : { horse, from, to: m.to },
  };
  if (hasWon(moved, s.turn)) return { ...moved, roll: null, used: 0, winner: s.turn };
  // the other die can still move: same player goes on
  if (used !== 3 && legalMoves(moved, s.roll, used).length > 0) return moved;
  const next: CaNguaState = {
    ...moved,
    roll: null,
    used: 0,
    turn: rollsAgain(s.roll) ? s.turn : nextColor(s),
  };
  if (next.rolls >= MAX_ROLLS) return { ...next, winner: leader(next) };
  return next;
}

/** Progress of a colour (for the safety cap): sum of its horses' positions. */
export function progress(s: CaNguaState, c: Color) {
  return horsesOf(c).reduce((sum, h) => sum + s.horses[h] + 1, 0);
}

function leader(s: CaNguaState): Color {
  return s.colors.reduce((best, c) => (progress(s, c) > progress(s, best) ? c : best));
}

/** A player left: their horses go back to the stable and the others play on. */
export function removeColor(s: CaNguaState, c: Color): CaNguaState {
  if (!s.colors.includes(c) || s.winner !== null) return s;
  const colors = s.colors.filter((x) => x !== c);
  const horses = s.horses.slice();
  for (const h of horsesOf(c)) horses[h] = STABLE;
  const turn = s.turn === c ? nextColor(s) : s.turn;
  const out: CaNguaState = {
    ...s,
    colors,
    horses,
    turn,
    roll: s.turn === c ? null : s.roll,
    used: s.turn === c ? 0 : s.used,
  };
  return colors.length === 1 ? { ...out, winner: colors[0], roll: null } : out;
}
