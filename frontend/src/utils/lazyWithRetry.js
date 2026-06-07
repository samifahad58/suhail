import { lazy } from 'react';

/**
 * Wraps React.lazy to handle stale-chunk errors after a deployment.
 *
 * Vite emits content-hashed chunk filenames. When a new deploy lands, the
 * index.html starts pointing at new chunk hashes, but a tab that was loaded
 * before the deploy still holds references to the old hashes. The first
 * dynamic import after the deploy then fails with:
 *     "Failed to fetch dynamically imported module"
 *
 * On that first failure we reload the page once — the browser refetches
 * index.html, picks up the new chunk hashes, and resumes normally. A
 * sessionStorage guard prevents an infinite reload loop if the failure
 * is genuine (e.g. a permanently broken chunk in the deployment): on the
 * second failure the error bubbles to the nearest error boundary.
 */
const RELOAD_KEY = 'suhail-chunk-reload';

export function lazyWithRetry(importFn) {
  return lazy(async () => {
    try {
      const component = await importFn();
      // Success — clear the guard so a future deploy can reload again.
      sessionStorage.removeItem(RELOAD_KEY);
      return component;
    } catch (err) {
      const alreadyReloaded = sessionStorage.getItem(RELOAD_KEY);
      if (!alreadyReloaded) {
        sessionStorage.setItem(RELOAD_KEY, '1');
        window.location.reload();
        // Never-resolving promise so React keeps showing Suspense fallback
        // until the reload takes over.
        return new Promise(() => {});
      }
      throw err;
    }
  });
}
