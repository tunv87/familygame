import { useState } from 'react';
import { useT } from '../i18n';
import { load, save } from '../lib/storage';
import { sfx } from '../lib/sound';
import { Modal } from '../ui/components';
import { AVATARS, getProfile, setProfile } from './settings';
import { ThemePicker } from './ThemePicker';

const KEY = 'onboarded';

export function needsWelcome(): boolean {
  return !load(KEY, { done: false }).done;
}

/** First-launch screen: optional name, avatar and theme (applied live). */
export function Welcome({ onDone }: { onDone: () => void }) {
  const t = useT();
  const [name, setName] = useState(getProfile().name);
  const [avatar, setAvatar] = useState(getProfile().avatar);
  const finish = () => {
    sfx.unlock();
    sfx.good();
    setProfile({ name: name.trim(), avatar });
    save(KEY, { done: true });
    onDone();
  };
  return (
    <Modal>
      <h2 data-testid="welcome">{t('welcomeTitle')}</h2>
      <div className="muted">{t('welcomeSub')}</div>
      <div className="muted">{t('welcomeName')}</div>
      <input
        className="text-input"
        value={name}
        maxLength={20}
        placeholder={t('namePlaceholder')}
        onChange={(e) => setName(e.target.value)}
        data-testid="welcome-name"
      />
      <div className="avatar-grid compact">
        {AVATARS.map((a) => (
          <button key={a} aria-pressed={a === avatar} onClick={() => setAvatar(a)}>
            {a}
          </button>
        ))}
      </div>
      <div className="muted">{t('welcomeTheme')}</div>
      <ThemePicker testIdPrefix="welcome-theme" compact />
      <button className="btn" onClick={finish} data-testid="welcome-start">
        ▶️ {t('welcomeStart')}
      </button>
    </Modal>
  );
}
