import { useEffect, useMemo, useRef, useState } from 'react';
import { useT, type MessageKey } from '../../i18n';
import { createLogger } from '../../lib/logger';
import { sfx } from '../../lib/sound';
import { OnlineResult } from '../../online/OnlineResult';
import { ReactionBubble } from '../../online/Reactions';
import { transactState, winsOf } from '../../online/room';
import type { OnlineGameProps } from '../../online/RoomScreen';
import { CaNguaBoard, Dice2, useDieChoice } from './CaNguaBoard';
import {
  CnLog,
  CnPlayerCard,
  CnTurnPanel,
  homeCount,
  pushEvent,
  type CnEvent,
} from './CaNguaPanel';
import { colorOf, rollsAgain, type Color } from './logic';
import {
  applyCaNguaOnline,
  colorOfUid,
  seatsOf,
  toLocal,
  turnUidOf,
  unpackDice,
  type CaNguaAction,
  type CaNguaOnlineState,
} from './online';

const log = createLogger('cangua-online');
const ROLL_MS = 450;

/** Cờ cá ngựa between 2–4 players online. */
export function CaNguaOnline(props: OnlineGameProps) {
  const { room, uid } = props;
  const t = useT();
  const o = room.state as CaNguaOnlineState;
  const s = useMemo(() => toLocal(o), [o]);
  const players = room.players ?? {};
  const seats = seatsOf(o);
  const nameOf = (c: Color) => players[seats[c]]?.name ?? t(`cnColor${c}` as MessageKey);
  const mine = colorOfUid(o, uid);
  const watching = !!props.spectate;
  const myTurn = !o.winner && turnUidOf(o) === uid && !watching;
  const [pending, setPending] = useState(false);

  // a short roll animation each time someone rolls
  const [rolling, setRolling] = useState(false);
  const [events, setEvents] = useState<CnEvent[]>([]);
  const addEvent = (c: Color, text: string) => setEvents((list) => pushEvent(list, c, text));
  const seen = useRef({ rolls: o.rolls, last: JSON.stringify(o.last ?? null) });
  useEffect(() => {
    const before = seen.current;
    const lastKey = JSON.stringify(o.last ?? null);
    seen.current = { rolls: o.rolls, last: lastKey };
    if (o.rolls === before.rolls + 1 && o.lastRoll) {
      setRolling(true);
      sfx.dice();
      const lr = o.lastRoll;
      const dice = unpackDice(lr.d);
      const id = window.setTimeout(() => {
        setRolling(false);
        if (!dice) return;
        const vars = { name: nameOf(lr.c), a: dice[0], b: dice[1] };
        addEvent(lr.c, lr.p ? t('cnNoMove', vars) : t('cnRolled', vars));
        if (rollsAgain(dice)) sfx.lucky();
      }, ROLL_MS);
      return () => window.clearTimeout(id);
    }
    if (lastKey !== before.last && o.last) {
      sfx.hooves(Math.max(1, o.last.t - Math.max(0, o.last.f)));
      const lastDice = unpackDice(o.lastRoll?.d);
      const who = colorOf(o.last.h);
      if (o.last.k !== undefined) {
        sfx.ganh(true);
        addEvent(who, t('cnKick', { name: nameOf(who), other: nameOf(colorOf(o.last.k)) }));
      } else if (lastDice && rollsAgain(lastDice) && !o.roll && !o.winner)
        addEvent(who, t('cnAgain', { name: nameOf(who), a: lastDice[0], b: lastDice[1] }));
      else
        addEvent(
          who,
          o.last.f < 0
            ? t('cnOut', { name: nameOf(who) })
            : t('cnMoved', { name: nameOf(who), n: o.last.t - o.last.f }),
        );
      // someone else just finished their turn and it is now mine
      if (turnUidOf(o) === uid && seats[colorOf(o.last.h)] !== uid && !o.winner) sfx.opponent();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [o.rolls, o.last]);

  const act = async (a: CaNguaAction) => {
    setPending(true);
    try {
      const ok = await transactState<CaNguaOnlineState>(room.code, (cur) =>
        applyCaNguaOnline(cur, uid, a),
      );
      if (!ok) log.warn('action rejected', a);
    } catch (e) {
      log.error('action failed', e);
    } finally {
      setPending(false);
    }
  };

  // A player who left is dropped by the first player still here, so the game goes on.
  const gone = s.colors.filter((c) => !players[seats[c]]);
  const firstHere = s.colors.find((c) => players[seats[c]]);
  const goneKey = gone.join();
  useEffect(() => {
    if (!watching && !o.winner && gone.length && firstHere === mine)
      void act({ t: 'drop', uid: seats[gone[0]] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [goneKey, firstHere, mine, o.winner]);

  const choice = useDieChoice(s, myTurn && !pending && !rolling);
  const shownDice = s.roll ?? unpackDice(o.lastRoll?.d);
  const left = s.roll && s.used ? s.roll[s.used & 1 ? 1 : 0] : null;

  const status = o.winner
    ? ''
    : rolling
      ? t('cnRolling')
      : watching
        ? t('cnTurnWait', { name: nameOf(s.turn) })
        : myTurn
          ? s.roll === null
            ? t('cnYourRoll')
            : left !== null
              ? t('cnPickRest', { n: left })
              : t('cnPickHorse', { a: s.roll[0], b: s.roll[1] })
          : t('cnTurnWait', { name: nameOf(s.turn) });

  const winnerPlayer = o.winner ? players[o.winner] : undefined;
  return (
    <>
      <div className={`players cn-players ${s.colors.length > 2 ? 'many' : ''}`}>
        {([0, 1, 2, 3] as Color[])
          .filter((c) => seats[c])
          .map((c) => {
            const p = players[seats[c]];
            return (
              <CnPlayerCard
                key={c}
                color={c}
                name={p?.name ?? '…'}
                avatar={p?.avatar ?? '❔'}
                me={seats[c] === uid && !watching}
                active={!o.winner && s.turn === c && s.colors.includes(c)}
                home={homeCount(s, c)}
                wins={winsOf(room, seats[c])}
                offline={!!p && !p.online}
                testId={seats[c] === uid ? 'me' : `p-${c}`}
                extra={<ReactionBubble player={p} />}
              />
            );
          })}
      </div>
      <CnLog
        events={events}
        fallback={
          mine !== null && !watching
            ? t('cnYouAre', { color: t(`cnColor${mine}` as MessageKey) })
            : undefined
        }
      />
      <CaNguaBoard
        state={s}
        playable={choice.playable}
        targets={choice.targets}
        onHorse={(h) =>
          void act(
            choice.selected === null
              ? { t: 'move', horse: h }
              : { t: 'move', horse: h, die: choice.selected },
          )
        }
      />
      <CnTurnPanel
        turn={s.turn}
        mine={myTurn}
        status={status}
        canRoll={myTurn && s.roll === null && !pending && !rolling}
        onRoll={() => {
          sfx.tap();
          void act({ t: 'roll' });
        }}
        dice={
          <Dice2
            dice={rolling ? null : shownDice}
            rolling={rolling}
            used={s.roll ? s.used : 0}
            usable={choice.usable}
            selected={choice.selected}
            onPick={(d) => {
              sfx.tap();
              choice.pickDie(d);
            }}
            label={(n) => t('cnPickDie', { n })}
          />
        }
      />
      {o.winner && (
        <OnlineResult
          {...props}
          opp={winnerPlayer}
          oppGone={Object.keys(players).length < 2}
          winner={o.winner}
        />
      )}
    </>
  );
}
