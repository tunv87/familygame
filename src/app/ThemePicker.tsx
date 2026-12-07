import type { CSSProperties } from 'react';
import { useT } from '../i18n';
import { sfx } from '../lib/sound';
import { THEME_IDS, setSettings, useSettings } from './settings';
import { THEMES } from './theme';

/**
 * Four big theme cards in a 2×2 grid, each painted in its own colours. The one in use gets a
 * thick dark frame, a ✓ badge in the corner and a "✓ In use" label, so it is easy to spot
 * for older eyes; the others say "Tap to choose".
 */
export function ThemePicker({
  testIdPrefix = 'theme',
  compact = false,
}: {
  testIdPrefix?: string;
  /** smaller cards (emoji beside the name), for the first-launch dialog */
  compact?: boolean;
}) {
  const t = useT();
  const current = useSettings().theme;
  return (
    <div
      className={`theme-grid${compact ? ' compact' : ''}`}
      role="radiogroup"
      aria-label={t('theme')}
    >
      {THEME_IDS.map((id) => {
        const th = THEMES[id];
        const [bg, main, second, ink] = th.swatch;
        const on = current === id;
        return (
          <button
            key={id}
            role="radio"
            aria-checked={on}
            aria-pressed={on}
            className={`theme-card${on ? ' on' : ''}`}
            data-testid={`${testIdPrefix}-${id}`}
            style={
              {
                '--tc-bg': bg,
                '--tc-main': main,
                '--tc-2': second,
                '--tc-ink': ink,
              } as CSSProperties
            }
            onClick={() => {
              if (on) return;
              setSettings({ theme: id });
              sfx.tap();
            }}
          >
            {on && (
              <span className="theme-card-check" aria-hidden>
                ✓
              </span>
            )}
            <span className="theme-card-emoji" aria-hidden>
              {th.pickEmoji}
            </span>
            <span className="theme-card-name">{t(th.label)}</span>
            <span className="theme-card-dots" aria-hidden>
              <i style={{ background: main }} />
              <i style={{ background: second }} />
            </span>
            <span className="theme-card-state">{on ? `✓ ${t('themeInUse')}` : t('themeTap')}</span>
          </button>
        );
      })}
    </div>
  );
}
