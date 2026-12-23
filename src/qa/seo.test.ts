// @vitest-environment node
// SEO / GEO files: robots.txt, sitemap.xml, JSON-LD on the home page and the static landing pages.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import appFaq from '../app/faq.json';

const root = resolve(__dirname, '../..');
const read = (p: string) => readFileSync(resolve(root, p), 'utf8');
const SITE = 'https://trochoigiadinh.com';

function jsonLd(html: string): unknown[] {
  return [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) =>
    JSON.parse(m[1]),
  );
}
type Faq = { name: string; acceptedAnswer: { text: string } };
function faqOf(ld: unknown[]): Faq[] {
  const graph = (ld[0] as { '@graph': { '@type': string; mainEntity?: Faq[] }[] })['@graph'];
  return graph.find((n) => n['@type'] === 'FAQPage')!.mainEntity!;
}
const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&amp;/g, '&');
const visibleText = (html: string) =>
  decode(html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();

const sitemap = read('public/sitemap.xml');
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const LANDING = [
  'luat-choi-co-ganh.html',
  'cach-choi-co-ca-ngua.html',
  'luat-choi-o-an-quan.html',
  'tro-choi-dan-gian-gia-dinh.html',
];

describe('robots.txt and sitemap.xml', () => {
  it('robots allows search and AI crawlers and points to the sitemap', () => {
    const robots = read('public/robots.txt');
    for (const bot of ['*', 'Googlebot', 'Google-Extended', 'GPTBot', 'PerplexityBot'])
      expect(robots).toMatch(new RegExp(`User-agent: ${bot.replace('*', '\\*')}\\nAllow: /\\n`));
    expect(robots).not.toMatch(/Disallow/);
    expect(robots).toContain(`Sitemap: ${SITE}/sitemap.xml`);
  });

  it('every sitemap URL is a file that exists, and every landing page is listed', () => {
    expect(urls).toContain(`${SITE}/`);
    for (const page of LANDING) expect(urls).toContain(`${SITE}/${page}`);
    for (const u of urls) {
      const path = u.slice(SITE.length + 1);
      if (path) expect(existsSync(resolve(root, 'public', path)), path).toBe(true);
    }
  });
});

describe('home page', () => {
  const html = read('index.html');

  it('has description, canonical and Open Graph tags', () => {
    expect(html).toMatch(/<meta\s+name="description"\s+content="[^"]{120,170}"/);
    expect(html).toContain(`<link rel="canonical" href="${SITE}/" />`);
    expect(html).toContain(`content="${SITE}/og-image.png"`);
    expect(existsSync(resolve(root, 'public/og-image.png'))).toBe(true);
  });

  it('JSON-LD parses and the visible FAQ matches it word for word', () => {
    const ld = jsonLd(html);
    expect(ld).toHaveLength(1);
    const faq = faqOf(ld);
    expect(faq.length).toBeGreaterThanOrEqual(3);
    const section = visibleText(html.slice(html.indexOf('id="faq-section"')));
    for (const q of faq) {
      expect(section).toContain(q.name);
      expect(section).toContain(q.acceptedAnswer.text);
    }
  });

  it("the app's Hỏi đáp screen gives the same questions and answers, in both languages", () => {
    const faq = faqOf(jsonLd(html));
    expect(appFaq.vi).toEqual(faq.map((q) => [q.name, q.acceptedAnswer.text]));
    expect(appFaq.en).toHaveLength(faq.length);
  });

  it('people see a splash while the app loads, not the text for crawlers', () => {
    const splash = html.indexOf('id="splash"');
    expect(splash).toBeGreaterThan(html.indexOf('<div id="root">'));
    expect(splash).toBeLessThan(html.indexOf('id="seo-content"'));
    expect(html.slice(splash, html.indexOf('id="seo-content"'))).toMatch(
      /position: fixed;[\s\S]*inset: 0;/,
    );
  });

  it('the static text sits inside #root so React replaces it when the app starts', () => {
    const start = html.indexOf('<div id="root">');
    expect(start).toBeGreaterThan(0);
    expect(html.indexOf('id="seo-content"')).toBeGreaterThan(start);
    for (const page of LANDING) expect(html).toContain(`href="/${page}"`);
  });
});

describe.each(LANDING)('landing page %s', (page) => {
  const html = read(`public/${page}`);

  it('has title, description, canonical and readable text without JavaScript', () => {
    const title = html.match(/<title>([^<]+)<\/title>/)![1];
    expect(title.length).toBeGreaterThan(30);
    expect(title.length).toBeLessThanOrEqual(70);
    const desc = html.match(/<meta name="description" content="([^"]+)">/)![1];
    expect(desc.length).toBeGreaterThanOrEqual(120);
    expect(desc.length).toBeLessThanOrEqual(170);
    expect(html).toContain(`<link rel="canonical" href="${SITE}/${page}">`);
    expect(html).not.toContain('<script type="module"');
    expect(visibleText(html).split(' ').length).toBeGreaterThan(300);
  });

  it('JSON-LD parses and its FAQ is shown on the page', () => {
    const ld = jsonLd(html);
    expect(ld).toHaveLength(1);
    const text = visibleText(html);
    for (const q of faqOf(ld)) {
      expect(text).toContain(q.name);
      expect(text).toContain(q.acceptedAnswer.text);
    }
  });
});
