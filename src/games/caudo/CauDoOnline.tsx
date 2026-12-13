/** Đố dân gian online: 2–4 players race to answer the same riddle. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { createLogger } from '../../lib/logger';
import { sfx } from '../../lib/sound';
import { serverNow } from '../../online/firebase';
import { OnlineResult } from '../../online/OnlineResult';
import { PlayerChip } from '../../online/PlayerChip';
import { transactState } from '../../online/room';
import type { OnlineGameProps } from '../../online/RoomScreen';
import { AnswerForm, Dots, Reveal, RiddleCard, Tips, useBank } from './CauDoPlay';
import type { RiddleBank } from './logic';
import {
  LATE_MS,
  applyNext,
  applyRight,
  applyTimeUp,
  clean,
  type CauDoOnlineState,
} from './online';

const log = createLogger('caudo-online');

export function CauDoOnline(props: OnlineGameProps) {
  const t = useT();
  const bank = useBank();
  if (bank === null || bank === 'error')
    return (
      <div className="center grow muted" data-testid="cd-loading">
        {bank === 'error' ? t('cdLoadFailed') : t('cdLoading')}
      </div>
    );
  return <Game {...props} bank={bank} />;
}

/** Seconds left before `deadline` (server clock), updated a few times a second. */
function useSecondsLeft(deadline: number | null) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (deadline === null) return;
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline - serverNow()) / 1000));
      setLeft((prev) => {
        if (s !== prev && s > 0 && s <= 3) sfx.tick();
        return s;
      });
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [deadline]);
  return left;
}

/** Run `fn` at server time `at` (once per key). */
function useAt(at: number | null, fn: () => void) {
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => {
    if (at === null) return;
    const id = setTimeout(() => f.current(), Math.max(0, at - serverNow() + 200));
    return () => clearTimeout(id);
  }, [at]);
}

function Game(props: OnlineGameProps & { bank: RiddleBank }) {
  const { room, uid, bank } = props;
  const t = useT();
  const o = useMemo(() => clean(room.state as CauDoOnlineState), [room.state]);
  const players = room.players ?? {};
  const watching = !!props.spectate;
  const riddle = bank.byId.get(o.ids[o.q]);
  const over = o.until !== undefined;
  const [pending, setPending] = useState(false);

  const tx = async (fn: (cur: CauDoOnlineState) => CauDoOnlineState | null, what: string) => {
    try {
      const ok = await transactState<CauDoOnlineState>(room.code, fn);
      if (!ok) log.info(`${what}: already changed`);
    } catch (e) {
      log.error(`${what} failed`, e);
    }
  };

  const left = useSecondsLeft(over || o.done ? null : o.deadline);
  // the clock ran out: show the answer (whoever's app notices first)
  useAt(over || o.done || watching ? null : o.deadline + LATE_MS, () => {
    void tx((cur) => applyTimeUp(cur, o.q, serverNow()), 'time up');
  });
  // the answer was shown long enough: next riddle (or the end)
  useAt(!over || o.done || watching ? null : o.until!, () => {
    void tx((cur) => applyNext(cur, o.q, serverNow()), 'next');
  });

  // a sound when a riddle is answered
  const lastBy = useRef(o.by);
  useEffect(() => {
    if (o.by !== lastBy.current && o.by !== undefined) {
      if (o.by === uid && !watching) sfx.good();
      else if (o.by) sfx.opponent();
    }
    lastBy.current = o.by;
  }, [o.by, uid, watching]);

  const right = async () => {
    setPending(true);
    await tx((cur) => applyRight(cur, uid, o.q, serverNow()), 'answer');
    setPending(false);
  };

  // players in the order they joined; the ones who left keep their score on the board
  const order = o.uids;
  const nameOf = (u: string) => players[u]?.name ?? '…';
  const winnerPlayer = o.winner && o.winner !== 'draw' ? players[o.winner] : undefined;
  const ranking = [...order].sort((a, b) => o.scores[b] - o.scores[a]);

  return (
    <div className="cd-screen grow" data-testid="cd-online" data-game="caudo">
      {riddle && <RiddleCard riddle={riddle} bank={bank} index={o.q} total={o.ids.length} />}
      <div className="cd-side">
        <div className="lobby-grid cd-players">
          {order.map((u) => (
            <PlayerChip
              key={u}
              player={players[u] ?? { name: t('cdLeft'), avatar: '👋', joinedAt: 0, online: false }}
              score={o.scores[u]}
              active={o.by === u}
              testId={u === uid ? 'me' : undefined}
            />
          ))}
        </div>
        {!o.done && (
          <div
            className={`nt-timer cd-timer ${left <= 5 && !over ? 'low' : ''}`}
            data-testid="cd-timer"
          >
            <div
              className="nt-timer-fill"
              style={{ width: `${over ? 0 : Math.min(100, (left / o.secs) * 100)}%` }}
            />
            <span>⏱️ {over ? 0 : left}</span>
          </div>
        )}
        {!o.done && (
          <Dots
            total={o.ids.length}
            index={o.q}
            marks={o.ids.map((_, i) => (i < o.q || (i === o.q && over) ? 'done' : undefined))}
          />
        )}
        {riddle && over && !o.done && (
          <Reveal
            riddle={riddle}
            good={o.by === uid && !watching}
            title={
              o.by === ''
                ? t('cdTimeUp')
                : o.by === uid && !watching
                  ? t('cdRight')
                  : t('cdGotIt', { name: nameOf(o.by!) })
            }
          >
            <div className="muted">
              {o.q + 1 >= o.ids.length ? t('cdLastOne') : t('cdNextSoon')}
            </div>
          </Reveal>
        )}
        {riddle && !over && !o.done && !watching && (
          <AnswerForm riddle={riddle} enabled={!pending} onRight={() => void right()} />
        )}
        {!o.done && <Tips />}
      </div>
      {o.done && o.winner && (
        <OnlineResult
          {...props}
          opp={winnerPlayer}
          oppGone={Object.keys(players).length < 2}
          winner={o.winner}
        >
          <ol className="cd-ranking" data-testid="cd-ranking">
            {ranking.map((u) => (
              <li key={u}>
                {players[u]?.avatar ?? '👋'} {nameOf(u)}: <b>{o.scores[u]}</b>
              </li>
            ))}
          </ol>
        </OnlineResult>
      )}
    </div>
  );
}
