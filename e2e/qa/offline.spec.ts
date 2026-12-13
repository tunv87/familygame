/**
 * Losing the connection mid-game, in every online game (CR-20):
 *  1. the player who waits loses the network: they see the offline notice, the other player
 *     moves, and when the network is back the notice goes and the move is there;
 *  2. a player moves while offline: once the network is back the move reaches the other player.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { createRoomAs, joinAs, openApp, pickField, readyUp, type App } from './fixtures';

const OFFLINE_MS = 2500;
const T = { timeout: 20_000 };

// Đố dân gian: the answer of the riddle on screen (the app stores answers encoded)
const raw = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../src/games/caudo/riddles.json'), 'utf8'),
) as { r: [string, string, number, string, string][] };
const answers = new Map(
  raw.r.map((r) => [
    r[3].replace(/\s+/g, ' ').trim(),
    JSON.parse(Buffer.from(r[4], 'base64').toString('utf8'))[0] as string,
  ]),
);
const riddleAnswer = async (p: Page) =>
  answers.get(
    ((await p.getByTestId('cd-question').textContent()) ?? '').replace(/\s+/g, ' ').trim(),
  ) ??
  answers.get(
    ((await p.getByTestId('cd-question').innerText()) ?? '').replace(/\s+/g, ' ').trim(),
  )!;

const yourTurn = (p: Page) => expect(p.getByTestId('status')).toContainText('Đến lượt bạn', T);

async function hintWord(p: Page) {
  await p.getByTestId('nt-hint').click();
  await expect(p.getByTestId('nt-input')).not.toHaveValue('');
  await p.getByTestId('nt-go').click();
}

const diceOf = (p: Page) => p.getByTestId('cn-dice').getAttribute('data-value');

interface Case {
  game: string;
  multi?: boolean;
  setup?: (p: Page) => Promise<void>;
  ready: (a: Page, b: Page) => Promise<void>;
  /** step 1: A moves while B is offline; then check B got it */
  moveA: (a: Page, b: Page) => Promise<void>;
  seenByB: (a: Page, b: Page) => Promise<void>;
  /** before step 2, with everyone online: bring the game to B's turn */
  prepB?: (a: Page, b: Page) => Promise<void>;
  /** step 2: B moves while offline; then check A got it */
  moveB: (a: Page, b: Page) => Promise<void>;
  seenByA: (a: Page, b: Page) => Promise<void>;
}

const cases: Case[] = [
  {
    game: 'caro',
    setup: (p) => p.getByTestId('size-3').click(),
    ready: (a) => yourTurn(a),
    moveA: (a) => a.getByTestId('cell-0').click(),
    seenByB: (_, b) => yourTurn(b),
    moveB: (_, b) => b.getByTestId('cell-4').click(),
    seenByA: (a) => yourTurn(a),
  },
  {
    game: 'coganh',
    ready: (a) => yourTurn(a),
    moveA: async (a) => {
      await a.getByTestId('pt-2').click();
      await a.getByTestId('pt-7').click();
    },
    seenByB: (_, b) => expect(b.getByTestId('status')).toContainText('Bị Mở', T),
    moveB: (_, b) => b.getByTestId('pt-8').click(),
    seenByA: (a) => expect(a.getByTestId('cg-message')).toContainText('Gánh', T),
  },
  {
    game: 'oanquan',
    ready: (a) => yourTurn(a),
    moveA: async (a) => {
      await pickField(a, 1);
      await a.getByTestId('dir-right').click();
    },
    seenByB: (_, b) => yourTurn(b),
    moveB: async (_, b) => {
      await pickField(b, 9);
      await b.getByTestId('dir-left').click();
    },
    seenByA: (a) => yourTurn(a),
  },
  {
    game: 'noitu',
    ready: (a) => yourTurn(a),
    moveA: (a) => hintWord(a),
    seenByB: (_, b) => expect(b.getByTestId('nt-word-1')).toBeVisible(T),
    moveB: (_, b) => hintWord(b),
    seenByA: (a) => expect(a.getByTestId('nt-word-2')).toBeVisible(T),
  },
  {
    game: 'numbers',
    setup: (p) => p.getByTestId('level-easy').click(),
    ready: async (a) => {
      await expect(a.getByTestId('countdown')).toBeHidden(T);
    },
    moveA: (a) => a.getByTestId('num-1').click(),
    seenByB: (_, b) => expect(b.getByTestId('target')).toContainText('2', T),
    moveB: (_, b) => b.getByTestId('num-2').click(),
    seenByA: (a) => expect(a.getByTestId('target')).toContainText('3', T),
  },
  {
    game: 'cangua',
    multi: true,
    ready: (a) => expect(a.getByTestId('cn-roll')).toBeEnabled(T), // the host rolls first
    moveA: (a) => a.getByTestId('cn-roll').click(),
    seenByB: async (a, b) => {
      await expect(async () => expect(await diceOf(a)).not.toBe('')).toPass(T);
      await expect(async () => expect(await diceOf(b)).toBe(await diceOf(a))).toPass(T);
    },
    prepB: async (a, b) => {
      // A plays on (rolls again, moves a horse) until it is B's turn to roll
      for (let i = 0; i < 60; i++) {
        if (await b.getByTestId('cn-roll').isEnabled()) return;
        const roll = a.getByTestId('cn-roll');
        if (await roll.isEnabled()) await roll.click();
        const can = a.locator('.cn-horse.can');
        if (await can.count()) await can.first().dispatchEvent('pointerdown');
        await a.waitForTimeout(400);
      }
      throw new Error("never B's turn");
    },
    moveB: (_, b) => b.getByTestId('cn-roll').click(),
    seenByA: (a, b) =>
      expect(async () => {
        expect(await diceOf(a)).toBe(await diceOf(b));
        expect((await a.getByTestId('cn-roll').isEnabled()) || (await diceOf(a)) !== '').toBe(true);
      }).toPass(T),
  },
  {
    game: 'caudo',
    multi: true,
    setup: async (p) => {
      await p.getByTestId('cd-count-5').click();
      await p.getByTestId('cd-secs-90').click();
    },
    ready: (a) => expect(a.getByTestId('cd-question')).toBeVisible(T),
    moveA: async (a) => {
      await a.getByTestId('cd-input').fill(await riddleAnswer(a));
      await a.getByTestId('cd-go').click();
    },
    seenByB: (_, b) => expect(b.getByTestId('cd-reveal-title')).toContainText('An', T),
    moveB: async (_, b) => {
      await expect(b.getByTestId('cd-progress')).toHaveText(/2\/5/, T);
      await b.getByTestId('cd-input').fill(await riddleAnswer(b));
      await b.getByTestId('cd-go').click();
    },
    seenByA: (a) => expect(a.getByTestId('cd-reveal-title')).toContainText('Bình', T),
  },
];

