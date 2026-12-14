/** Đố dân gian through the real UI: alone, and online for three players. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createRoomAs, evidence, joinAs, openApp, readyUp } from './fixtures';

// the answer of each riddle, found by its question (the app stores the answers encoded)
const raw = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../src/games/caudo/riddles.json'), 'utf8'),
) as { r: [string, string, number, string, string, string, string][] };
const answers = new Map(
  raw.r.map((r) => [r[3], JSON.parse(Buffer.from(r[4], 'base64').toString('utf8'))[0] as string]),
);
const answerOn = async (p: Page) => {
  const q = (await p.getByTestId('cd-question').innerText()).trim();
  const a =
    answers.get(q) ??
    [...answers].find(([k]) => k.replace(/\s+/g, ' ') === q.replace(/\s+/g, ' '))?.[1];
  expect(a, `answer of "${q}"`).toBeTruthy();
  return a!;
};
const noTones = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');

test('[CD-01] alone: wrong then right (no tone marks), hint, show answer, result', async ({
  browser,
}) => {
  const a = await openApp(browser, { name: 'An' });
  const p = a.page;
  await p.goto('/#/caudo');
  await p.getByTestId('mode-solo').click();
  await p.getByTestId('cd-count-5').click();
  await p.getByTestId('cd-cat-dong_vat').click();
  await expect(p.getByTestId('cd-progress')).toHaveText(/1\/5/, { timeout: 15_000 });

  // a wrong answer may be tried again
  await p.getByTestId('cd-input').fill('cái bàn là');
  await p.getByTestId('cd-go').click();
  await expect(p.getByTestId('cd-error')).not.toBeEmpty();
  await p.getByTestId('cd-hint').click();
  await expect(p.getByTestId('cd-hint-text')).toBeVisible();
  await p.getByTestId('cd-input').fill(noTones(await answerOn(p)).toUpperCase());
  await p.getByTestId('cd-go').click();
  await expect(p.getByTestId('cd-reveal')).toHaveClass(/good/);
  await expect(p.getByTestId('cd-score')).toContainText('1');
  await evidence(p, 'caudo', 'D2', 'CD-01-right');
  await p.getByTestId('cd-next').click();

  // give up on the second, answer the rest
  await p.getByTestId('cd-show').click();
  await expect(p.getByTestId('cd-reveal')).not.toHaveClass(/good/);
  await p.getByTestId('cd-next').click();
  for (let i = 3; i <= 5; i++) {
    await expect(p.getByTestId('cd-progress')).toHaveText(new RegExp(`${i}/5`));
    await p.getByTestId('cd-input').fill(await answerOn(p));
    await p.getByTestId('cd-go').click();
    await p.getByTestId('cd-next').click();
  }
  await expect(p.getByTestId('result-title')).toContainText('4/5');
  await p.getByTestId('play-again').click();
  await expect(p.getByTestId('cd-progress')).toHaveText(/1\/5/);
  await expect(p.getByTestId('cd-score')).toContainText('0');
});

test('[CD-02] online, three players: first right answer scores, time up, winner', async ({
  browser,
}) => {
  test.setTimeout(180_000);
  const a = await openApp(browser, { name: 'An' });
  const b = await openApp(browser, { name: 'Bình' });
  const c = await openApp(browser, { name: 'Chi' });
  await a.page.goto('/#/caudo');
  await a.page.getByTestId('mode-online').click();
  await a.page.getByTestId('cd-count-5').click();
  await a.page.getByTestId('cd-secs-30').click();
  const code = await createRoomAs(a.page, 'An');
  await joinAs(b.page, code, 'Bình');
  await joinAs(c.page, code, 'Chi');
  await readyUp(b.page, c.page);
  await a.page.getByTestId('start-game').click();
  const pages = [a.page, b.page, c.page];
  for (const p of pages)
    await expect(p.getByTestId('cd-progress')).toHaveText(/1\/5/, { timeout: 15_000 });
  // everyone sees the same riddle
  const q1 = (await a.page.getByTestId('cd-question').textContent()) ?? '';
  for (const p of [b.page, c.page]) await expect(p.getByTestId('cd-question')).toHaveText(q1);

  // An is wrong, Bình right: Bình scores, everyone sees the answer
  await a.page.getByTestId('cd-input').fill('cái bàn là');
  await a.page.getByTestId('cd-go').click();
  await expect(a.page.getByTestId('cd-error')).not.toBeEmpty();
  await b.page.getByTestId('cd-input').fill(await answerOn(b.page));
  await b.page.getByTestId('cd-go').click();
  for (const p of pages) await expect(p.getByTestId('cd-reveal')).toBeVisible();
  await expect(a.page.getByTestId('cd-reveal-title')).toContainText('Bình');
  await evidence(a.page, 'caudo', 'D2', 'CD-02-reveal');

  // riddle 2: nobody answers, the clock runs out
  for (const p of pages)
    await expect(p.getByTestId('cd-progress')).toHaveText(/2\/5/, { timeout: 15_000 });
  await expect(c.page.getByTestId('cd-reveal-title')).toContainText(/Hết giờ/, { timeout: 40_000 });

  // riddles 3–5: Chi answers all three and wins 3–1
  for (let i = 3; i <= 5; i++) {
    await expect(c.page.getByTestId('cd-progress')).toHaveText(new RegExp(`${i}/5`), {
      timeout: 15_000,
    });
    await c.page.getByTestId('cd-input').fill(await answerOn(c.page));
    await c.page.getByTestId('cd-go').click();
    await expect(c.page.getByTestId('cd-reveal')).toBeVisible();
  }
  for (const p of pages)
    await expect(p.getByTestId('result-title')).toBeVisible({ timeout: 20_000 });
  await expect(c.page.getByTestId('result-title')).toHaveText(/thắng/i);
  await expect(a.page.getByTestId('result-title')).toContainText('Chi');
  await expect(a.page.getByTestId('cd-ranking')).toContainText('Chi: 3');
  await evidence(a.page, 'caudo', 'D2', 'CD-02-result');

  // rematch: a new game with new riddles
  for (const p of pages) await p.getByTestId('play-again').click();
  for (const p of pages)
    await expect(p.getByTestId('cd-progress')).toHaveText(/1\/5/, { timeout: 15_000 });
});
