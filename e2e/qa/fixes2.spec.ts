/** QA review fixes, second group (qa/test-cases.md: UX-51 … UX-58). */
import { expect, test, type Page } from '@playwright/test';
import { createRoomAs, openApp } from './fixtures';

const PHONE = { id: 'P', name: 'p375', width: 375, height: 812, mobile: true } as never;
const LAPTOP = { id: 'L', name: 'l1280', width: 1280, height: 712, mobile: false } as never;

/** true if any visible text element sticks out of the screen or its own card */
async function overflowing(page: Page, selector: string) {
  return page.evaluate((sel) => {
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>(sel)) {
      const r = el.getBoundingClientRect();
      if (r.width && el.scrollWidth > el.clientWidth + 1)
        bad.push(`${el.className}: ${el.textContent}`);
      if (r.right > window.innerWidth + 1) bad.push(`off screen: ${el.className}`);
    }
    return bad;
  }, selector);
}

test('[UX-51] Cờ cá ngựa desktop: the home count stays inside its card', async ({ browser }) => {
  const { page } = await openApp(browser, { device: LAPTOP, name: 'An' });
  await page.goto('/#/cangua/play?mode=solo&bots=3');
  await page.waitForTimeout(600);
  const out = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.cn-players .player')].flatMap((card) => {
      const c = card.getBoundingClientRect();
      return [...card.querySelectorAll<HTMLElement>('.player-note, .name')]
        .filter((e) => e.getBoundingClientRect().right > c.right + 1)
        .map((e) => e.textContent);
    }),
  );
  expect(out, '[UX-51] text sticks out of the player card').toEqual([]);
});

test('[UX-52] Tìm số solo: back arrow, help button, full time pill', async ({ browser }) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/numbers/play?mode=practice&level=easy');
  await expect(page.getByTestId('exit')).toHaveAttribute('aria-label', 'Quay lại');
  await page.getByTestId('help').click();
  await expect(page.getByTestId('help-rules')).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await overflowing(page, '.mini-name, .mini-score')).toEqual([]);
});

test('[UX-53] Đố dân gian: help while playing; panel fits 1280×712', async ({ browser }) => {
  const { page } = await openApp(browser, { device: LAPTOP, name: 'An' });
  await page.goto('/#/caudo/play?mode=solo&n=5');
  await expect(page.getByTestId('help')).toBeVisible();
  await page.getByTestId('cd-show').click();
  await page.waitForTimeout(500);
  const side = await page.locator('.cd-side').evaluate((e) => e.scrollHeight - e.clientHeight);
  expect(side, '[UX-53] right column scrolls').toBeLessThanOrEqual(1);
});

test('[UX-54] Cờ ca rô 15×15 on a phone: zoom button above the board, label changes', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/caro/play?mode=solo&size=15&level=easy');
  const zoom = page.getByTestId('caro-zoom');
  const z = (await zoom.boundingBox())!;
  const b = (await page.getByTestId('caro-board').boundingBox())!;
  expect(z.y + z.height, '[UX-54] button on the board').toBeLessThanOrEqual(b.y + 1);
  await expect(zoom).toHaveAttribute('aria-label', 'Phóng to bàn cờ');
  await zoom.click();
  await expect(zoom).toHaveAttribute('aria-label', 'Thu nhỏ bàn cờ');
});

test('[UX-55] room code, QR and hint share one card', async ({ browser }) => {
  const a = await openApp(browser, { device: PHONE, name: 'An' });
  await a.page.goto('/#/caro');
  await a.page.getByTestId('mode-online').click();
  await a.page.getByTestId('size-3').click();
  await createRoomAs(a.page, 'An');
  const card = a.page.locator('.room-card');
  await expect(card.getByTestId('room-code')).toBeVisible();
  await expect(card.getByTestId('room-qr')).toBeVisible();
  await expect(card).toContainText('Quét bằng camera');
});

test('[UX-56] Ô ăn quan: a new game names who goes first', async ({ browser }) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/oanquan/play?mode=solo&level=easy');
  await page
    .getByText(/Ván mới/)
    .first()
    .click();
  await expect(page.getByTestId('oaq-message')).toContainText('đi trước');
});

test('[UX-57] caudo story has a title; About links to support; support page', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: LAPTOP, name: 'An' });
  await page.goto('/#/caudo');
  for (const h of await page.locator('.poster-story h3').all())
    expect((await h.textContent())?.trim()).not.toBe('');
  await page.goto('/#/about');
  await expect(page.locator('.about-text a[href$="support.html"]').first()).toBeVisible();
  const html = await (await page.request.get('/support.html')).text();
  expect(html).toContain('<title>Hỗ trợ – Trò chơi gia đình</title>');
  expect(html).not.toContain('sắp có');
});

test('[UX-58] Cờ ca rô rules say 5 in a row and no blocked ends', async ({ browser }) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/caro/play?mode=solo&size=15&level=easy');
  await page.getByTestId('help').click();
  await expect(page.getByTestId('help-rules')).toContainText('không cần chặn hai đầu');
});
