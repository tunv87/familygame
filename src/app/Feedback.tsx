import { useState } from 'react';
import { useT } from '../i18n';
import { Modal } from '../ui/components';
import { sfx } from '../lib/sound';
import contact from './contact.json';
import { FEEDBACK_MAX, canSendFeedback, sendFeedback } from './feedback';
import { useSettings } from './settings';

const CHANNELS = [
  { id: 'zalo', name: 'Zalo', color: '#0068ff', url: contact.zalo },
  { id: 'messenger', name: 'Messenger', color: '#a033ff', url: contact.messenger },
  { id: 'threads', name: 'Threads', color: '#111', url: contact.threads },
] as const;

/** Feedback form + quick contact links (Zalo / Messenger / Threads). */
export function FeedbackModal({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { lang } = useSettings();
  const [text, setText] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle');
  const send = async () => {
    setState('sending');
    setState((await sendFeedback(text, lang)) ? 'sent' : 'failed');
  };
  return (
    <Modal onClose={onClose}>
      <div className="feedback" data-testid="feedback-modal">
        <h2>💬 {t('feedbackTitle')}</h2>
        {state === 'sent' ? (
          <p className="center" data-testid="feedback-sent">
            🎉 {t('feedbackThanks')}
          </p>
        ) : canSendFeedback ? (
          <>
            <p className="muted">{t('feedbackHint')}</p>
            <textarea
              data-testid="feedback-text"
              value={text}
              maxLength={FEEDBACK_MAX}
              rows={4}
              placeholder={t('feedbackPlaceholder')}
              onChange={(e) => setText(e.target.value)}
            />
            <div className="muted feedback-count">
              {text.length}/{FEEDBACK_MAX}
            </div>
            {state === 'failed' && <p className="error">{t('feedbackFailed')}</p>}
            <button
              className="btn"
              data-testid="feedback-send"
              disabled={!text.trim() || state === 'sending'}
              onClick={send}
            >
              📨 {t('feedbackSend')}
            </button>
          </>
        ) : null}
        <h3>{canSendFeedback && state !== 'sent' ? t('contactQuick') : t('contactDirect')}</h3>
        <div className="contact-links">
          {CHANNELS.map((c) =>
            c.url ? (
              <a
                key={c.id}
                className="contact-link"
                style={{ background: c.color }}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                data-testid={`contact-${c.id}`}
              >
                {c.name}
              </a>
            ) : (
              <span
                key={c.id}
                className="contact-link off"
                style={{ background: c.color }}
                data-testid={`contact-${c.id}`}
              >
                {c.name}
                <small>{t('comingSoon')}</small>
              </span>
            ),
          )}
        </div>
        <button className="btn secondary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </Modal>
  );
}

/** Small round button, bottom corner of the home screen. */
export function FeedbackButton() {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="feedback-fab"
        aria-label={t('feedbackTitle')}
        title={t('feedbackShort')}
        data-testid="feedback-open"
        onClick={() => {
          sfx.tap();
          setOpen(true);
        }}
      >
        💬
      </button>
      {open && <FeedbackModal onClose={() => setOpen(false)} />}
    </>
  );
}
