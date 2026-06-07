/**
 * Phase 0 verification — Triggers the PDF export buttons on SoA + Heatmap
 * after the html2canvas → html-to-image migration. Validates that the
 * resulting download is a real, non-blank PDF (not the silent oklch failure
 * that produced empty/white output before).
 *
 * Throwaway: this spec exists only to verify Phase 0; remove after the
 * unified-shell phase replaces these page-local export handlers.
 */
import { test, expect } from '@playwright/test';
import { readFileSync } from 'fs';
import { STORAGE_STATE } from './global-setup.js';

test.use({ storageState: STORAGE_STATE });

/**
 * A "real" PDF has the %PDF- magic header and a stream block bigger than
 * a few hundred bytes. The oklch failure mode produced a near-empty PDF
 * (header + a single tiny page with no image stream) — under ~10 KB.
 */
function assertNonBlankPdf(path, label = '') {
  const buf = readFileSync(path);
  const header = buf.slice(0, 5).toString('ascii');
  expect(header).toBe('%PDF-');
  // Real PDF with an embedded rasterised page is comfortably >50 KB.
  expect(buf.byteLength).toBeGreaterThan(50_000);
  // Surface size + rough page count so we can compare before/after
  // across migrations (e.g. SoA pre-vs-post unified shell).
  const pageMatches = buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || [];
  console.log(
    `  → ${label || path}: ${buf.byteLength.toLocaleString()} bytes, ` +
      `${pageMatches.length} page(s)`
  );
}

test('SoA export PDF produces a non-blank file', async ({ page }) => {
  await page.goto('/soa');

  // Page auto-selects the first framework on mount and the StatCards plus
  // #soa-content render once getSoACC resolves. Wait for that container.
  await page.locator('#soa-content').waitFor({ timeout: 20000 });

  const downloadPromise = page.waitForEvent('download', { timeout: 60000 });
  await page.getByRole('button', { name: /export pdf|تصدير pdf/i }).click();
  const download = await downloadPromise;

  const path = await download.path();
  assertNonBlankPdf(path, 'SoA');
});

test('Heatmap export PDF produces a non-blank file', async ({ page, request }) => {
  // The HeatmapPage hides its export button under the empty-state when no
  // risks exist. Seed one risk via the API so the heatmap renders.
  const cookies = await page.context().cookies('http://localhost:8000');
  const csrfCookie = cookies.find((c) => c.name === 'csrftoken');
  await request.post('http://localhost:8000/api/risks/', {
    headers: csrfCookie ? { 'X-CSRFToken': csrfCookie.value } : {},
    data: {
      risk_title: 'Phase0 heatmap seed risk',
      description: 'created by export_pdf_phase0 spec',
    },
  });

  await page.goto('/risks/heatmap');
  await page.locator('#heatmap-container').waitFor({ timeout: 20000 });

  const downloadPromise = page.waitForEvent('download', { timeout: 60000 });
  await page.getByRole('button', { name: /export pdf|تصدير pdf/i }).click();
  const download = await downloadPromise;

  const path = await download.path();
  assertNonBlankPdf(path, 'Heatmap');
});
