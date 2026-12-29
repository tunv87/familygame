/** QA review fixes, fourth group (qa/test-cases.md: UX-61 … UX-65). */
import { expect, test, type Page } from '@playwright/test';
import { openApp } from './fixtures';

const PHONE = { id: 'P', name: 'p375', width: 375, height: 812, mobile: true } as never;

async function fakeClipboard(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { __copied: string[] };
    w.__copied = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async (t: string) => void w.__copied.push(t) },
      configurable: true,
    });
  });
}
const copied = (page: Page) =>
  page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);

test('[UX-61] Tìm số daily: the end screen copies a short text with a link', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/numbers/play?mode=daily');
  await expect(page.getByTestId('countdown')).toBeHidden({ timeout: 15_000 });
  await fakeClipboard(page);
  for (let n = 1; n <= 60; n++) {
    if (await page.getByTestId('result-title').isVisible()) break;
    await page
      .getByTestId(`num-${n}`)
      .click({ timeout: 3000 })
      .catch(() => {});
  }
  await expect(page.getByTestId('result-title')).toBeVisible({ timeout: 15_000 });
  await page.getByTestId('share-result').click();
  await expect(page.getByTestId('share-result-done')).toContainText('Đã sao chép');
  const [text] = await copied(page);
  expect(text).toContain('Tìm số hôm nay');
  expect(text).toContain('https://trochoigiadinh.com/#/numbers');
  expect(text).toMatch(/⏱️ [\d.]+ giây · 🔥/);
});

test('[UX-62] Nối từ daily: share button only after a valid word', async ({ browser }) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/noitu/play?mode=daily');
  await page.getByTestId('nt-input').waitFor({ timeout: 15_000 });
  await fakeClipboard(page);
  await page.getByTestId('nt-giveup').click();
  await expect(page.getByTestId('final-score')).toBeVisible();
  await expect(page.getByTestId('share-result'), '[UX-62] shared an empty game').toHaveCount(0);
  await page.getByTestId('play-again').click();
  await page.getByTestId('nt-hint').click();
  const word = await page.getByTestId('nt-input').inputValue();
  await page.getByTestId('nt-input').fill(word);
  await page.getByTestId('nt-go').click();
  await expect(page.getByTestId('nt-word-1')).toBeVisible();
  await page.getByTestId('nt-giveup').click();
  await page.getByTestId('share-result').click();
  const [text] = await copied(page);
  expect(text).toContain('Nối từ hôm nay');
  expect(text).toContain('https://trochoigiadinh.com/#/noitu');
  expect(text, 'spoils the words').not.toContain(word);
});

test('[UX-63] Tìm số solo: the name pill shows a short name in full at 360px', async ({
  browser,
}) => {
  const { page } = await openApp(browser, {
    device: { id: 'S', name: 's360', width: 360, height: 740, mobile: true } as never,
    name: 'Bé Na',
  });
  await page.goto('/#/numbers/play?mode=practice&level=easy');
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.mini-name')]
      .filter((e) => e.scrollWidth > e.clientWidth + 1)
      .map((e) => e.textContent),
  );
  expect(cut, '[UX-63] name cut off').toEqual([]);
  await expect(page.getByTestId('me').or(page.locator('.mini-name').first())).toContainText(
    'Bé Na',
  );
});

test('[UX-64] phone home: quick bar above the fold; feedback button is not floating', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/');
  const bar = page.getByTestId('hub-quick');
  await expect(bar).toBeVisible();
  const box = (await bar.boundingBox())!;
  expect(box.y + box.height, '[UX-64] bar below the fold').toBeLessThan(250);
  await expect(page.getByTestId('hub-quick-profile')).toContainText('Bảng vàng');
  const pos = await page.getByTestId('feedback-open').evaluate((e) => getComputedStyle(e).position);
  expect(pos, '[UX-64] 💬 still floats').not.toBe('fixed');
  await page.getByTestId('hub-quick-join').click();
  await expect(page).toHaveURL(/#\/join/);
});

test('[UX-65] Cờ gánh: tapping a point the piece cannot reach gives a hint', async ({
  browser,
}) => {
  const { page } = await openApp(browser, { device: PHONE, name: 'An' });
  await page.goto('/#/coganh/play?mode=local');
  await page.getByTestId('status').waitFor();
  const blacks = await page.locator('.cg-pt.black').all();
  for (const b of blacks) {
    await b.click();
    if (/selected/.test((await b.getAttribute('class')) ?? '')) break;
  }
  const empties = await page.locator('.cg-pt.empty').all();
  await empties[empties.length - 1].click();
  await expect(page.getByTestId('status')).toContainText('chưa đi được');
});

for (const width of [360, 375]) {
  test(`[UX-66] phone home bar at ${width}px: short name and both buttons in full`, async ({
    browser,
  }) => {
    const { page } = await openApp(browser, {
      device: { id: 'Q', name: `q${width}`, width, height: 740, mobile: true } as never,
      name: 'Bé Na',
    });
    await page.goto('/');
    const cut = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLElement>('.hub-quick .btn, .hub-quick .btn span')]
        .filter((e) => e.scrollWidth > e.clientWidth + 1)
        .map((e) => e.textContent),
    );
    expect(cut, '[UX-66] text cut off').toEqual([]);
    await expect(page.getByTestId('hub-quick-profile')).toContainText('Bé Na');
  });
}
