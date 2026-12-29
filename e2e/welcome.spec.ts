import { devices, expect, test } from '@playwright/test';

test('first launch shows the welcome, applies theme live, and never shows again', async ({
  browser,
}) => {
  // Fresh device: no storage state at all.
  const page = await (
    await browser.newContext({
      ...devices['iPhone 14'],
      locale: 'vi-VN',
      storageState: { cookies: [], origins: [] },
    })
  ).newPage();
  await page.goto('/');
  await expect(page.getByTestId('welcome')).toHaveText('Chào mừng! 👋');
  await page.getByTestId('welcome-theme-cute').click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'cute');
  await page.getByTestId('welcome-name').fill('Bé Na');
  await page.screenshot({ path: 'test-results/screens/welcome.png' });
  await page.getByTestId('welcome-start').click();
  await expect(page.getByTestId('welcome')).toBeHidden();
  await page.reload();
  await expect(page.getByTestId('game-caro')).toBeVisible();
  await expect(page.getByTestId('welcome')).toHaveCount(0);
  // the name is remembered for online play
  await page.goto('/#/settings');
  await expect(page.getByText('Bé Na')).toBeVisible();
});

test('about screen shows the privacy policy in the app language', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByTestId('about').click();
  await expect(page.getByTestId('privacy')).toContainText('Chính sách quyền riêng tư');
  await expect(page.getByTestId('privacy')).toContainText('không theo dõi');
});

test('the public privacy page is served for the store listings', async ({ request }) => {
  const res = await request.get('/privacy.html');
  expect(res.ok()).toBe(true);
  const html = await res.text();
  expect(html).toContain('Chính sách quyền riêng tư');
  expect(html).toContain('Privacy Policy');
});

test('the flag in the top bar switches the language on any screen', async ({ page }) => {
  await page.goto('/#/settings');
  await expect(page.getByTestId('lang-switch')).toHaveAttribute('data-lang', 'vi');
  await expect(page.getByTestId('lang-switch')).toContainText('VI');
  await page.getByTestId('lang-switch').click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await expect(page.getByTestId('lang-switch')).toContainText('EN');
  await page.goto('/');
  await expect(page.getByTestId('game-caro')).toContainText('Gomoku');
  await page.getByTestId('lang-switch').click();
  await expect(page.getByTestId('game-caro')).toContainText('Cờ ca rô');
});

test('the feedback button opens the form and the quick contact links', async ({ page }) => {
  await page.goto('/');
  await page.getByTestId('feedback-open').click();
  await expect(page.getByTestId('feedback-modal')).toContainText('Góp ý');
  // channels without an account yet are hidden, not shown as "coming soon"
  await expect(page.getByTestId('contact-zalo')).toHaveCount(0);
  await expect(page.getByTestId('contact-messenger')).toHaveAttribute(
    'href',
    'https://m.me/trochoigiadinhvn',
  );
  await expect(page.getByTestId('contact-threads')).toHaveCount(0);
});

test('the support page is served for the store listings', async ({ request }) => {
  const res = await request.get('/support.html');
  expect(res.ok()).toBe(true);
  const html = await res.text();
  expect(html).toContain('Hỗ trợ');
  expect(html).not.toContain('github.com');
});

test('a link with ?lang=vi opens in Vietnamese on an English device, and ?lang=en the other way', async ({
  browser,
}) => {
  for (const [locale, lang, title] of [
    ['en-US', 'vi', 'Chào mừng'],
    ['vi-VN', 'en', 'Welcome'],
  ] as const) {
    const ctx = await browser.newContext({
      ...devices['iPhone 14'],
      locale,
      storageState: { cookies: [], origins: [] },
    });
    const page = await ctx.newPage();
    await page.goto(`/?ref=test&lang=${lang}`);
    await expect(page.getByTestId('welcome')).toContainText(title);
    await ctx.close();
  }
});
