/** Pieces shared by the solo and online screens of Đố dân gian. */
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useT } from '../../i18n';
import { createLogger } from '../../lib/logger';
import { sfx } from '../../lib/sound';
import { BulbIcon, EnterIcon, RetryIcon, TypeIcon } from '../../ui/icons';
import { isCorrect, loadBank, type Riddle, type RiddleBank } from './logic';

const log = createLogger('caudo');

/** The riddles once downloaded: null while loading, 'error' if the download failed. */
export function useBank(): RiddleBank | null | 'error' {
  const [bank, setBank] = useState<RiddleBank | null | 'error'>(null);
  useEffect(() => {
    let live = true;
    loadBank()
      .then((b) => live && setBank(b))
      .catch((e) => {
        log.error('riddles failed to load', e);
        if (live) setBank('error');
      });
    return () => {
      live = false;
    };
  }, []);
  return bank;
}

/** A Vietnamese voice of the device, if it has one (phones usually do). */
function useViVoice(): SpeechSynthesisVoice | null {
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  useEffect(() => {
    const synth = typeof window !== 'undefined' ? window.speechSynthesis : undefined;
    if (!synth) return;
    const pick = () =>
      setVoice(synth.getVoices().find((v) => /^vi\b|^vi[-_]/i.test(v.lang)) ?? null);
    pick();
    synth.addEventListener?.('voiceschanged', pick);
    return () => {
      synth.removeEventListener?.('voiceschanged', pick);
      synth.cancel();
    };
  }, []);
  return voice;
}

/** 🔊 reads the riddle aloud; hidden when the device has no Vietnamese voice. */
function SpeakButton({ text }: { text: string }) {
  const t = useT();
  const voice = useViVoice();
  if (!voice) return null;
  const speak = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\n/g, ', '));
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.9;
    synth.speak(u);
  };
  return (
    <button
      type="button"
      className="icon-btn cd-speak"
      onClick={speak}
      aria-label={t('cdSpeak')}
      data-testid="cd-speak"
    >
      🔊
    </button>
  );
}

export function RiddleCard({ riddle, bank }: { riddle: Riddle; bank: RiddleBank }) {
  const t = useT();
  const cat = bank.cats.find((c) => c.id === riddle.cat);
  return (
    <section className="cd-card" data-testid="cd-card">
      <span className="cd-card-art" aria-hidden>
        {cat?.icon ?? '📜'}
      </span>
      <div className="cd-card-top">
        <span className="cd-chip cd-cat">
          {cat?.icon} {cat?.name}
        </span>
        <span className="cd-chip cd-diff" data-diff={riddle.diff}>
          {t(`cdLevel${riddle.diff}` as const)}
        </span>
      </div>
      <p className="cd-question" data-testid="cd-question">
        {riddle.question.split('\n').map((line, i) => (
          <span key={i} className="cd-line">
            {line}
          </span>
        ))}
      </p>
      <SpeakButton text={riddle.question} />
    </section>
  );
}

export type Mark = 'right' | 'shown' | 'done' | undefined;

/**
 * "Câu 3/10" and one dot per riddle: answered right, answer shown, the current one, still to
 * come.
 */
export function Progress({ total, index, marks }: { total: number; index: number; marks: Mark[] }) {
  const t = useT();
  return (
    <div className="cd-progress">
      <span className="cd-count" data-testid="cd-progress">
        {t('cdProgress', { i: index + 1, n: total })}
      </span>
      <span className="cd-dots" aria-hidden>
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`cd-dot ${marks[i] ?? ''} ${i === index && !marks[i] ? 'now' : ''}`}
          />
        ))}
      </span>
    </div>
  );
}

/** Text box + "Trả lời": a wrong answer shakes and may be tried again. */
export function AnswerForm({
  riddle,
  enabled,
  onRight,
  onWrong,
}: {
  riddle: Riddle;
  enabled: boolean;
  onRight: (typed: string) => void;
  onWrong?: (typed: string) => void;
}) {
  const t = useT();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [shake, setShake] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setText('');
    setError('');
    if (enabled) inputRef.current?.focus({ preventScroll: true });
  }, [riddle.id, enabled]);

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!enabled || !text.trim()) return;
    if (isCorrect(riddle, text)) {
      onRight(text);
      return;
    }
    sfx.bad();
    setError(t('cdWrong', { w: text.trim() }));
    setShake(true);
    setText('');
    onWrong?.(text);
    inputRef.current?.focus({ preventScroll: true });
  };

  return (
    <form className="nt-answer" onSubmit={submit} data-testid="cd-answer">
      <div className="nt-input-row">
        <input
          ref={inputRef}
          className={`nt-input ${shake ? 'cd-shake' : ''}`}
          onAnimationEnd={() => setShake(false)}
          data-testid="cd-input"
          value={text}
          disabled={!enabled}
          onChange={(e) => {
            setText(e.target.value);
            setError('');
          }}
          placeholder={t('cdPlaceholder')}
          aria-label={t('cdPlaceholder')}
          autoCapitalize="off"
          autoCorrect="off"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          maxLength={40}
        />
        <button className="btn nt-go" type="submit" disabled={!enabled} data-testid="cd-go">
          {t('cdGo')}
        </button>
      </div>
      <div className="nt-error" data-testid="cd-error" role="status">
        {error}
      </div>
      {!error && <div className="cd-note">{t('cdNoTones')}</div>}
    </form>
  );
}

/** The answer and why, shown once the riddle is over. */
export function Reveal({
  riddle,
  title,
  good,
  children,
}: {
  riddle: Riddle;
  title: string;
  good?: boolean;
  children?: React.ReactNode;
}) {
  const t = useT();
  return (
    <section className={`cd-reveal ${good ? 'good' : ''}`} data-testid="cd-reveal" role="status">
      <div className="cd-reveal-title" data-testid="cd-reveal-title">
        {title}
      </div>
      <div className="cd-answer-line">
        {t('cdAnswerIs')} <b data-testid="cd-solution">{riddle.answers[0]}</b>
      </div>
      {riddle.explanation && <p className="cd-explain">💬 {riddle.explanation}</p>}
      {children}
    </section>
  );
}

/** A few reminders at the foot of the side panel (computers only, where there is room). */
export function Tips() {
  const t = useT();
  return (
    <ul className="cd-tips desk-only">
      <li>
        <TypeIcon size={18} /> {t('cdNoTones')}
      </li>
      <li>
        <RetryIcon size={18} /> {t('cdTip2')}
      </li>
      <li>
        <BulbIcon size={18} /> {t('cdTip1')}
      </li>
      <li>
        <EnterIcon size={18} /> {t('cdTip3')}
      </li>
    </ul>
  );
}
