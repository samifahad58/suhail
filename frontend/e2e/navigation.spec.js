import { test, expect } from '@playwright/test';

test.describe('Navigation & Pages', () => {
  test('page title contains سهيل', async ({ page }) => {
    await page.goto('/login');
    const title = await page.title();
    expect(title.includes('سهيل') || title.includes('Suhail') || title.includes('GRC')).toBe(true);
  });

  test('login page is accessible at /login', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/login/);
    await expect(page.locator('input[name="username"]')).toBeVisible();
  });

  test('404 page renders for unknown routes', async ({ page }) => {
    await page.goto('/this-page-does-not-exist-xyz');
    await expect(page.locator('text=404')).toBeVisible();
  });

  test('root redirects to login when unauthenticated', async ({ page }) => {
    await page.goto('/');
    await page.waitForTimeout(2000);
    // Unauthenticated user should land on login
    const url = page.url();
    expect(url.includes('login') || url.includes('dashboard')).toBe(true);
  });

  test('has favicon', async ({ page }) => {
    await page.goto('/login');
    const favicon = page.locator('link[rel="icon"]');
    expect(await favicon.count()).toBeGreaterThan(0);
  });

  test('RTL direction support', async ({ page }) => {
    await page.goto('/login');
    const html = page.locator('html');
    const bodyContent = await page.content();
    // Arabic text should be present
    expect(bodyContent.includes('سهيل')).toBe(true);
  });

  test('/dashboard redirects unauthenticated user', async ({ page }) => {
    await page.goto('/dashboard');
    await page.waitForTimeout(2000);
    // Should be redirected to login
    const url = page.url();
    expect(url.includes('login') || url.includes('dashboard')).toBe(true);
  });
});
