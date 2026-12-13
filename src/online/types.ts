import type { CauDoOnlineState } from '../games/caudo/online';
import type { CaroOnlineState } from '../games/caro/online';
import type { CaNguaOnlineState } from '../games/cangua/online';
import type { CoGanhOnlineState } from '../games/coganh/online';
import type { NumbersState } from '../games/numbers/logic';
import type { NoiTuOnlineState } from '../games/noitu/online';
import type { OAQOnlineState } from '../games/oanquan/online';

export type GameId = 'numbers' | 'caro' | 'coganh' | 'oanquan' | 'noitu' | 'cangua' | 'caudo';

export interface RoomPlayer {
  name: string;
  avatar: string;
  joinedAt: number;
  online: boolean;
}

export interface RoomOptions {
  level?: string;
  size?: number;
  /** Đố dân gian: riddles per game and seconds per riddle */
  count?: number;
  secs?: number;
}

export interface Room {
  code: string;
  game: GameId;
  options: RoomOptions;
  hostUid: string;
  /** the one guest allowed to join; claimed atomically with their player entry */
  guestUid?: string;
  /** Cờ cá ngựa only: the third and fourth players, claimed the same way while waiting */
  seat3?: string;
  seat4?: string;
  createdAt: number;
  status: 'waiting' | 'playing';
  round: number;
  players?: Record<string, RoomPlayer>;
  /** people watching: they see the game but take no part (no seat left, or it had started) */
  spectators?: Record<string, RoomPlayer>;
  /** each player's latest reaction (an emoji they sent during the game) */
  reactions?: Record<string, { e: string; at: number }>;
  /** players who tapped Ready in the waiting room (the game starts when everyone has) */
  ready?: Record<string, boolean>;
  rematch?: Record<string, boolean>;
  /** results[round] = winner uid or 'draw' */
  results?: Record<string, string>;
  state?:
    | NumbersState
    | CaroOnlineState
    | CoGanhOnlineState
    | OAQOnlineState
    | NoiTuOnlineState
    | CaNguaOnlineState
    | CauDoOnlineState;
}

/** Everyone in the room (at least two) tapped Ready; `except` need not (the host who starts). */
export function allReady(room: Pick<Room, 'players' | 'ready'>, except?: string) {
  const uids = Object.keys(room.players ?? {});
  return uids.length >= 2 && uids.every((u) => u === except || room.ready?.[u] === true);
}

export const MAX_PLAYERS = 2;
/** players a room of this game can hold */
export const maxPlayers = (game: GameId) =>
  game === 'cangua' || game === 'caudo' ? 4 : MAX_PLAYERS;
/** games for 2–4 players: the host starts when everyone else is ready */
export const isMulti = (game: GameId | undefined) => !!game && maxPlayers(game) > 2;
export const ROOM_TTL_MS = 24 * 60 * 60 * 1000;
