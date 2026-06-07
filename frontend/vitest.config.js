import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'text-summary'],
      include: ['src/**/*.{js,jsx}'],
      exclude: [
        'src/test/**',
        'src/**/*.test.*',
        'src/**/*.spec.*',
        'src/i18n/**',
        // Barrel re-export files — no testable logic
        'src/services/index.js',
        // PDF/DOCX generators — browser/Node API dependent, tested via integration
        'src/utils/risk-report/reportPDF.js',
        'src/utils/risk-report/reportDOCX.js',
        'src/utils/generateRiskReport.js',
      ],
      // Natural-floor adjustment, tracked in commit history:
      //   14 → 15 in `aeaace6` (Phase-C CI fix) after adding 17 lib tests
      //   15 → 14 in Phase 4C after deleting the ~240-line ECC mock + its
      //     27 fully-covered tests. The adapter itself is at 97.77 % cov;
      //     the global ratio dropped purely because we removed a 100 %-
      //     covered chunk. See docs/project-status-snapshot.md.
      thresholds: {
        lines: 14,
      },
    },
    css: false,
  },
  resolve: {
    alias: {
      '@': path.resolve('./src'),
    },
  },
});
