import { useCountPlay } from '../../online/plays';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useProfile } from '../../app/settings';
import { useT } from '../../i18n';
import { createLogger } from '../../lib/logger';
import { dailySeed, finishDaily, useDaily } from '../../lib/daily';
import { randomSeed } from '../../lib/rng';
import { sfx } from '../../lib/sound';
import { ExitConfirm, HelpButton, ResultModal, useBackHandler } from '../../ui/components';
import { ArrowLeftIcon } from '../../ui/icons';
import { ShareResultButton } from '../../ui/ShareResult';
import { NUMBERS_HELP, NUMBERS_STORY } from './help';
import { Countdown, MiniPlayer, NumbersBoard, useCountdown } from './NumbersBoard';
import {
  applyClaim,
  asLevel,
  botDelayMs,
  initialState,
  makeLayout,
  numbersWinner,
  type NumbersState,
} from './logic';
import { formatSeconds, getRecord, submitTime } from './records';

const log = createLogger('numbers-solo');
const ME = 'me';
const BOT = 'bot';

/** Tìm số on one device: race the computer (mode=bot) or beat your own time (mode=practice). */
export function NumbersSolo() {
  const t = useT();
  const navigate = useNavigate();
  const profile = useProfile();
  const [params] = useSearchParams();
  // today's challenge: the same medium board for everyone today, timed like practice
  const daily = params.get('mode') === 'daily';
  const level = daily ? 'medium' : asLevel(params.get('level'));
  const practice = params.get('mode') === 'practice' || daily;

  const [round, setRound] = useState(0);
  useCountPlay('numbers', round);
  const newState = () =>
    initialState(
      level,
      daily ? dailySeed('numbers') : randomSeed(),
      practice ? [ME] : [ME, BOT],
      Date.now(),
    );
  const [s, setS] = useState<NumbersState>(newState);
  const layout = useMemo(() => makeLayout(s.level, s.seed), [s.level, s.seed]);
  const count = useCountdown(round);
  const [startedAt, setStartedAt] = useState(0);
  const [now, setNow] = useState(0);
  const [result, setResult] = useState<{ ms: number; record: boolean; streak?: number } | null>(
    null,
  );
  const [confirmExit, setConfirmExit] = useState(false);

  // Start the clock when the countdown ends.
  useEffect(() => {
    if (count === 0) setStartedAt(Date.now());
  }, [count]);

  // Practice: tick a visible timer.
  useEffect(() => {
    if (!practice || count > 0 || s.done) return;
    const id = setInterval(() => setNow(Date.now()), 100);
    return () => clearInterval(id);
  }, [practice, count, s.done]);

  // Computer opponent: claims the next number after a level-dependent delay.
  useEffect(() => {
    if (practice || count > 0 || s.done || confirmExit) return;
    const id = setTimeout(() => {
      setS((cur) => {
        const nextState = applyClaim(cur, BOT, cur.next);
        if (nextState) sfx.opponent();
        return nextState ?? cur;
      });
    }, botDelayMs(level));
    return () => clearTimeout(id);
  }, [practice, count, s.done, s.next, level, confirmExit]);

  // Practice finished → record time.
  useEffect(() => {
    if (!practice || !s.done || result) return;
    const ms = Date.now() - startedAt;
    if (daily) {
      const { record, improved } = finishDaily('numbers', ms, (a, b) => a < b);
      log.info('daily done', { ms, improved, streak: record.streak });
      setResult({ ms, record: improved, streak: record.streak });
      return;
    }
    const record = submitTime(level, ms);
    log.info('practice done', { level, ms, record });
    setResult({ ms, record });
  }, [practice, daily, s.done, result, startedAt, level]);

  const find = (n: number) => setS((cur) => applyClaim(cur, ME, n) ?? cur);

  const restart = () => {
    setS(newState());
    setResult(null);
    setRound((r) => r + 1);
  };

  const exit = () => (s.done || s.next === 1 ? navigate('/numbers') : setConfirmExit(true));
  useBackHandler(exit);

  const winner = numbersWinner(s);
  const elapsed = practice && startedAt && count === 0 ? Math.max(0, now - startedAt) : 0;
  const todayBest = useDaily('numbers').best;
  const best = daily ? todayBest : getRecord(level);

  return (
    <main className="screen tight game">
      <div className="numbers-hud">
        <button
          className="icon-btn small"
          onClick={exit}
          data-testid="exit"
          aria-label={t('back')}
          title={t('back')}
        >
          <ArrowLeftIcon size={22} />
        </button>
        <MiniPlayer
          avatar={profile.avatar}
          name={profile.name || t('you')}
          score={practice ? s.next - 1 : (s.scores[ME] ?? 0)}
          color="var(--p1)"
          testId="me"
        />
        <div className="target" data-testid="target">
          {s.done ? '🏁' : <span className="big">{s.next}</span>}
        </div>
        {practice ? (
          <MiniPlayer
            avatar=""
            compact
            name="⏱"
            score={formatSeconds(result?.ms ?? elapsed)}
            color="var(--p2)"
            testId="timer"
          />
        ) : (
          <MiniPlayer
            avatar="🤖"
            name={t('caroComputer')}
            score={s.scores[BOT] ?? 0}
            color="var(--p2)"
            testId="opp"
          />
        )}
        <HelpButton steps={NUMBERS_HELP} story={NUMBERS_STORY} small />
      </div>
      <div className="numbers-toast" data-testid="numbers-record">
        {practice && best !== undefined
          ? `🏆 ${t('numbersRecord', { s: formatSeconds(best) })}`
          : ''}
      </div>
      <NumbersBoard
        layout={layout}
        owner={s.owner}
        me={ME}
        next={s.next}
        round={round}
        disabled={count > 0 || s.done}
        onFind={find}
      />
      <Countdown count={count} />
      {confirmExit && (
        <ExitConfirm
          onConfirm={() => navigate('/numbers')}
          onCancel={() => setConfirmExit(false)}
        />
      )}
      {s.done && (practice ? result : winner) && (
        <ResultModal
          title={
            daily
              ? t('dailyDone')
              : practice
                ? result!.record
                  ? t('numbersNewRecord')
                  : t('numbersFinished')
                : winner === 'draw'
                  ? t('draw')
                  : winner === ME
                    ? t('youWin')
                    : t('youLose')
          }
          win={
            practice ? result!.record || undefined : winner === 'draw' ? undefined : winner === ME
          }
          sound={practice && result!.record ? 'record' : undefined}
          record={!practice && winner === ME ? 'numbers' : undefined}
          actions={
            <>
              <button className="btn" onClick={restart} data-testid="play-again">
                🔄 {t('playAgain')}
              </button>
              {daily && result && (
                <ShareResultButton
                  game={`${t('gameNumbers')} ${t('dailyToday')}`}
                  line={`⏱️ ${t('numbersSeconds', { s: formatSeconds(result.ms) })} · 🔥 ${t('dailyStreak', { n: result.streak ?? 1 })}`}
                  route="numbers"
                />
              )}
              <button className="btn secondary" onClick={() => navigate('/')}>
                🏠 {t('home')}
              </button>
            </>
          }
        >
          {practice ? (
            <>
              <div className="big-stat" data-testid="practice-time">
                ⏱️ {t('numbersSeconds', { s: formatSeconds(result!.ms) })}
              </div>
              {daily && (
                <div className="muted" data-testid="daily-streak">
                  🔥 {t('dailyStreak', { n: result!.streak ?? 1 })}
                  {todayBest !== undefined &&
                    ` · 🏆 ${t('dailyBestToday', { s: formatSeconds(todayBest) })}`}
                </div>
              )}
            </>
          ) : (
            <div className="players">
              <MiniPlayer
                avatar={profile.avatar}
                name={profile.name || t('you')}
                score={s.scores[ME] ?? 0}
                color="var(--p1)"
                testId="final-me"
              />
              <MiniPlayer
                avatar="🤖"
                name={t('caroComputer')}
                score={s.scores[BOT] ?? 0}
                color="var(--p2)"
                testId="final-opp"
              />
            </div>
          )}
        </ResultModal>
      )}
    </main>
  );
}
