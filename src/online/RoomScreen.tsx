import { Suspense, lazy, useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useT } from '../i18n';
import { createLogger } from '../lib/logger';
import { sfx } from '../lib/sound';
import { ExitConfirm, TopBar, useBackHandler } from '../ui/components';
import { shareInvite } from '../lib/native';
import { ensureAuth } from './firebase';
import { PlayerChip } from './PlayerChip';
import { ReactionButton, ReactionsProvider } from './Reactions';
import {
  allReady,
  leaveRoom,
  setReady,
  shareUrl,
  startGame,
  startRematch,
  watchRoom,
} from './room';
import { isMulti, maxPlayers, type GameId, type Room, type RoomPlayer } from './types';
import { withRetry } from '../app/lazyGames';

// each game's online screen (and the words / riddles it needs) is downloaded as soon as a room
// of that game opens, so a network drop when the game starts does not stop it
const ONLINE = {
  cangua: () => import('../games/cangua/CaNguaOnline').then((m) => ({ default: m.CaNguaOnline })),
  caro: () => import('../games/caro/CaroOnline').then((m) => ({ default: m.CaroOnline })),
  coganh: () => import('../games/coganh/CoGanhOnline').then((m) => ({ default: m.CoGanhOnline })),
  caudo: () =>
    import('../games/caudo/CauDoOnline').then(async (m) => {
      await (await import('../games/caudo/logic')).loadBank();
      return { default: m.CauDoOnline };
    }),
  noitu: () =>
    import('../games/noitu/NoiTuOnline').then(async (m) => {
      await (await import('../games/noitu/dict')).loadDict();
      return { default: m.NoiTuOnline };
    }),
  oanquan: () => import('../games/oanquan/OAQOnline').then((m) => ({ default: m.OAQOnline })),
  numbers: () =>
    import('../games/numbers/NumbersOnline').then((m) => ({ default: m.NumbersOnline })),
} satisfies Record<GameId, () => Promise<{ default: ComponentType<OnlineGameProps> }>>;
const onlineScreen = (g: GameId) => withRetry(ONLINE[g]);
const CaNguaOnline = lazy(() => onlineScreen('cangua'));
const CaroOnline = lazy(() => onlineScreen('caro'));
const CoGanhOnline = lazy(() => onlineScreen('coganh'));
const CauDoOnline = lazy(() => onlineScreen('caudo'));
const NoiTuOnline = lazy(() => onlineScreen('noitu'));
const OAQOnline = lazy(() => onlineScreen('oanquan'));
const NumbersOnline = lazy(() => onlineScreen('numbers'));

const log = createLogger('roomscreen');

export interface OnlineGameProps {
  room: Room;
  uid: string;
  oppUid: string;
  me: RoomPlayer;
  opp?: RoomPlayer;
  oppGone: boolean;
  /** leave immediately (from the result dialog) */
  onLeave: () => void;
  /** leave via the exit button: asks for confirmation mid-game */
  onExit: () => void;
  /**
   * a spectator: sees the game from the host's side (uid is the host's) and cannot act;
   * the game screens lock every input and speak about turns neutrally
   */
  spectate?: boolean;
}

