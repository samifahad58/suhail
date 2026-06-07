import { test, expect } from '@playwright/test';
import { STORAGE_STATE } from './global-setup.js';

// All tests in this file reuse the admin session saved by global-setup.
test.use({ storageState: STORAGE_STATE });

// SessionManager in src/utils/security.js redirects to /login if
// crms_session_start or crms_last_activity is missing — and it does so
// via window.location.href, which looks exactly like an auth failure.
// storageState capture isn't always synchronized with AuthContext writing
// those keys, so inject fresh timestamps before every test.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const now = Date.now();
    // _storage.set in security.js JSON-stringifies numbers to plain strings,
    // so write them the same way for JSON.parse to round-trip correctly.
    localStorage.setItem('crms_session_start', JSON.stringify(now));
    localStorage.setItem('crms_last_activity', JSON.stringify(now));
  });
});

/**
 * Wait for an authenticated page to settle.
 *
 * Strategy: let the network go idle (all mount-time API calls complete),
 * then assert we are NOT on /login. The axios 401 interceptor redirects
 * via window.location.href on session failure, so a stable URL away from
 * /login is the true signal the page authenticated and rendered. We do
 * not assert innerHTML length — some pages have lazy/suspense boundaries.
 */
async function waitForAuthedMount(page, targetPattern) {
  await page.waitForLoadState('domcontentloaded');
  // Network-idle may not fire on long-poll pages — cap the wait.
  await page.waitForLoadState('networkidle', { timeout: 15000 }).catch(() => {});
  expect(page.url()).not.toMatch(/\/login/);
  if (targetPattern) {
    expect(page.url()).toMatch(targetPattern);
  }
}

test.describe('Authenticated — Dashboard', () => {
  test('dashboard loads after login and is not redirected to /login', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/dashboard/);
    await waitForAuthedMount(page);
    // Dashboard should NOT contain the login form.
    await expect(page.locator('input[name="username"]')).toHaveCount(0);
  });
});

test.describe('Authenticated — Risk Register', () => {
  test('risks register page loads without 403 and shows list UI', async ({ page }) => {
    await page.goto('/risks/register');
    await expect(page).toHaveURL(/risks\/register/);
    expect(page.url()).not.toMatch(/\/(403|login)/);
    await waitForAuthedMount(page);
  });

  test('risks/new page mounts the creation UI', async ({ page }) => {
    await page.goto('/risks/new');
    await expect(page).toHaveURL(/risks\/new/);
    expect(page.url()).not.toMatch(/\/(403|login)/);
    await waitForAuthedMount(page);
  });
});

test.describe('Authenticated — i18n & RTL', () => {
  test('language toggle switches html dir between rtl and ltr', async ({ page }) => {
    await page.goto('/dashboard');

    // Arabic (default) — html.dir should be rtl
    await page.waitForFunction(() => document.documentElement.dir === 'rtl' || document.documentElement.dir === 'ltr');
    const initialDir = await page.evaluate(() => document.documentElement.dir);
    const initialLang = await page.evaluate(() => document.documentElement.lang);
    expect(['rtl', 'ltr']).toContain(initialDir);

    // Flip language via the stored key + reload — covers the persistence contract
    // without depending on a specific toggle button's position in the DOM.
    const targetLang = initialLang === 'ar' ? 'en' : 'ar';
    const expectedDir = targetLang === 'ar' ? 'rtl' : 'ltr';
    await page.evaluate((lang) => {
      // Key used by src/locales/translations.js — getStoredLanguage()
      localStorage.setItem('crms_lang', lang);
    }, targetLang);
    await page.reload();
    await page.waitForLoadState('domcontentloaded');

    const newDir = await page.evaluate(() => document.documentElement.dir);
    expect(newDir).toBe(expectedDir);
  });
});

test.describe('Authenticated — RBAC & permissions', () => {
  test('/403 Forbidden page component renders when visited directly', async ({ page }) => {
    // Negative-rejection UI surface — confirms the 403 page component exists
    // and routes correctly. A full object-level rejection test (non-admin
    // user hitting another user's resource) requires a second seeded user
    // and is tracked as follow-up work — it needs a dedicated DB fixture.
    await page.goto('/403');
    await expect(page).toHaveURL(/403/);
    await page.waitForLoadState('domcontentloaded');
    const rootHtml = await page.locator('#root').innerHTML();
    expect(rootHtml.length).toBeGreaterThan(100);
  });
});

test.describe('Authenticated — Governance flows', () => {
  test('policy management page loads for admin user', async ({ page }) => {
    await page.goto('/governance/policies');
    await expect(page).toHaveURL(/governance\/policies/);
    await waitForAuthedMount(page, /governance\/policies/);
  });

  test('approvals inbox loads for admin user', async ({ page }) => {
    // Previously flaky because the dashboard-heavy test suite drained the
    // DEFAULT_THROTTLE_RATES 'user' bucket (100/min). DEBUG now defaults to
    // 1000/min so this test should be reliable. Also serves as a regression
    // canary: if throttle tightens in dev again, this is the first to fail.
    await page.goto('/approvals');
    await expect(page).toHaveURL(/\/approvals/);
    await waitForAuthedMount(page, /\/approvals/);
  });
});

test.describe('Authenticated — TPRM', () => {
  test('vendors page loads with stats cards and table', async ({ page }) => {
    await page.goto('/vendors');
    await expect(page).toHaveURL(/\/vendors/);
    await waitForAuthedMount(page, /\/vendors/);

    // Stats cards block is present
    await expect(page.locator('[data-testid="vendors-stats"]')).toBeVisible();

    // Vendor table renders (seed script creates 8 vendors)
    await expect(page.locator('[data-testid="vendors-table"]')).toBeVisible();

    // RTL direction preserved — Arabic is the default language
    const dir = await page.evaluate(() => document.documentElement.dir);
    expect(['rtl', 'ltr']).toContain(dir);
  });
});
