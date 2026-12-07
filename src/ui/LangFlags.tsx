import { useId } from 'react';
import { setSettings, useSettings, type Lang } from '../app/settings';
import { sfx } from '../lib/sound';

/** Round drawn flags (flag emoji show as plain letters on Windows). */
function Flag({ lang }: { lang: Lang }) {
  const clip = useId();
  if (lang === 'vi')
    return (
      <svg viewBox="0 0 30 30" aria-hidden>
        <rect width="30" height="30" fill="#da251d" />
        <polygon
          fill="#ff0"
          points="15,6.5 17.35,13.25 24.5,13.25 18.75,17.5 20.9,24.3 15,20.1 9.1,24.3 11.25,17.5 5.5,13.25 12.65,13.25"
        />
      </svg>
    );
  // Union Jack, centre square of the 60×30 flag
  return (
    <svg viewBox="15 0 30 30" aria-hidden>
      <clipPath id={clip}>
        <path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" />
      </clipPath>
      <rect width="60" height="30" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path
        d="M0,0 L60,30 M60,0 L0,30"
        clipPath={`url(#${clip})`}
        stroke="#c8102e"
        strokeWidth="4"
      />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#c8102e" strokeWidth="6" />
    </svg>
  );
}

/** Quick language switch shown in every top bar: 🇻🇳 | 🇬🇧, the current one highlighted. */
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
