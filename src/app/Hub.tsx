import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GAMES, GROUPS } from '../games/registry';
import { useT } from '../i18n';
import { Card, Modal, TopBar } from '../ui/components';
import { ModeChips } from '../ui/GamePoster';
import { PlayCount, TodayPlayCount } from '../ui/PlayCount';
import { gameStatus, getGamesConfig, useGamesConfig } from './gameConfig';
import { usePrefetchGames } from './lazyGames';
import { useFamily } from './family';
import { useProfile } from './settings';
import { useTheme } from './theme';
import { ThemePicker } from './ThemePicker';
import { Welcome, needsWelcome } from './Welcome';
import { unlockDevTools } from './devtools';
import { FeedbackButton } from './Feedback';

export function Hub() {
  const t = useT();
  const navigate = useNavigate();
  const theme = useTheme();
  const config = useGamesConfig();
  const { family } = useFamily();
  const profileName = useProfile().name;
  usePrefetchGames((g) => gameStatus(getGamesConfig(), g) !== 'hidden');
  const taps = useRef<number[]>([]);
  const [welcome, setWelcome] = useState(needsWelcome);
  const [themeOpen, setThemeOpen] = useState(false);
  // Hidden shortcut: tap the title 5 times quickly to open the debug log (and show its button
  // in Settings from then on).
  const onTitleTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((x) => now - x < 2000), now];
    if (taps.current.length >= 5) {
      unlockDevTools();
      navigate('/debug');
    }
  };
  return (
    <main className="screen hub">
      <TopBar
        noBack
        left={
          <button
            className="icon-btn theme-btn"
            aria-label={`${t('theme')}: ${t(theme.label)}`}
            title={t('theme')}
            data-testid="theme-toggle"
            onClick={() => setThemeOpen(true)}
          >
            🎨<span className="theme-btn-now">{theme.pickEmoji}</span>
          </button>
        }
        title={
          theme.titleEmoji ? (
            <>
              <span className="title-deco">{theme.titleEmoji} </span>
              {t('appName')}
              <span className="title-deco"> {theme.titleEmoji}</span>
            </>
          ) : (
            t('appName')
          )
        }
        onTitleTap={onTitleTap}
        right={
          <button
            className="icon-btn"
            aria-label={t('settings')}
            onClick={() => navigate('/settings')}
          >
            ⚙️
          </button>
        }
      />
      {/* phones: the two things people look for first, above the fold */}
      {!welcome && (
        <div className="hub-quick phone-only" data-testid="hub-quick">
          <button className="btn" onClick={() => navigate('/join')} data-testid="hub-quick-join">
            🔑 {t('joinRoomShort')}
          </button>
          <button
            className="btn secondary"
            onClick={() => navigate('/family')}
            data-testid="hub-quick-profile"
          >
            <span className="hub-quick-avatar">👤</span>
            <span className="hub-quick-text">
              <span className="hub-quick-name">{profileName || t('you')}</span>
              <span className="hub-quick-sub">{t('leaderboard')}</span>
            </span>
          </button>
        </div>
      )}
      {GROUPS.map((grp) => {
        const games = GAMES.filter(
          (g) => g.group === grp.id && gameStatus(config, g.id) !== 'hidden',
        );
        if (games.length === 0) return null;
        return (
          <section key={grp.id} className="hub-group" data-testid={`group-${grp.id}`}>
            <h2 className="hub-group-title">
              {grp.emoji} {t(grp.title)}
            </h2>
            <div className="hub-grid">
              {games.map((g) => (
                <Card
                  key={g.id}
                  className="hub-card"
                  testId={`game-${g.id}`}
                  emoji={theme.gameEmoji[g.id] ?? g.emoji}
                  title={t(g.title)}
                  hint={t(g.desc)}
                  off={gameStatus(config, g.id) === 'off' ? t('gameOff') : undefined}
                  onClick={() => navigate(g.path)}
                  game={g.id}
                >
                  <ModeChips game={g.id} />
                </Card>
              ))}
            </div>
          </section>
        );
      })}
      {!welcome && <FeedbackButton />}
      {welcome && <Welcome onDone={() => setWelcome(false)} />}
      {themeOpen && (
        <Modal onClose={() => setThemeOpen(false)}>
          <h2 data-testid="theme-sheet">{t('themePickTitle')}</h2>
          <ThemePicker />
          <button className="btn" onClick={() => setThemeOpen(false)} data-testid="theme-done">
            ✔️ {t('close')}
          </button>
        </Modal>
      )}
      <div className="grow" />
      {/* phones: play count and "join a room" at the bottom; computers: a welcome banner on top */}
      <div className="hub-hero">
        <div className="hub-intro desk-only">
          <h2>{t('hubHeroTitle')}</h2>
          <p>
            {t('hubHeroText', {
              n: GAMES.filter((g) => gameStatus(config, g.id) !== 'hidden').length,
            })}
          </p>
        </div>
        <div className="hub-counts" data-testid="hub-counts">
          <PlayCount />
          <TodayPlayCount />
        </div>
        <Card
          emoji="👨‍👩‍👧"
          title={t('family')}
          hint={
            family.members.length ? t('familyHint', { name: profileName }) : t('familyHintNone')
          }
          onClick={() => navigate('/family')}
          testId="hub-family"
          className="hub-family"
        />
        <Card
          emoji="🔑"
          title={t('joinRoom')}
          hint={t('joinRoomHint')}
          onClick={() => navigate('/join')}
          testId="hub-join"
          className="hub-join"
        />
      </div>
    </main>
  );
}
