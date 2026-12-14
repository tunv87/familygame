import { useSettings } from '../app/settings';
import { useT } from '../i18n';
import { totalPlays, usePlayCounts, useTodayPlays } from '../online/plays';
import type { GameId } from '../online/types';

/** "🎮 1.234 lượt chơi": one game, or every game together when `game` is not given. */
export function PlayCount({ game }: { game?: GameId }) {
  const t = useT();
  const { lang } = useSettings();
  const counts = usePlayCounts();
  if (!counts) return null; // offline or not known yet: show nothing
  const n = game ? Number(counts[game]) || 0 : totalPlays(counts);
  const text = n.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US');
  return (
    <div className="play-count" data-testid="play-count" data-count={n}>
      🎮 {t(game ? 'playCount' : 'playCountTotal', { n: text })}
    </div>
  );
}

/** "📅 Hôm nay: 12 lượt chơi": plays of every game today, on the home screen. */
export function TodayPlayCount() {
  const t = useT();
  const { lang } = useSettings();
  const n = useTodayPlays();
  if (n === null || n <= 0) return null; // nothing yet today: show nothing
  return (
    <div className="play-count" data-testid="today-play-count" data-count={n}>
      📅 {t('playCountToday', { n: n.toLocaleString(lang === 'vi' ? 'vi-VN' : 'en-US') })}
    </div>
  );
}
