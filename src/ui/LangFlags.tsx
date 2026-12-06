import { setSettings, useSettings, type Lang } from '../app/settings';
import { sfx } from '../lib/sound';

/** Drawn flags: flag emoji show as plain letters on Windows. */
function Flag({ lang }: { lang: Lang }) {
  if (lang === 'vi')
    return (
      <svg viewBox="0 0 30 20" aria-hidden>
        <rect width="30" height="20" fill="#da251d" />
        <polygon
          fill="#ff0"
          points="15,4 16.18,7.64 20,7.64 16.91,9.88 18.09,13.52 15,11.28 11.91,13.52 13.09,9.88 10,7.64 13.82,7.64"
        />
      </svg>
    );
  return (
    <svg viewBox="0 0 30 20" aria-hidden>
      <rect width="30" height="20" fill="#fff" />
      {[0, 2, 4, 6, 8, 10, 12].map((i) => (
        <rect key={i} y={(i * 20) / 13} width="30" height={20 / 13} fill="#b22234" />
      ))}
      <rect width="13" height={(7 * 20) / 13} fill="#3c3b6e" />
    </svg>
  );
}

/** Quick language switch shown in every top bar: 🇻🇳 | 🇺🇸, the current one highlighted. */
export function LangFlags() {
  const { lang } = useSettings();
  return (
    <div className="lang-flags" role="group" data-testid="lang-flags">
      {(['vi', 'en'] as Lang[]).map((l) => (
        <button
          key={l}
          aria-label={l.toUpperCase()}
          title={l === 'vi' ? 'Tiếng Việt' : 'English'}
          aria-pressed={lang === l}
          data-testid={`lang-${l}`}
          onClick={() => {
            sfx.tap();
            setSettings({ lang: l });
          }}
        >
          <Flag lang={l} />
        </button>
      ))}
    </div>
  );
}
