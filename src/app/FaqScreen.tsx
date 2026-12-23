import { useT } from '../i18n';
import { TopBar } from '../ui/components';
import faq from './faq.json';
import { useSettings } from './settings';

/** Rule guides on the website (static pages, also read by search engines). */
const GUIDES = [
  ['/tro-choi-dan-gian-gia-dinh.html', 'faqGuideFamily'],
  ['/cach-choi-co-ca-ngua.html', 'faqGuideCaNgua'],
  ['/luat-choi-co-ganh.html', 'faqGuideCoGanh'],
  ['/luat-choi-o-an-quan.html', 'faqGuideOAnQuan'],
] as const;

/** Questions and answers (the same ones the home page gives search engines), and rule guides. */
export function FaqScreen() {
  const t = useT();
  const { lang } = useSettings();
  return (
    <main className="screen">
      <TopBar title={t('faq')} />
      <article className="about-text" data-testid="faq">
        {faq[lang].map(([q, a]) => (
          <section key={q}>
            <h3>{q}</h3>
            <p>{a}</p>
          </section>
        ))}
        <section>
          <h3>📖 {t('faqGuides')}</h3>
          <ul>
            {GUIDES.map(([href, key]) => (
              <li key={href}>
                <a href={href}>{t(key)}</a>
              </li>
            ))}
          </ul>
        </section>
      </article>
    </main>
  );
}