const ignorable = (e: string) =>
  /ERR_INTERNET_DISCONNECTED|Permissions policy violation: unload is not allowed/.test(e);

async function offlineFor(p: App, during: () => Promise<void>) {
  await p.ctx.setOffline(true);
  await expect(p.page.getByTestId('offline'), 'no offline notice').toBeVisible(T);
  await during();
  await p.page.waitForTimeout(OFFLINE_MS);
  await p.ctx.setOffline(false);
  await expect(p.page.getByTestId('offline'), 'offline notice stays').toBeHidden(T);
}

for (const c of cases) {
  test(`[CR-20] ${c.game}: losing the connection mid-game and getting it back`, async ({
    browser,
  }) => {
    test.setTimeout(150_000);
    const a = await openApp(browser, { name: 'An' });
    const b = await openApp(browser, { name: 'Bình' });
    await a.page.goto(`/#/${c.game}`);
    await a.page.getByTestId('mode-online').click();
    await c.setup?.(a.page);
    const code = await createRoomAs(a.page, 'An');
    await joinAs(b.page, code, 'Bình');
    if (c.multi) {
      await readyUp(b.page);
      await a.page.getByTestId('start-game').click(T);
    } else await readyUp(a.page, b.page);
    await c.ready(a.page, b.page);

    // 1. B waits offline while A moves
    await offlineFor(b, () => c.moveA(a.page, b.page));
    await c.seenByB(a.page, b.page);

    // 2. B moves while offline; the move arrives once B is back
    await c.prepB?.(a.page, b.page);
    await offlineFor(b, () => c.moveB(a.page, b.page));
    await c.seenByA(a.page, b.page);

    const unexpected = [...a.errors, ...b.errors].filter((e) => !ignorable(e));
    expect(unexpected, '[CR-20] errors').toEqual([]);
  });
}

test('[CR-21] the network drops while a game is still downloading: it opens once back online', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const a = await openApp(browser, { name: 'An' });
  const b = await openApp(browser, { name: 'Bình' });
  // Bình's device cannot download the game screen (as if the network were bad from the start)
  const block = /\/games\/numbers\/NumbersOnline/;
  await b.page.route(block, (r) => r.abort('internetdisconnected'));
  await a.page.goto('/#/numbers');
  await a.page.getByTestId('mode-online').click();
  await a.page.getByTestId('level-easy').click();
  const code = await createRoomAs(a.page, 'An');
  await joinAs(b.page, code, 'Bình');
  await readyUp(a.page, b.page);
  await expect(a.page.getByTestId('numbers-board')).toBeVisible(T);
  await b.ctx.setOffline(true);
  await b.page.waitForTimeout(OFFLINE_MS);
  await expect(b.page.getByTestId('game-load-error'), '[CR-21] asks to reload').toHaveCount(0);
  await b.page.unroute(block);
  await b.ctx.setOffline(false);
  await expect(b.page.getByTestId('numbers-board'), '[CR-21] game never opened').toBeVisible(T);
  await expect(b.page.getByTestId('game-load-error')).toHaveCount(0);
});
