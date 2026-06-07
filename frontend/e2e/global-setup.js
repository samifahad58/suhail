import { chromium } from '@playwright/test';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

/**
 * Global setup: log in once via the real UI, save storageState.
 *
 * Exercises the real login form + cookie-based JWT flow once per test run,
 * then all authenticated specs reuse the saved state (much faster than
 * logging in per test).
 *
 * Requires the `admin` user to exist — seeded via:
 *   python manage.py ensure_admin
 */
export const STORAGE_STATE = './e2e/.auth/admin.json';

export default async function globalSetup() {
  const baseURL = 'http://localhost:5173';
  const username = process.env.E2E_USERNAME || 'admin';
  const password = process.env.E2E_PASSWORD || 'Admin@1234';

  mkdirSync(dirname(STORAGE_STATE), { recursive: true });

  const browser = await chromium.launch();
  const context = await browser.newContext({ baseURL });
  const page = await context.newPage();

  try {
    await page.goto('/login');
    await page.locator('input[name="username"]').fill(username);
    await page.locator('input[type="password"]').fill(password);
    await page.locator('button[type="submit"]').click();
    await page.waitForURL(/dashboard/, { timeout: 15000 });

    // Critical: AuthContext persists the user profile to localStorage AFTER
    // the redirect. storageState must capture both cookies AND localStorage,
    // so wait until crms_user is written — otherwise authenticated tests
    // load with cookies but no profile, and RequireAuth bounces to /login.
    await page.waitForFunction(
      () => !!localStorage.getItem('crms_user'),
      null,
      { timeout: 10000 },
    );

    await context.storageState({ path: STORAGE_STATE });
  } finally {
    await browser.close();
  }
}
