/** Đố dân gian alone: riddle after riddle, no clock; a hint and "show the answer" on hand. */
import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useT } from '../../i18n';
import { createLogger } from '../../lib/logger';
import { useCountPlay } from '../../online/plays';
import { sfx } from '../../lib/sound';
import { load, save } from '../../lib/storage';
import { CheckIcon } from '../../ui/icons';
import { ExitConfirm, HelpButton, ResultModal, TopBar, useBackHandler } from '../../ui/components';
import { ShareResultButton } from '../../ui/ShareResult';
import { CAUDO_HELP, CAUDO_STORY } from './help';
import { AnswerForm, Progress, Reveal, RiddleCard, Tips, useBank, type Mark } from './CauDoPlay';
import { DEFAULT_COUNT, pickRiddles, type RiddleBank } from './logic';

const log = createLogger('caudo-solo');
const SEEN_KEY = 'caudo-seen';
const SEEN_MAX = 400;

export function CauDoSolo() {
  const t = useT();
  const bank = useBank();
  if (bank === null || bank === 'error')
    return (
      <main className="screen">
        <TopBar title={t('gameCauDo')} />
        <div className="center grow muted" data-testid="cd-loading">
          {bank === 'error' ? t('cdLoadFailed') : t('cdLoading')}
        </div>
      </main>
    );
  return <Game bank={bank} />;
}

function Game({ bank }: { bank: RiddleBank }) {
  const t = useT();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const cat = params.get('cat') ?? undefined;
  const count = Math.max(1, Math.min(50, Number(params.get('n')) || DEFAULT_COUNT));
  const [game, setGame] = useState(0); // bumps on "play again"
  useCountPlay('caudo', game); // one play per round, like the other games
  const ids = useMemo(() => {
    const seen = new Set(load<string[]>(SEEN_KEY, []));
    return pickRiddles(bank.riddles, count, Math.random, { cat, avoid: seen });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bank, cat, count, game]);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [over, setOver] = useState<null | 'right' | 'shown'>(null);
  const [marks, setMarks] = useState<Mark[]>([]);
  const [hint, setHint] = useState(false);
  const [finished, setFinished] = useState(false);
  const [confirmExit, setConfirmExit] = useState(false);
  const riddle = bank.byId.get(ids[i]);

  const exit = () => (finished || (i === 0 && !over) ? navigate('/caudo') : setConfirmExit(true));
  useBackHandler(() => (confirmExit ? setConfirmExit(false) : exit()));

  const markSeen = (id: string) => {
    const seen = load<string[]>(SEEN_KEY, []).filter((x) => x !== id);
    save(SEEN_KEY, [...seen, id].slice(-SEEN_MAX));
  };
  const end = (how: 'right' | 'shown') => {
    if (!riddle) return;
    setOver(how);
    setMarks((m) => Object.assign([...m], { [i]: how }));
    markSeen(riddle.id);
    if (how === 'right') {
      sfx.good();
      setScore((s) => s + 1);
    }
  };
  const next = () => {
    sfx.tap();
    setHint(false);
    setOver(null);
    if (i + 1 >= ids.length) setFinished(true);
    else setI(i + 1);
  };
  const again = () => {
    log.info('play again');
    setGame((g) => g + 1);
    setI(0);
    setScore(0);
    setMarks([]);
    setOver(null);
    setHint(false);
    setFinished(false);
  };

  return (
    <main className="screen game">
      <TopBar
        title={t('gameCauDo')}
        onBack={exit}
        right={<HelpButton steps={CAUDO_HELP} story={CAUDO_STORY} />}
      />
      {!riddle ? (
        <div className="center grow muted">{t('cdNone')}</div>
      ) : (
        <div className="cd-screen grow" data-game="caudo">
          <RiddleCard riddle={riddle} bank={bank} />
          <div className="cd-side">
            <div className="cd-stats">
              <span className="cd-stats-score" data-testid="cd-score">
                ⭐ {t('cdRightCount', { n: score })}
              </span>
              <Progress total={ids.length} index={i} marks={marks} />
            </div>
            {over ? (
              <Reveal
                riddle={riddle}
                good={over === 'right'}
                title={over === 'right' ? t('cdRight') : t('cdShown')}
              >
                <button className="btn" onClick={next} data-testid="cd-next" autoFocus>
                  {i + 1 >= ids.length ? `🏁 ${t('cdSeeResult')}` : `➡️ ${t('cdNext')}`}
                </button>
              </Reveal>
            ) : (
              <>
                {hint && riddle.hint && (
                  <div className="cd-hint" data-testid="cd-hint-text">
                    💡 {riddle.hint}
                  </div>
                )}
                <AnswerForm riddle={riddle} enabled onRight={() => end('right')} />
                <div className="players">
                  <button
                    type="button"
                    className={`btn secondary grow ${hint ? 'cd-hint-used' : ''}`}
                    disabled={hint || !riddle.hint}
                    onClick={() => setHint(true)}
                    data-testid="cd-hint"
                  >
                    {hint ? (
                      <>
                        <CheckIcon size={20} /> {t('cdHintUsed')}
                      </>
                    ) : (
                      <>💡 {t('cdHint')}</>
                    )}
                  </button>
                  <button
                    type="button"
                    className="btn secondary grow"
                    onClick={() => end('shown')}
                    data-testid="cd-show"
                  >
                    🙈 {t('cdShow')}
                  </button>
                </div>
              </>
            )}
            <Tips />
          </div>
        </div>
      )}
      {finished && (
        <ResultModal
          title={t('cdSoloResult', { n: score, total: ids.length })}
          win={score * 2 >= ids.length ? true : undefined}
          actions={
            <>
              <button className="btn" onClick={again} data-testid="play-again">
                🔄 {t('playAgain')}
              </button>
              <ShareResultButton
                game={t('gameCauDo')}
                line={`⭐ ${t('cdSoloResult', { n: score, total: ids.length })}`}
                route="caudo"
              />
              <button
                className="btn secondary"
                onClick={() => navigate('/caudo')}
                data-testid="leave"
              >
                🏠 {t('cdBackToMenu')}
              </button>
            </>
          }
        >
          <div className="muted" data-testid="cd-final">
            {score === ids.length ? t('cdPerfect') : t('cdKeepGoing')}
          </div>
        </ResultModal>
      )}
      {confirmExit && (
        <ExitConfirm
          hint={t('cdExitHint')}
          onConfirm={() => navigate('/caudo')}
          onCancel={() => setConfirmExit(false)}
        />
      )}
    </main>
  );
}
