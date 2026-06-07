/**
 * One-off verification — the public landing page (/) MUST NOT auto-redirect
 * an unauthenticated visitor to /login, while protected routes (/dashboard)
 * MUST still redirect. Verifies the AuthContext + 401-interceptor public-path
 * guard. Delete after the fix lands and is reviewed.
 */
import { test, expect } from '@playwright/test';

// Critically: NO storageState — these tests run as an UNAUTHENTICATED visitor.

test('public landing page (/) stays on / without redirect', async ({ page, context }) => {
  // Wipe any cookies/storage to guarantee an anonymous visit
  await context.clearCookies();
  await page.goto('/', { waitUntil: 'networkidle' });
  // Give the AuthContext useEffect + any 401 round-trip ~2s to finish
  await page.waitForTimeout(2000);
  expect(page.url()).toMatch(/\/$/);
});

test('protected route /dashboard still redirects unauthenticated visitor to /login', async ({
  page,
  context,
}) => {
  await context.clearCookies();
  await page.goto('/dashboard');
  // RequireAuth fires <Navigate replace> which is fast (no network needed)
  await page.waitForURL(/\/login$/, { timeout: 10000 });
  expect(page.url()).toMatch(/\/login$/);
});
