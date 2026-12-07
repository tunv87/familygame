/**
 * "Góp ý": a player's idea or problem report. Only the text, the app language and the time are
 * sent to `feedback/` (no name, no player id), for the owner to read in the Firebase console.
 */
import { push, ref, serverTimestamp } from 'firebase/database';
import { createLogger } from '../lib/logger';
import { ensureAuth, getDb, isOnlineConfigured } from '../online/firebase';
import type { Lang } from './settings';

const log = createLogger('feedback');

export const canSendFeedback = isOnlineConfigured;
export const FEEDBACK_MAX = 500;

export async function sendFeedback(text: string, lang: Lang): Promise<boolean> {
  const t = text.trim().slice(0, FEEDBACK_MAX);
  if (!canSendFeedback || !t) return false;
  try {
    await ensureAuth();
    await push(ref(getDb(), 'feedback'), { text: t, lang, at: serverTimestamp() });
    log.info('feedback sent', { len: t.length });
    return true;
  } catch (e) {
    log.warn('feedback failed', String(e));
    return false;
  }
}
