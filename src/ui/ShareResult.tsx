import { useState } from 'react';
import { useT } from '../i18n';
import { createLogger } from '../lib/logger';
import contact from '../app/contact.json';

const log = createLogger('share-result');

/** The page a shared result links to, e.g. "numbers" -> https://trochoigiadinh.com/#/numbers */
export const gameLink = (game: string) => `${contact.site.replace(/\/$/, '')}/#/${game}`;

/**
 * "📋 Share with the family" on an end screen: copies a short text (no answers, nothing that
 * spoils the puzzle) with a direct link; the person pastes it into Zalo / Messenger.
 */
export function ShareResultButton({
  game,
  line,
  route,
}: {
  /** the game's name, e.g. "Tìm số hôm nay" */
  game: string;
  /** the result in one line, e.g. "⏱️ 29.1 giây · 🔥 3 ngày liên tiếp" */
  line: string;
  /** the game's page: numbers, noitu, caudo */
  route: string;
}) {
  const t = useT();
  const text = t('shareResultText', { game, line, url: gameLink(route) });
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      log.warn('clipboard failed', String(e));
      // no clipboard (old browser, or not allowed): the system share sheet, if there is one
      if (!navigator.share) return;
      try {
        await navigator.share({ text });
        return;
      } catch {
        return;
      }
    }
    setDone(true);
    setTimeout(() => setDone(false), 4000);
  };
  return (
    <>
      <button className="btn secondary" onClick={copy} data-testid="share-result">
        📋 {t('shareResult')}
      </button>
      {done && (
        <div className="banner" role="status" data-testid="share-result-done">
          ✅ {t('shareResultDone')}
        </div>
      )}
    </>
  );
}
