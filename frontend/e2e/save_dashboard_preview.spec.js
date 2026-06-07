/**
 * One-off — triggers the GRC Dashboard Export PDF and saves the
 * download to <repo-root>/dashboard-preview.pdf for visual review.
 * Not part of the regression suite; delete after the design review.
 */
import { test } from '@playwright/test';
import { resolve } from 'path';
import { STORAGE_STATE } from './global-setup.js';

test.use({ storageState: STORAGE_STATE });

test('save Dashboard PDF to dashboard-preview.pdf', async ({ page }) => {
  await page.goto('/dashboard');
  // The export button stays disabled while dashLoading or no dashData —
  // wait until it's enabled before clicking.
  const exportBtn = page.getByRole('button', { name: /export.*dashboard|تصدير.*لوحة/i });
  await exportBtn.waitFor({ timeout: 30000 });
  await page.waitForFunction(
    () => {
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find((x) => /export.*dashboard|تصدير.*لوحة/i.test(x.textContent || ''));
      return b && !b.disabled;
    },
    null,
    { timeout: 30000 }
  );

  const downloadPromise = page.waitForEvent('download', { timeout: 120000 });
  await exportBtn.click();
  const download = await downloadPromise;

  const target = resolve(process.cwd(), '..', 'dashboard-preview.pdf');
  await download.saveAs(target);
  console.log(`saved → ${target}`);
});
