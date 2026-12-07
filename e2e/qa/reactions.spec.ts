/** Reactions during an online game (qa/test-cases.md UX-38). */
import { expect, test } from '@playwright/test';
import { createRoomAs, evidence, joinAs, openApp, readyUp } from './fixtures';

test('[UX-38] a player sends a reaction: everyone sees it under that player, briefly', async ({
  browser,
}) => {
  const a = await openApp(browser, { name: 'Ông Nội' });
  const b = await openApp(browser, { name: 'Bé Na' });
  const c = await openApp(browser, { name: 'Chi' });
  await a.page.goto('/#/caro');
  await a.page.getByTestId('mode-online').click();
  await a.page.getByTestId('size-3').click();
  const code = await createRoomAs(a.page, 'Ông Nội');
  await joinAs(b.page, code, 'Bé Na');
  await readyUp(a.page, b.page);
  await a.page.getByTestId('caro-board').waitFor({ timeout: 15_000 });
  await joinAs(c.page, code, 'Chi');
  await c.page.getByTestId('spectating').waitFor({ timeout: 15_000 });
  await expect(c.page.getByTestId('rx-open'), '[UX-38] a spectator can send').toHaveCount(0);

  await a.page.getByTestId('rx-open').click();
  await expect(a.page.getByTestId('rx-tray').locator('button')).toHaveCount(14);
  await a.page.waitForTimeout(400); // let the tray finish opening
  await evidence(a.page, 'online', 'D2', 'UX-38-tray');
  await a.page.getByTestId('rx-haha').click();
  await expect(a.page.getByTestId('rx-tray'), '[UX-38] tray stays open').toHaveCount(0);
  // the friend and the spectator see it under Ông Nội's card
  for (const p of [b.page, c.page]) {
    const bubble = p.locator('.player', { hasText: 'Ông Nội' }).getByTestId('rx-bubble');
    await expect(bubble, '[UX-38] reaction not seen').toHaveAttribute('data-rx', 'haha', {
      timeout: 10_000,
    });
  }
  await b.page.waitForTimeout(700); // the bubble pops in
  await evidence(b.page, 'online', 'D2', 'UX-38-bubble');
  // only for a moment
  await expect(b.page.getByTestId('rx-bubble'), '[UX-38] bubble stays').toHaveCount(0, {
    timeout: 6_000,
  });
  // one at a time: the button rests for a moment after sending
  await expect(a.page.getByTestId('rx-open')).toBeEnabled({ timeout: 5_000 });
  expect([...a.errors, ...b.errors, ...c.errors], '[UX-38] errors').toEqual([]);
  for (const p of [a, b, c]) await p.ctx.close();
});

test('[UX-38] Tìm số online: the 😊 button sits in the score bar and works the same way', async ({
  browser,
}) => {
  const a = await openApp(browser, { name: 'Mẹ' });
  const b = await openApp(browser, { name: 'Con' });
  await a.page.goto('/#/numbers');
  await a.page.getByTestId('mode-online').click();
  await a.page.getByTestId('level-easy').click();
  const code = await createRoomAs(a.page, 'Mẹ');
  await joinAs(b.page, code, 'Con');
  await readyUp(a.page, b.page);
  await a.page.getByTestId('numbers-board').waitFor({ timeout: 15_000 });
  await a.page.getByTestId('rx-open').click();
  await a.page.getByTestId('rx-clap').click();
  await expect(
    b.page.locator('.mini-player', { hasText: 'Mẹ' }).getByTestId('rx-bubble'),
    '[UX-38] Tìm số reaction not seen',
  ).toHaveAttribute('data-rx', 'clap', { timeout: 10_000 });
  await b.page.waitForTimeout(700);
  await evidence(b.page, 'online', 'D2', 'UX-38-numbers');
  expect([...a.errors, ...b.errors], '[UX-38] errors').toEqual([]);
  for (const p of [a, b]) await p.ctx.close();
});

test('[UX-38] playing the computer: the 😊 button is there and the computer answers', async ({
  browser,
}) => {
  const a = await openApp(browser, { name: 'Bé Na' });
  await a.page.setViewportSize({ width: 390, height: 844 });
  for (const path of [
    '/#/cangua/play?mode=solo&bots=3',
    '/#/caro/play?mode=solo&size=3&level=easy',
    '/#/oanquan/play?mode=solo&level=easy',
  ]) {
    await a.page.goto(path);
    await a.page.getByTestId('rx-open').click();
    await a.page.getByTestId('rx-like').click();
    await expect(a.page.getByTestId('rx-bubble'), `[UX-38] ${path}: own bubble`).toHaveCount(1);
    // the computer answers under its own card, a moment later
    await expect(a.page.getByTestId('rx-bubble'), `[UX-38] ${path}: no answer`).toHaveCount(2, {
      timeout: 4_000,
    });
    if (path.includes('cangua')) await evidence(a.page, 'solo', 'D2', 'UX-38-bot');
    await expect(a.page.getByTestId('rx-bubble')).toHaveCount(0, { timeout: 6_000 });
  }
  // two people on one device: no button
  await a.page.goto('/#/caro/play?mode=local&size=3');
  await a.page.getByTestId('status').waitFor();
  await expect(a.page.getByTestId('rx-open')).toHaveCount(0);
  expect(a.errors, '[UX-38] errors').toEqual([]);
  await a.ctx.close();
});
