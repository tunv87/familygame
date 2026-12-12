import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ModeCard } from '../../ui/GameGate';
import { GamePoster } from '../../ui/GamePoster';
import { useT } from '../../i18n';
import { OnlineLobby } from '../../online/OnlineLobby';
import { Card, HelpButton, TopBar, useBackHandler } from '../../ui/components';
import type { Mode } from '../registry';
import { useBank } from './CauDoPlay';
import { CAUDO_HELP, CAUDO_STORY } from './help';
import { COUNTS, DEFAULT_COUNT, DEFAULT_SECS, SECONDS } from './logic';

/** A row of choices like "5 · 10 · 15 · 20 câu". */
function Choice<T extends number>({
  label,
  values,
  value,
  onChange,
  unit,
  testId,
}: {
  label: string;
  values: readonly T[];
  value: T;
  onChange: (v: T) => void;
  unit: (v: T) => string;
  testId: string;
}) {
  return (
    <div className="cd-choice">
      <div className="muted">{label}</div>
      <div className="cd-choice-row" role="radiogroup" aria-label={label}>
        {values.map((v) => (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={v === value}
            className={`btn ${v === value ? '' : 'secondary'} small`}
            onClick={() => onChange(v)}
            data-testid={`${testId}-${v}`}
          >
            {unit(v)}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CauDoSetup() {
  const t = useT();
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode | null>(null);
  const [count, setCount] = useState<number>(DEFAULT_COUNT);
  const [secs, setSecs] = useState<number>(DEFAULT_SECS);
  const bank = useBank();
  const back = () => (mode !== null ? setMode(null) : navigate('/'));
  useBackHandler(back);
  const countChoice = (
    <Choice
      label={t('cdHowMany')}
      values={COUNTS}
      value={count as (typeof COUNTS)[number]}
      onChange={setCount}
      unit={(n) => t('cdNQuestions', { n })}
      testId="cd-count"
    />
  );

  return (
    <main className="screen">
      <TopBar
        title={t('gameCauDo')}
        onBack={back}
        right={<HelpButton steps={CAUDO_HELP} story={CAUDO_STORY} />}
      />
      <GamePoster game="caudo" story={CAUDO_STORY} rules={CAUDO_HELP} />
      {mode === null ? (
        <div className="stack">
          <h2 className="section-title">{t('chooseMode')}</h2>
          <ModeCard
            game="caudo"
            mode="solo"
            emoji="🧒"
            title={t('cdModeSolo')}
            hint={t('cdModeSoloHint')}
            onClick={() => setMode('solo')}
            testId="mode-solo"
          />
          <ModeCard
            game="caudo"
            mode="online"
            emoji="🌏"
            title={t('cdModeOnline')}
            hint={t('cdModeOnlineHint')}
            onClick={() => setMode('online')}
            testId="mode-online"
          />
        </div>
      ) : mode === 'solo' ? (
        <div className="stack">
          {countChoice}
          <h2 className="section-title">{t('cdPickTopic')}</h2>
          <Card
            emoji="🎲"
            title={t('cdAllTopics')}
            testId="cd-cat-all"
            onClick={() => navigate(`/caudo/play?mode=solo&n=${count}`)}
          />
          {bank && bank !== 'error'
            ? bank.cats.map((c) => (
                <Card
                  key={c.id}
                  emoji={c.icon}
                  title={c.name}
                  testId={`cd-cat-${c.id}`}
                  onClick={() => navigate(`/caudo/play?mode=solo&n=${count}&cat=${c.id}`)}
                />
              ))
            : null}
        </div>
      ) : (
        <>
          <h2 className="section-title">{t('online')}</h2>
          <div className="stack">
            {countChoice}
            <Choice
              label={t('cdHowLong')}
              values={SECONDS}
              value={secs as (typeof SECONDS)[number]}
              onChange={setSecs}
              unit={(n) => t('cdNSeconds', { n })}
              testId="cd-secs"
            />
            <OnlineLobby game="caudo" options={{ count, secs }} />
          </div>
        </>
      )}
    </main>
  );
}
