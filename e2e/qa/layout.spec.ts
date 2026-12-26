import { expect, test, type Page } from '@playwright/test';
import { createRoomAs, deviceById, evidence, joinAs, openApp, readyUp } from './fixtures';

// [UI-16] Every game, in every mode, must use the computer layout on a computer screen and must
// never overflow sideways on a phone. This catches a screen that a desktop.css rule skipped
// (the Nối từ online bug: an inline style beat the CSS, so the board stayed in a narrow column).

/** Horizontal span of the game content (without top bar and pop-ups), in % of the screen width. */
async function span(page: Page) {
  return page.evaluate(() => {
    const vw = innerWidth;
    const els = [...(document.querySelector('main')?.querySelectorAll('*') ?? [])].filter((e) => {
      const b = e.getBoundingClientRect();
      return (
        b.width > 2 &&
        b.height > 2 &&
        b.width < vw * 0.97 &&
        !e.closest('.topbar, .modal-backdrop, .feedback-fab') &&
        getComputedStyle(e).display !== 'none'
      );
    });
    const rects = els.map((e) => e.getBoundingClientRect());
    return {
      pct: Math.round(
        ((Math.max(...rects.map((r) => r.right)) - Math.min(...rects.map((r) => r.left))) / vw) *
          100,
      ),
      overflowX: document.documentElement.scrollWidth - vw,
    };
  });
}

const SOLO = [
  'caro/play?mode=solo&size=3&level=easy',
  'coganh/play?mode=solo&level=easy',
  'oanquan/play?mode=solo&level=easy',
  'noitu/play?mode=solo&level=easy',
  'numbers/play?mode=bot&level=easy',
  'cangua/play?mode=solo&bots=3',
];

const ONLINE: { game: string; pre?: (p: Page) => Promise<void>; multi?: boolean }[] = [
  { game: 'caro', pre: (p) => p.getByTestId('size-3').click() },
  { game: 'coganh' },
  { game: 'oanquan' },
  { game: 'noitu' },
  { game: 'numbers', pre: (p) => p.getByTestId('level-easy').click() },
  { game: 'cangua', multi: true },
  { game: 'caudo', pre: (p) => p.getByTestId('cd-count-5').click(), multi: true },
];

for (const id of ['D8', 'D9'] as const) {
  const device = deviceById(id);

  test(`[UI-16] solo and two-player screens use the computer layout (${id})`, async ({
    browser,
  }) => {
    const { page } = await openApp(browser, { device, name: 'An' });
    for (const path of SOLO) {
      await page.goto('about:blank');
      await page.goto(`/#/${path}`);
      await page.waitForTimeout(600);
      const m = await span(page);
      // numbers fills the whole screen by design; the others keep a side column, so ≥ 40% is enough
      expect(m.overflowX, `[UI-16] ${id} ${path} overflows sideways`).toBeLessThanOrEqual(0);
      expect(m.pct, `[UI-16] ${id} ${path} squeezed into ${m.pct}% of the width`).toBeGreaterThan(
        40,
      );
    }
  });

  for (const o of ONLINE) {
    test(`[UI-16] online ${o.game} uses the computer layout (${id})`, async ({ browser }) => {
      test.setTimeout(90_000);
      const a = await openApp(browser, { device, name: 'An' });
      const b = await openApp(browser, { device, name: 'Bình' });
      await a.page.goto(`/#/${o.game}`);
      await a.page.getByTestId('mode-online').click();
      await o.pre?.(a.page);
      const code = await createRoomAs(a.page, 'An');
      await joinAs(b.page, code, 'Bình');
      if (o.multi) {
        await readyUp(b.page);
        await a.page.getByTestId('start-game').click();
      } else {
        await readyUp(a.page, b.page);
      }
      await a.page.waitForTimeout(2500);
      const m = await span(a.page);
      expect(m.overflowX, `[UI-16] ${id} online ${o.game} overflows sideways`).toBeLessThanOrEqual(
        0,
      );
      expect(
        m.pct,
        `[UI-16] ${id} online ${o.game} squeezed into ${m.pct}% of the width`,
      ).toBeGreaterThan(40);
      if (id === 'D8') await evidence(a.page, o.game, id, 'UI-16-online');
      await a.ctx.close();
      await b.ctx.close();
    });
  }
}

// phones: nothing may overflow sideways in any game or mode
for (const id of ['D1', 'D2', 'D5'] as const) {
  test(`[UI-17] no sideways overflow on a phone (${id})`, async ({ browser }) => {
    const { page } = await openApp(browser, { device: deviceById(id), name: 'An' });
    for (const path of [...SOLO, 'caudo', 'settings', 'family']) {
      await page.goto('about:blank');
      await page.goto(`/#/${path}`);
      await page.waitForTimeout(500);
      const m = await span(page);
      expect(m.overflowX, `[UI-17] ${id} ${path} overflows sideways`).toBeLessThanOrEqual(0);
    }
  });
}

// [UI-18] Cờ cá ngựa on a landscape iPad: the right column must be wide enough for the dice panel
test('[UI-18] Cờ cá ngựa side panel is wide enough on an iPad in landscape (D11)', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: deviceById('D11'), name: 'An' });
  await page.goto('/#/cangua/play?mode=solo&bots=1');
  await page.locator('.cn-controls').waitFor();
  const w = await page.locator('.cn-controls').evaluate((e) => e.getBoundingClientRect().width);
  expect(w, '[UI-18] dice panel too narrow').toBeGreaterThanOrEqual(270);
});
