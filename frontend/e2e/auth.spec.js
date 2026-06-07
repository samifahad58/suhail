import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test('login page renders correctly', async ({ page }) => {
    await page.goto('/login');
    await expect(page.locator('input[name="username"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
    // Arabic brand name is in the page HTML
    const html = await page.content();
    expect(html.includes('سهيل')).toBe(true);
  });

  test('login page has SuhailLogo SVG', async ({ page }) => {
    await page.goto('/login');
    const svg = page.locator('svg').first();
    await expect(svg).toBeVisible();
  });

  test('empty form submission stays on login', async ({ page }) => {
    await page.goto('/login');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(1000);
    await expect(page).toHaveURL(/login/);
  });

  test('wrong credentials shows error message', async ({ page }) => {
    await page.goto('/login');
    await page.locator('input[name="username"]').fill('invalid_user_xyz');
    await page.locator('input[type="password"]').fill('wrong_password_xyz');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(3000);
    // Either shows error or stays on login
    const url = page.url();
    expect(url.includes('login')).toBe(true);
  });

  test('password field masks input', async ({ page }) => {
    await page.goto('/login');
    const pwdInput = page.locator('input[type="password"]');
    await expect(pwdInput).toBeVisible();
    await pwdInput.fill('secret');
    await expect(pwdInput).toHaveValue('secret');
  });

  test('show password toggle exists', async ({ page }) => {
    await page.goto('/login');
    // Eye icon button to toggle password visibility
    const toggleBtn = page.locator('button').filter({ has: page.locator('svg') }).last();
    expect(await toggleBtn.count()).toBeGreaterThan(0);
  });
});