export function RoomScreen() {
  const t = useT();
  const navigate = useNavigate();
  const { code = '' } = useParams();
  const [uid, setUid] = useState<string | null>(null);
  const [room, setRoom] = useState<Room | null | undefined>(undefined);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  // 'unknown' until the first connection, so the notice does not flash while connecting
  const [connection, setConnection] = useState<'unknown' | 'online' | 'offline'>('unknown');
  useEffect(() => {
    // The browser knows about a lost network before Firebase's socket times out.
    const off = () => setConnection('offline');
    window.addEventListener('offline', off);
    return () => window.removeEventListener('offline', off);
  }, []);
  const lastOpp = useRef<{ uid: string; player: RoomPlayer } | null>(null);
  const leaving = useRef(false);

  useEffect(() => {
    let unsub: (() => void) | undefined;
    if (!/^\d{4}$/.test(code)) {
      setRoom(null); // not a room code: show "room not found" without touching the database
      return;
    }
    ensureAuth()
      .then((u) => {
        setUid(u);
        unsub = watchRoom(
          code,
          u,
          setRoom,
          () => setError(t('connectError')),
          (c) =>
            setConnection((prev) => (c ? 'online' : prev === 'unknown' ? 'unknown' : 'offline')),
        );
      })
      .catch(() => setError(t('connectError')));
    return () => unsub?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code]);

  // download this game's screen while everyone gathers (once per game; errors are retried later)
  const game = room?.game;
  useEffect(() => {
    if (game && game in ONLINE) void onlineScreen(game).catch(() => {});
  }, [game]);

  const players = useMemo(() => room?.players ?? {}, [room]);
  const spectators = room?.spectators ?? {};
  const isPlayer = !!uid && !!players[uid];
  const isSpectator = !!uid && !isPlayer && !!spectators[uid];
  const isMember = isPlayer || isSpectator;
  // spectators watch from the host's side (or the first player still here)
  const viewUid = isSpectator
    ? players[room!.hostUid]
      ? room!.hostUid
      : (Object.entries(players).sort((a, b) => a[1].joinedAt - b[1].joinedAt)[0]?.[0] ?? '')
    : (uid ?? '');
  const wasIn = useRef(false);
  if (isMember) wasIn.current = true;
  const oppEntry = Object.entries(players).find(([u]) => u !== viewUid);
  if (oppEntry) lastOpp.current = { uid: oppEntry[0], player: oppEntry[1] };
  const isHost = !!room && room.hostUid === uid;

  // Not a member yet (e.g. opened /room/1234 directly): go through the join flow.
  useEffect(() => {
    if (room && uid && !isMember && !leaving.current) navigate(`/join/${code}`, { replace: true });
  }, [room, uid, isMember, code, navigate]);

  // Host starts the game once both players are in and both tapped Ready (Cờ cá ngựa: when
  // the host taps Start), and starts rematches.
  const multi = isMulti(room?.game);
  useEffect(() => {
    if (!room || !isHost) return;
    const count = Object.keys(players).length;
    if (room.status === 'waiting' && count === 2 && !multi && allReady(room)) {
      startGame(room).catch((e) => log.error('start failed', e));
    } else if (room.status === 'playing' && count >= 2) {
      const r = room.rematch ?? {};
      if (Object.keys(players).every((u) => r[u]))
        startRematch(room).catch((e) => log.error('rematch failed', e));
    }
  }, [room, isHost, players, multi]);

  // Sound cue when the friend arrives, and when someone else says they are ready.
  const oppCount = Object.keys(players).length - 1;
  useEffect(() => {
    if (oppCount) sfx.good();
  }, [oppCount]);
  const othersReady = Object.keys(room?.ready ?? {}).filter((u) => u !== uid).length;
  useEffect(() => {
    if (othersReady) sfx.good();
  }, [othersReady]);

  // leaving a room goes back to the game's own screen (where the room was made), not to the home page
  const gameRoute = useRef('/');
  if (room?.game) gameRoute.current = `/${room.game}`;
  const toGame = () => navigate(gameRoute.current, { replace: true });
  const leave = async () => {
    leaving.current = true;
    if (uid) await leaveRoom(code, uid);
    toGame();
  };

  const share = async () => {
    const url = shareUrl(code);
    const game =
      room?.game === 'numbers'
        ? t('gameNumbers')
        : room?.game === 'coganh'
          ? t('gameCoGanh')
          : room?.game === 'oanquan'
            ? t('gameOAQ')
            : room?.game === 'noitu'
              ? t('gameNoiTu')
              : room?.game === 'cangua'
                ? t('gameCaNgua')
                : room?.game === 'caudo'
                  ? t('gameCauDo')
                  : t('gameCaro');
    const text = t('shareText', { game, code });
    if (await shareInvite({ title: t('appName'), text, url })) return;
    try {
      await navigator.clipboard.writeText(`${text}\n${url}`);
      setCopied(true);
    } catch (e) {
      log.warn('clipboard failed', String(e));
    }
  };

  const title =
    room?.game === 'numbers'
      ? t('gameNumbers')
      : room?.game === 'caro'
        ? t('gameCaro')
        : room?.game === 'coganh'
          ? t('gameCoGanh')
          : room?.game === 'oanquan'
            ? t('gameOAQ')
            : room?.game === 'noitu'
              ? t('gameNoiTu')
              : room?.game === 'cangua'
                ? t('gameCaNgua')
                : room?.game === 'caudo'
                  ? t('gameCauDo')
                  : t('online');

  // Android back button: same as the exit button (asks mid-game). Set below once known.
  const backRef = useRef<() => void>(() => void leave());
  useBackHandler(() => (confirmExit ? setConfirmExit(false) : backRef.current()));

  if (room === null && wasIn.current && !leaving.current) {
    // every player left: the room is gone (spectators and players who lost the connection)
    return (
      <main className="screen">
        <TopBar title={title} onBack={toGame} />
        <div className="center grow">
          <div className="banner" data-testid="room-ended">
            🏁 {t('roomEnded')}
          </div>
          <button className="btn" onClick={() => navigate('/')}>
            🏠 {t('home')}
          </button>
        </div>
      </main>
    );
  }

  if (error || room === null) {
    return (
      <main className="screen">
        <TopBar title={title} onBack={toGame} />
        <div className="center grow">
          <div className="error">{error || t('roomNotFound', { code })}</div>
          <button className="btn" onClick={() => navigate('/')}>
            🏠 {t('home')}
          </button>
        </div>
      </main>
    );
  }

  if (room === undefined || !uid || !isMember) {
    return (
      <main className="screen center">
        <div className="muted">{t('connecting')}</div>
      </main>
    );
  }

  const me = players[viewUid];
  const watchers = Object.keys(spectators).length;
  const watchLine = isSpectator ? (
    <div className="banner spectate-banner" data-testid="spectating">
      👀 {t('spectating')}
    </div>
  ) : watchers > 0 ? (
    <div className="watchers" data-testid="watchers">
      👀 {t('watchers', { n: watchers })}
    </div>
  ) : null;

  if (room.status === 'waiting' || !room.state) {
    return (
      <main className="screen">
        <TopBar title={title} onBack={leave} />
        <div className="center grow">
          {/* the code to type, and beside it a QR code that family members in the same room
              scan with the phone camera to join */}
          <div className="room-card">
            <div className="room-invite">
              <div className="room-invite-code">
                <div className="muted">{t('roomCode')}</div>
                <div className="room-code" data-testid="room-code">
                  {code}
                </div>
              </div>
              <figure className="room-qr" data-testid="room-qr">
                <QRCodeSVG
                  value={shareUrl(code)}
                  size={112}
                  marginSize={2}
                  level="M"
                  title={t('scanToJoin')}
                />
              </figure>
            </div>
            <div className="muted room-qr-hint">📷 {t('scanToJoin')}</div>
          </div>
          <button className="btn" onClick={share} data-testid="share">
            📤 {copied ? t('copied') : t('share')}
          </button>
          {copied && (
            <div className="banner" role="status" data-testid="paste-hint">
              💬 {t('pasteHint')}
            </div>
          )}
          {watchLine}
          {multi ? (
            <MultiLobby room={room} uid={uid} isHost={isHost} watching={isSpectator} />
          ) : (
            <>
              <div className="status-line" data-testid="lobby-status">
                ⏳{' '}
                {!oppEntry
                  ? t('waitingOpponent')
                  : isSpectator
                    ? t('waitReady')
                    : !room.ready?.[uid]
                      ? t('pressReady', { name: oppEntry[1].name })
                      : t('waitOppReady', { name: oppEntry[1].name })}
              </div>
              <div className="players" style={{ width: '100%' }}>
                <PlayerChip player={me} ready={!!room.ready?.[viewUid]} testId="lobby-me" />
                <PlayerChip
                  player={oppEntry?.[1]}
                  ready={!!oppEntry && !!room.ready?.[oppEntry[0]]}
                  testId="lobby-opp"
                />
              </div>
              {!isSpectator && <ReadyButton room={room} uid={uid} />}
            </>
          )}
        </div>
      </main>
    );
  }

  const opp = oppEntry?.[1] ?? lastOpp.current?.player;
  const oppUid = oppEntry?.[0] ?? lastOpp.current?.uid ?? '';
  const st = room.state as { done?: boolean; winner?: string };
  const finished = !!(st.done || st.winner);
  const requestExit = () => (finished || !oppEntry || isSpectator ? leave() : setConfirmExit(true));
  backRef.current = requestExit;
  const props: OnlineGameProps = {
    room,
    uid: viewUid,
    spectate: isSpectator,
    oppUid,
    me,
    opp,
    oppGone: !oppEntry,
    onLeave: leave,
    onExit: requestExit,
  };
  return (
    <ReactionsProvider room={room}>
      <main
        className={`screen game ${room.game === 'numbers' ? 'tight' : ''} ${
          room.game === 'cangua' ? 'cn-screen' : ''
        }`}
      >
        {/* Numbers puts its back button in its compact HUD to leave more room for the board. */}
        {room.game !== 'numbers' && (
          <TopBar
            title={title}
            onBack={requestExit}
            right={
              <>
                {isPlayer && !finished && uid && <ReactionButton code={room.code} uid={uid} />}
                <button className="btn secondary exit-btn" onClick={requestExit} data-testid="exit">
                  🚪<span className="exit-label"> {t('exitGame')}</span>
                </button>
              </>
            }
          />
        )}
        {watchLine}
        {connection === 'offline' && (
          <div className="banner" data-testid="offline">
            📶 {t('offlineSelf')}
          </div>
        )}
        {!multi && !oppEntry && opp && (
          <div className="banner">👋 {t('opponentLeft', { name: opp.name })}</div>
        )}
        {!multi && oppEntry && !oppEntry[1].online && (
          <div className="banner">📶 {t('waitingReconnect', { name: oppEntry[1].name })}</div>
        )}
        <Suspense fallback={null}>
          {room.game === 'numbers' ? (
            <NumbersOnline {...props} />
          ) : room.game === 'coganh' ? (
            <CoGanhOnline {...props} />
          ) : room.game === 'oanquan' ? (
            <OAQOnline {...props} />
          ) : room.game === 'noitu' ? (
            <NoiTuOnline {...props} />
          ) : room.game === 'cangua' ? (
            <CaNguaOnline {...props} />
          ) : room.game === 'caudo' ? (
            <CauDoOnline {...props} />
          ) : (
            <CaroOnline {...props} />
          )}
        </Suspense>
        {confirmExit && (
          <ExitConfirm
            hint={t('exitOnlineHint')}
            onConfirm={leave}
            onCancel={() => setConfirmExit(false)}
          />
        )}
      </main>
    </ReactionsProvider>
  );
}

