/**
 * Routes that render WITHOUT requiring authentication.
 *
 * Two consumers read from this list:
 *   - AuthContext init — skips the `GET /api/user/` session probe on these
 *     paths (no point probing auth on a public marketing page; the 401
 *     would otherwise trip the response interceptor below).
 *   - api.js 401 interceptor — refuses to hard-navigate to /login if the
 *     user is already on a public route, so a stray background 401 from
 *     a public page never bounces the visitor off it.
 *
 * Keep this list in sync with the public branch of `routes/index.jsx`
 * (the entries outside `<RequireAuth>` / `<RequireAdmin>`):
 *   { path: '/',     ... LandingPage      }
 *   { path: '/login', ... LoginStandalone }
 *   { path: '/403',  ... Forbidden403Page }
 *   { path: '*',     ... NotFoundPage     }   ← catch-all matches anything else
 */
export const PUBLIC_PATHS = new Set(['/', '/login', '/403']);

/**
 * Returns true when the given pathname is a public (unauthenticated) route.
 * Defaults to reading `window.location.pathname` so callers in non-React
 * modules (like the axios interceptor) don't need to thread state through.
 */
export function isPublicPath(pathname = window.location.pathname) {
  return PUBLIC_PATHS.has(pathname);
}
