import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import * as Sentry from '@sentry/react';
import './index.css';
import App from './App.jsx';
import { authAPI } from './services/api.js';

// ── Observability (Sentry) ──────────────────────────────────────────────────
// Only active when VITE_SENTRY_DSN is set — safe no-op in local dev.
const sentryDsn = import.meta.env.VITE_SENTRY_DSN;
if (sentryDsn) {
  Sentry.init({
    dsn: sentryDsn,
    environment: import.meta.env.MODE,
    release: import.meta.env.VITE_APP_VERSION || 'suhail@2.0.0',
    tracesSampleRate: Number(import.meta.env.VITE_SENTRY_TRACES_SAMPLE_RATE ?? 0.2),
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0.1,
    sendDefaultPii: false,
  });
}

// Fetch the CSRF cookie before the app renders.
// This ensures X-CSRFToken is available for the first POST/PUT/DELETE request.
authAPI.fetchCsrfToken().catch(() => {
  // Non-fatal: CSRF cookie will be set on the next GET to the backend
});

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Sentry.ErrorBoundary fallback={<div>Something went wrong.</div>}>
      <App />
    </Sentry.ErrorBoundary>
  </StrictMode>
);
