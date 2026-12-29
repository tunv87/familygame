/** QA review fixes, third group (qa/test-cases.md: UX-59, UX-60). */
import { expect, test } from '@playwright/test';
import { createRoomAs, joinAs, openApp, readyUp } from './fixtures';

const PHONE = { id: 'P', name: 'p375', width: 375, height: 812, mobile: true } as never;

for (const leaver of ['guest', 'host'] as const)
  test(`[UX-59] Tìm số online: when the ${leaver} leaves, the other still sees their score`, async ({
    browser,
  }) => {
    test.setTimeout(120_000);
    const a = await openApp(browser, { device: PHONE, name: 'Bà' });
    const b = await openApp(browser, { device: PHONE, name: 'Cháu' });
    await a.page.goto('/#/numbers');
    await a.page.getByTestId('mode-online').click();
    await a.page.getByTestId('level-easy').click();
    const code = await createRoomAs(a.page, 'Bà');
    await joinAs(b.page, code, 'Cháu');
    await readyUp(a.page, b.page);
    await expect(a.page.getByTestId('numbers-board')).toBeVisible({ timeout: 15_000 });
    await expect(a.page.getByTestId('countdown')).toBeHidden({ timeout: 10_000 });
    await expect(b.page.getByTestId('countdown')).toBeHidden({ timeout: 10_000 });
    // B finds 1, A finds 2, B finds 3: B has 2 points, A has 1
    await b.page.getByTestId('num-1').click();
    await expect(a.page.getByTestId('target')).toContainText('2');
    await a.page.getByTestId('num-2').click();
    await expect(b.page.getByTestId('target')).toContainText('3');
    await b.page.getByTestId('num-3').click();
    await expect(a.page.getByTestId('opp-score')).toHaveText('2');
    await expect(b.page.getByTestId('opp-score')).toHaveText('1');
    const [out, stay] = leaver === 'guest' ? [b, a] : [a, b];
    const gone = leaver === 'guest' ? 'Cháu' : 'Bà';
    await out.page.getByTestId('exit').click();
    await out.page.getByTestId('confirm-exit').click();
    await expect(stay.page.getByText(`${gone} đã rời phòng`)).toBeVisible({ timeout: 15_000 });
    const shown = leaver === 'guest' ? '2' : '1';
    await expect(stay.page.getByTestId('opp-score'), '[UX-59] leaver score reset').toHaveText(
      shown,
    );
    // a reload after the other left: the room no longer lists them, the score must stay
    await stay.page.reload();
    await expect(stay.page.getByTestId('opp-score'), '[UX-59] score lost on reload').toHaveText(
      shown,
    );
  });

test('[UX-60] Cờ cá ngựa online: long names are readable on a phone', async ({ browser }) => {
  test.setTimeout(120_000);
  const a = await openApp(browser, { device: PHONE, name: 'Máy của Bé Na' });
  const b = await openApp(browser, { device: PHONE, name: 'Máy của Bà Nội' });
  await a.page.goto('/#/cangua');
  await a.page.getByTestId('mode-online').click();
  const code = await createRoomAs(a.page, 'Máy của Bé Na');
  await joinAs(b.page, code, 'Máy của Bà Nội');
  await readyUp(b.page);
  await a.page.getByTestId('start-game').click();
  await a.page.getByTestId('cn-board').waitFor();
  for (const name of await a.page.locator('.cn-players .name').all()) {
    const w = await name.evaluate((e) => e.clientWidth);
    expect(w, '[UX-60] name squeezed').toBeGreaterThan(90);
  }
  const bad = await a.page.evaluate(
    () =>
      [...document.querySelectorAll<HTMLElement>('.cn-players .player')].filter(
        (c) => c.scrollWidth > c.clientWidth + 1,
      ).length,
  );
  expect(bad, 'chip overflows').toBe(0);
});
