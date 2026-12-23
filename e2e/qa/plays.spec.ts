/** Play counter on the hub and on each game page (qa/test-cases.md: UX-29). */
import { expect, test, type Page } from '@playwright/test';
import { deviceById, openApp } from './fixtures';

const countOn = async (page: Page) =>
  Number(await page.getByTestId('play-count').getAttribute('data-count'));
/** the numbers are read when a page opens: open it again to see new plays */
const freshCount = async (page: Page, path: string) => {
  await page.goto('about:blank');
  await page.goto(path);
  await page.getByTestId('play-count').waitFor({ timeout: 10_000 });
  return countOn(page);
};

test('[UX-29] starting a game adds one play; the hub shows all games together', async ({
  browser,
}) => {
  const { page, errors } = await openApp(browser);
  await page.goto('/#/caro');
  await expect(page.getByTestId('play-count'), '[UX-29] no counter on the game page').toBeVisible({
    timeout: 15_000,
  });
  const caro = await countOn(page);
  await page.goto('/');
  await expect(page.getByTestId('play-count')).toBeVisible({ timeout: 15_000 });
  const total = await countOn(page);
  expect(total).toBeGreaterThanOrEqual(caro);

  // one game on this device, then a new round: two plays
  await page.goto('/#/caro/play?mode=local&size=3');
  for (const i of [0, 3, 1, 4, 2]) await page.getByTestId(`cell-${i}`).click();
  await page.getByTestId('play-again').click();
  // a play is sent a moment after the round starts (a real round lasts much longer)
  await page.waitForTimeout(1500);
  await expect
    .poll(() => freshCount(page, '/#/caro'), {
      message: '[UX-29] caro plays not counted',
      timeout: 20_000,
    })
    .toBeGreaterThanOrEqual(caro + 2); // other tests running at the same time add plays too
  await expect(page.getByTestId('play-count')).toContainText('lượt chơi');
  await expect
    .poll(() => freshCount(page, '/'), { timeout: 20_000 })
    .toBeGreaterThanOrEqual(total + 2);
  expect(errors, '[UX-29] errors').toEqual([]);
});

test('[UX-29] offline: no counter and no errors from it', async ({ browser }) => {
  const { page, errors, ctx } = await openApp(browser);
  await page.goto('/');
  await page.getByTestId('play-count').waitFor({ timeout: 15_000 });
  // the playable games are downloaded in the background soon after the app opens
  await page.waitForFunction(
    () => (window as unknown as { __fgGamesReady?: boolean }).__fgGamesReady === true,
    undefined,
    { timeout: 30_000 },
  );
  await ctx.setOffline(true);
  // a game started offline is simply not counted
  await page.getByTestId('game-caro').click();
  await page.getByTestId('mode-local').click();
  await page.getByTestId('size-3').click();
  await page.getByTestId('cell-4').click();
  await page.waitForTimeout(1000);
  expect(
    errors.filter((e) => /stats\/plays|\[plays\]/.test(e)),
    '[UX-29] counter errors offline',
  ).toEqual([]);
  await ctx.setOffline(false);
});

test("[UX-29] the home screen shows today's plays, not visits", async ({ browser }) => {
  const { page, errors } = await openApp(browser);
  await page.goto('/#/caro/play?mode=local&size=3');
  await page.getByTestId('cell-4').click();
  await page.waitForTimeout(1500); // a play is sent a moment after the round starts
  await page.goto('about:blank');
  await page.goto('/');
  const today = page.getByTestId('today-play-count');
  await expect(today, '[UX-29] no plays-today line on the hub').toBeVisible({ timeout: 15_000 });
  await expect(today).toContainText('Hôm nay');
  expect(Number(await today.getAttribute('data-count'))).toBeGreaterThanOrEqual(1);
  await expect(page.getByTestId('play-count')).toBeVisible();
  await expect(page.getByText('lượt truy cập')).toHaveCount(0);
  expect(errors.filter((e) => /stats\/|\[plays\]|\[visits\]/.test(e))).toEqual([]);
});

for (const id of ['D2', 'D8'] as const) {
  test(`[UX-29] total plays and plays today never overlap (${id})`, async ({ browser }) => {
    const { page } = await openApp(browser, { device: deviceById(id) });
    await page.goto('/#/caro/play?mode=local&size=3');
    await page.getByTestId('cell-4').click();
    await page.waitForTimeout(1500); // a play is sent a moment after the round starts
    await page.goto('about:blank');
    await page.goto('/');
    const total = page.getByTestId('play-count');
    const today = page.getByTestId('today-play-count');
    await expect(today).toBeVisible({ timeout: 15_000 });
    await expect(total).toBeVisible();
    const a = (await total.boundingBox())!;
    const b = (await today.boundingBox())!;
    const apart =
      a.x + a.width <= b.x ||
      b.x + b.width <= a.x ||
      a.y + a.height <= b.y ||
      b.y + b.height <= a.y;
    expect(apart, `[UX-29] the two counters overlap on ${id}`).toBe(true);
  });
}

test('[UX-29] a game of Đố dân gian alone adds one play', async ({ browser }) => {
  const { page, errors } = await openApp(browser);
  const before = await freshCount(page, '/#/caudo');
  await page.getByTestId('mode-solo').click();
  await page.getByTestId('cd-count-5').click();
  await page.getByTestId('cd-cat-dong_vat').click();
  await expect(page.getByTestId('cd-progress')).toHaveText(/1\/5/, { timeout: 15_000 });
  await page.waitForTimeout(1500); // a play is sent a moment after the round starts
  await expect
    .poll(() => freshCount(page, '/#/caudo'), {
      message: '[UX-29] caudo play not counted',
      timeout: 20_000,
    })
    .toBeGreaterThanOrEqual(before + 1); // other tests running at the same time add plays too
  expect(errors, '[UX-29] errors').toEqual([]);
});

test('[UX-31] a link with ?ref= counts its label once per tab; a bad label counts nothing', async ({
  browser,
}) => {
  const { page, errors } = await openApp(browser);
  const label = `qa-${Date.now().toString(36)}`;
  // the emulator's owner token reads what the rules keep private
  const refs = async () =>
    (await (
      await fetch('http://127.0.0.1:9000/stats/refs.json?ns=demo-familygame-default-rtdb', {
        headers: { Authorization: 'Bearer owner' },
      })
    ).json()) as Record<string, number> | null;
  await page.goto(`/?ref=${label}`);
  await expect.poll(async () => (await refs())?.[label], { timeout: 20_000 }).toBe(1);
  await page.reload(); // same tab: not counted again
  await page.waitForTimeout(5000);
  expect((await refs())?.[label]).toBe(1);
  // not a short slug: nothing is sent
  await page.goto('about:blank');
  await page.goto('/?ref=Bad_Label!');
  await page.waitForTimeout(5000);
  expect(Object.keys((await refs()) ?? {}).filter((k) => !k.startsWith('qa-'))).toEqual([]);
  expect(errors.filter((e) => /stats\/|\[visits\]/.test(e))).toEqual([]);
});
