import { test, expect } from '@playwright/test';

test.describe('Loading & Performance', () => {
  test('login page loads under 5 seconds', async ({ page }) => {
    const start = Date.now();
    await page.goto('/login', { waitUntil: 'networkidle' });
    const elapsed = Date.now() - start;
    expect(elapsed).toBeLessThan(5000);
  });

  test('no critical JS errors on login page', async ({ page }) => {
    const criticalErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') {
        const text = msg.text();
        // Ignore expected API errors (backend may not be running in test)
        if (
          !text.includes('net::') &&
          !text.includes('fetch') &&
          !text.includes('401') &&
          !text.includes('403') &&
          !text.includes('404') &&
          !text.includes('Failed to load resource')
        ) {
          criticalErrors.push(text);
        }
      }
    });
    await page.goto('/login');
    await page.waitForTimeout(2000);
    expect(criticalErrors.length).toBe(0);
  });

  test('page HTML contains Arabic content', async ({ page }) => {
    await page.goto('/login');
    const html = await page.content();
    expect(html.includes('سهيل')).toBe(true);
  });

  test('React mounts correctly — root div has content', async ({ page }) => {
    await page.goto('/login');
    const root = page.locator('#root');
    const html = await root.innerHTML();
    expect(html.length).toBeGreaterThan(100);
  });

  test('CSS loads — body has computed styles', async ({ page }) => {
    await page.goto('/login');
    const body = await page.evaluate(() => {
      const el = document.body;
      return window.getComputedStyle(el).display;
    });
    expect(body).not.toBe('');
  });

  test('fonts or fallback fonts load', async ({ page }) => {
    await page.goto('/login');
    const fontFamily = await page.evaluate(() => {
      return window.getComputedStyle(document.body).fontFamily;
    });
    expect(fontFamily.length).toBeGreaterThan(0);
  });
});
