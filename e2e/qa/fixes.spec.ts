/** QA review fixes (qa/test-cases.md: UX-40 … UX-52). */
import { expect, test, type Page } from '@playwright/test';
import { createRoomAs, deviceById, openApp, pickField } from './fixtures';

async function answerWithHint(page: Page) {
  await page.getByTestId('nt-hint').click();
  await expect(page.getByTestId('nt-input')).not.toHaveValue('');
  const word = await page.getByTestId('nt-input').inputValue();
  await page.getByTestId('nt-input').fill(word);
  await page.getByTestId('nt-go').click();
}

const dailyRecord = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('fg:daily') ?? '{}').noitu ?? null);

test('[UX-40] Nối từ: the clock starts only after the word list is loaded', async ({ browser }) => {
  const { page } = await openApp(browser);
  // hold the big word list back for 4 s
  await page.route(/words.*\.js/, async (route) => {
    await new Promise((r) => setTimeout(r, 4000));
    await route.continue();
  });
  await page.goto('/#/noitu/play?mode=daily');
  await expect(page.getByTestId('nt-loading')).toBeVisible();
  await page.getByTestId('nt-input').waitFor({ timeout: 20_000 });
  const seconds = Number(
    ((await page.getByTestId('nt-timer').textContent()) ?? '').replace(/\D/g, ''),
  );
  expect(seconds, '[UX-40] clock ran while loading').toBeGreaterThanOrEqual(44);
});

test('[UX-41] Nối từ: changing ?mode starts a fresh game', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/noitu/play?mode=solo&level=easy');
  await page.getByTestId('nt-input').waitFor({ timeout: 15_000 });
  await answerWithHint(page);
  await expect(page.getByTestId('nt-word-1')).toBeVisible();
  await page.evaluate(() => (location.hash = '#/noitu/play?mode=daily'));
  await page.getByTestId('nt-input').waitFor();
  await expect(page.getByTestId('nt-word-1'), '[UX-41] old game kept').toHaveCount(0);
});

test('[UX-42] Nối từ daily: giving up with no word is not an attempt', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/noitu/play?mode=daily');
  await page.getByTestId('nt-input').waitFor({ timeout: 15_000 });
  await page.getByTestId('nt-giveup').click();
  await expect(page.getByTestId('final-score')).toBeVisible();
  expect(await dailyRecord(page), '[UX-42] counted with 0 words').toBeNull();
  await page.getByTestId('play-again').click();
  await page.getByTestId('nt-input').waitFor();
  await answerWithHint(page);
  await expect(page.getByTestId('nt-word-1')).toBeVisible();
  await page.getByTestId('nt-giveup').click();
  await expect(page.getByTestId('final-score')).toBeVisible();
  expect((await dailyRecord(page))?.streak, '[UX-42] not counted with a word').toBe(1);
});

test('[UX-43] Cờ cá ngựa: speed toggle is remembered and the dice tumble', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/cangua/play?mode=solo&bots=3');
  await expect(page.getByTestId('cn-speed')).toContainText('x1');
  await page.getByTestId('cn-speed').click();
  await expect(page.getByTestId('cn-speed')).toContainText('x2');
  await page.reload();
  await expect(page.getByTestId('cn-speed'), '[UX-43] speed not saved').toContainText('x2');
  // while rolling the dice show pips (not blank)
  await page.getByTestId('cn-roll').click();
  const pips = await page.locator('.cn-die.rolling .cn-pip').count();
  expect(pips, '[UX-43] blank dice while rolling').toBeGreaterThan(0);
  await expect(page.getByTestId('home-0')).toContainText('0/4');
});

test('[UX-44] Ô ăn quan: the exit dialog covers the whole screen', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/oanquan');
  await page.getByTestId('mode-solo').click();
  await page.getByTestId('level-hard').click();
  await pickField(page, 3);
  await page.getByTestId('dir-left').click();
  await page.getByRole('button', { name: 'Quay lại' }).click();
  await expect(page.getByTestId('keep-playing')).toBeVisible();
  const box = await page.locator('.modal-backdrop').evaluate((e) => {
    const b = e.getBoundingClientRect();
    return { w: b.width / innerWidth, h: b.height / innerHeight, parent: e.parentElement?.tagName };
  });
  expect(box.parent, '[UX-44] not in body').toBe('BODY');
  expect(box.w).toBeGreaterThan(0.99);
  expect(box.h).toBeGreaterThan(0.99);
});

test('[UX-45] a new page starts at the top', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/');
  await page.evaluate(() => window.scrollTo(0, 400));
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await page.getByTestId('game-caro').click();
  await expect(page.getByTestId('mode-solo')).toBeVisible();
  expect(await page.evaluate(() => scrollY), '[UX-45] not at the top').toBe(0);
});

test('[UX-46] Đố dân gian: the last answer is shown before the result', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/caudo');
  await page.getByTestId('mode-solo').click();
  await page.getByTestId('cd-count-5').click();
  await page.getByTestId('cd-cat-all').click();
  await expect(page.getByTestId('cd-input')).toBeVisible({ timeout: 15_000 });
  for (let q = 0; q < 4; q++) {
    await page.getByTestId('cd-show').click();
    await page.getByTestId('cd-next').click();
  }
  await page.getByTestId('cd-show').click();
  await expect(page.getByTestId('cd-reveal'), '[UX-46] no answer card').toBeVisible();
  await expect(page.getByTestId('final-score')).toHaveCount(0);
  await page.getByTestId('cd-next').click();
  await expect(page.getByTestId('cd-final')).toBeVisible();
});

test('[UX-47] leaving an online room goes back to the game, not home', async ({ browser }) => {
  const a = await openApp(browser, { name: 'An' });
  await a.page.goto('/#/noitu');
  await a.page.getByTestId('mode-online').click();
  await createRoomAs(a.page, 'An');
  await a.page.getByRole('button', { name: 'Quay lại' }).click();
  await expect(a.page, '[UX-47] went home').toHaveURL(/#\/noitu$/);
});

test('[UX-48] family: the add-person dialog has a cancel button', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/#/family');
  await page.getByRole('button', { name: /Thêm người/ }).click();
  await expect(page.getByTestId('member-name')).toBeVisible();
  await page.getByTestId('member-cancel').click();
  await expect(page.getByTestId('member-name')).toHaveCount(0);
});

test('[UX-49] Đố dân gian is not labelled "with computer"', async ({ browser }) => {
  const { page } = await openApp(browser, { device: deviceById('D8') });
  await page.goto('/#/caudo');
  const chips = await page.locator('.mode-chips').first().textContent();
  expect(chips, '[UX-49] wrong badge').not.toContain('Với máy');
  expect(chips).toContain('Luyện tập');
});

test('[UX-50] microcopy: room code hint, no "coming soon" contacts', async ({ browser }) => {
  const { page } = await openApp(browser);
  await page.goto('/');
  await expect(page.getByText('Nhập mã phòng 4 số').first()).toBeVisible();
  await page.getByTestId('feedback-open').click();
  await expect(page.getByTestId('feedback-modal')).not.toContainText('Sắp có');
  await page.keyboard.press('Escape');
});
