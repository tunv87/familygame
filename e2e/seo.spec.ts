import { expect, test } from '@playwright/test';

test('SEO files and landing pages are served as they are, not as the app', async ({ request }) => {
  for (const path of [
    '/robots.txt',
    '/sitemap.xml',
    '/luat-choi-co-ganh.html',
    '/cach-choi-co-ca-ngua.html',
    '/luat-choi-o-an-quan.html',
    '/tro-choi-dan-gian-gia-dinh.html',
  ]) {
    const res = await request.get(path);
    expect(res.status(), path).toBe(200);
    expect(await res.text(), path).not.toContain('src="/src/main.tsx"');
  }
});

test('the app replaces the static home-page text once it starts', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#seo-content')).toHaveCount(0);
  await expect(page.locator('#root')).not.toBeEmpty();
});

test('a landing page links to the game', async ({ page }) => {
  await page.goto('/luat-choi-co-ganh.html');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Cờ Gánh');
  await page
    .getByRole('link', { name: /Chơi Cờ Gánh ngay/ })
    .first()
    .click();
  await expect(page).toHaveURL(/#\/coganh$/);
  await expect(page.locator('#seo-content')).toHaveCount(0);
});

test('Hỏi đáp is its own screen, opened from Settings', async ({ page }) => {
  await page.goto('/#/settings');
  await page.getByTestId('faq-open').click();
  const faq = page.getByTestId('faq');
  await expect(faq).toContainText('Luật chơi Cờ Gánh cơ bản như thế nào?');
  await expect(faq.getByRole('link', { name: 'Cách chơi Cờ Cá Ngựa' })).toHaveAttribute(
    'href',
    '/cach-choi-co-ca-ngua.html',
  );
});