/** Ready / not ready toggle for a player in the waiting room. */
function ReadyButton({ room, uid }: { room: Room; uid: string }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const ready = !!room.ready?.[uid];
  const toggle = () => {
    sfx.tap();
    setBusy(true);
    setReady(room.code, uid, !ready)
      .catch((e) => log.error('ready failed', e))
      .finally(() => setBusy(false));
  };
  return (
    <button
      className={`btn ${ready ? 'secondary' : ''}`}
      disabled={busy}
      onClick={toggle}
      data-testid="ready"
      aria-pressed={ready}
    >
      {ready ? `↩️ ${t('notReady')}` : `✅ ${t('ready')}`}
    </button>
  );
}

/**
 * Waiting room for games of 2–4 players: who is in, a Ready button for the others and a Start
 * button for the host, which works once everyone else is ready.
 */
function MultiLobby({
  room,
  uid,
  isHost,
  watching,
}: {
  room: Room;
  uid: string;
  isHost: boolean;
  watching: boolean;
}) {
  const t = useT();
  const [starting, setStarting] = useState(false);
  const list = Object.entries(room.players ?? {}).sort((a, b) => a[1].joinedAt - b[1].joinedAt);
  const max = maxPlayers(room.game);
  const everyone = allReady(room, room.hostUid);
  const start = () => {
    setStarting(true);
    startGame(room).catch((e) => {
      log.error('start failed', e);
      setStarting(false);
    });
  };
  return (
    <>
      <div className="status-line" data-testid="lobby-status">
        ⏳{' '}
        {list.length < 2
          ? t('waitingOpponent')
          : !everyone
            ? isHost || watching || room.ready?.[uid]
              ? t('waitReady')
              : t('pressReadyMulti')
            : isHost
              ? t('cnCanStart')
              : t('cnWaitHost')}
      </div>
      <div className="lobby-grid" data-testid="lobby-players">
        {Array.from({ length: max }, (_, i) => (
          <PlayerChip
            key={list[i]?.[0] ?? `empty-${i}`}
            player={list[i]?.[1]}
            active={list[i]?.[0] === uid}
            ready={!!list[i] && (list[i][0] === room.hostUid || !!room.ready?.[list[i][0]])}
          />
        ))}
      </div>
      {isHost && (
        <button
          className="btn"
          disabled={!everyone || starting}
          onClick={start}
          data-testid="start-game"
        >
          ▶️ {t('cnStart', { n: list.length })}
        </button>
      )}
      {!isHost && !watching && <ReadyButton room={room} uid={uid} />}
    </>
  );
}
