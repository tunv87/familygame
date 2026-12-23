import { useNavigate } from 'react-router-dom';
import { isNative } from '../lib/native';
import { useT } from '../i18n';
import { Avatar, ProfileModal, TopBar } from '../ui/components';
import { setSettings, useProfile, useSettings, type Lang } from './settings';
import { useState } from 'react';
import { devToolsUnlocked } from './devtools';
import { FeedbackModal } from './Feedback';
import { ThemePicker } from './ThemePicker';

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  const t = useT();
  return (
    <div className="segmented">
      <button aria-pressed={value} onClick={() => onChange(true)}>
        {t('on')}
      </button>
      <button aria-pressed={!value} onClick={() => onChange(false)}>
        {t('off')}
      </button>
    </div>
  );
}

// Vibration only exists on phones (native app, or Android browsers).
const canVibrate = isNative || 'vibrate' in navigator;

export function SettingsScreen() {
  const t = useT();
  const s = useSettings();
  const profile = useProfile();
  const navigate = useNavigate();
  const [editProfile, setEditProfile] = useState(false);
  const [feedback, setFeedback] = useState(false);
  return (
    <main className="screen settings-screen">
      <TopBar title={t('settings')} />
      <button
        className="setting-row"
        onClick={() => setEditProfile(true)}
        data-testid="setting-profile"
      >
        <Avatar emoji={profile.avatar} />
        <span className="grow" style={{ textAlign: 'left', fontWeight: 700 }}>
          {profile.name || t('yourName')}
        </span>
        ✏️
      </button>
      <button className="setting-row" onClick={() => navigate('/family')} data-testid="open-family">
        <span>👨‍👩‍👧 {t('family')}</span>
        <span>🏆 ›</span>
      </button>
      <div className="setting-block" data-testid="setting-theme">
        <span>🎨 {t('theme')}</span>
        <ThemePicker />
      </div>
      <div className="setting-row">
        <span>🔊 {t('sound')}</span>
        <Toggle value={s.sound} onChange={(sound) => setSettings({ sound })} />
      </div>
      <div className="setting-row" data-testid="setting-music">
        <span>🎵 {t('music')}</span>
        <Toggle value={s.music} onChange={(music) => setSettings({ music })} />
      </div>
      {canVibrate && (
        <div className="setting-row" data-testid="setting-vibrate">
          <span>📳 {t('vibration')}</span>
          <Toggle value={s.vibrate} onChange={(vibrate) => setSettings({ vibrate })} />
        </div>
      )}
      <div className="setting-row">
        <span>🔠 {t('bigText')}</span>
        <Toggle value={s.bigText} onChange={(bigText) => setSettings({ bigText })} />
      </div>
      <div className="setting-row">
        <span>🌐 {t('language')}</span>
        <div className="segmented">
          {(['vi', 'en'] as Lang[]).map((lang) => (
            <button key={lang} aria-pressed={s.lang === lang} onClick={() => setSettings({ lang })}>
              {lang === 'vi' ? 'Tiếng Việt' : 'English'}
            </button>
          ))}
        </div>
      </div>
      <div className="grow" />
      <button
        className="btn secondary"
        onClick={() => setFeedback(true)}
        data-testid="settings-feedback"
      >
        💬 {t('feedbackTitle')}
      </button>
      {/* one row on a computer, so Settings still fits one screen */}
      <div className="settings-pair">
        <button className="btn secondary" onClick={() => navigate('/faq')} data-testid="faq-open">
          ❓ {t('faq')}
        </button>
        <button className="btn secondary" onClick={() => navigate('/about')} data-testid="about">
          ℹ️ {t('about')} · {t('privacy')}
        </button>
      </div>
      {devToolsUnlocked() && (
        <button className="btn secondary" onClick={() => navigate('/debug')} data-testid="debug">
          🪵 {t('debug')}
        </button>
      )}
      <div className="muted center" style={{ fontSize: 14 }}>
        v{__APP_VERSION__} · {__BUILD_TIME__}
      </div>
      {feedback && <FeedbackModal onClose={() => setFeedback(false)} />}
      {editProfile && (
        <ProfileModal onDone={() => setEditProfile(false)} onCancel={() => setEditProfile(false)} />
      )}
    </main>
  );
}
