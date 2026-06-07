import React from 'react';

// ══════════════════════════════════════════════════════════════════════════════
//  ErrorBoundary — T-603
//  class component (required — hooks cannot use componentDidCatch)
//
//  Props:
//    level    : 'page' (default) | 'widget'
//    fallback : ({ error, reset }) => ReactNode   (optional custom UI)
//    children : ReactNode
// ══════════════════════════════════════════════════════════════════════════════
class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: null,
    };
  }

  static getDerivedStateFromError(error) {
    const errorId = `err_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    return { hasError: true, error, errorId, errorInfo: null };
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo });
    this._logError(error, errorInfo, this.state.errorId);
  }

  _logError = (error, errorInfo, errorId) => {
    try {
      const payload = {
        timestamp: new Date().toISOString(),
        errorId,
        message: error?.message,
        stack: error?.stack,
        componentStack: errorInfo?.componentStack,
        userAgent: navigator.userAgent,
        url: window.location.href,
        userId: (() => {
          try {
            const raw = localStorage.getItem('user') ?? '';
            if (!raw.trim().startsWith('{')) return null;
            return JSON.parse(raw)?.id ?? null;
          } catch {
            return null;
          }
        })(),
      };

      if (import.meta.env.DEV) {
        console.error('[ErrorBoundary] caught:', error);
        console.error('[ErrorBoundary] payload:', payload);
      }

      // Plug in Sentry / custom endpoint here when ready:
      // reportError(error, errorInfo);
    } catch (loggingErr) {
      console.error('[ErrorBoundary] logging failed:', loggingErr);
    }
  };

  handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null, errorId: null });
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  handleReload = () => {
    window.location.reload();
  };

  render() {
    const { hasError, error, errorInfo, errorId } = this.state;
    const { children, fallback, level = 'page' } = this.props;

    if (!hasError) return children;

    // ── Custom fallback ──────────────────────────────────────────────────────
    if (typeof fallback === 'function') {
      return fallback({ error, reset: this.handleReset });
    }

    // ── Widget-level: compact inline card ───────────────────────────────────
    if (level === 'widget') {
      return (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-800/60 dark:bg-red-900/20"
        >
          <div className="flex items-start gap-3">
            <svg
              aria-hidden="true"
              className="mt-0.5 h-5 w-5 shrink-0 text-red-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
              />
            </svg>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-red-700 dark:text-red-300">
                حدث خطأ في تحميل هذا القسم
              </p>
              <p className="mt-0.5 text-xs text-red-500 dark:text-red-400">
                Failed to load this section
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              aria-label="إعادة المحاولة — Retry"
              className="shrink-0 rounded-md px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 dark:text-red-400 dark:hover:bg-red-900/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      );
    }

    // ── Page-level: full-screen error ────────────────────────────────────────
    return (
      <ErrorFallbackUI
        error={error}
        errorInfo={errorInfo}
        errorId={errorId}
        onReset={this.handleReset}
        onReload={this.handleReload}
        onGoHome={this.handleGoHome}
      />
    );
  }
}

// ── Page-level fallback UI ────────────────────────────────────────────────────
function ErrorFallbackUI({ error, errorInfo, errorId, onReset, onReload, onGoHome: _onGoHome }) {
  const [showDetails, setShowDetails] = React.useState(false);

  return (
    <div role="alert" className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg text-center">
        {/* Icon */}
        <div
          aria-hidden="true"
          className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30"
        >
          <svg
            className="h-10 w-10 text-red-500"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z"
            />
          </svg>
        </div>

        {/* Heading */}
        <h2 className="mb-2 text-2xl font-bold text-slate-800 dark:text-slate-100">
          عذراً، حدث خطأ غير متوقع
        </h2>
        <p className="mb-1 text-sm text-slate-400 dark:text-slate-500">
          Oops! Something went wrong
        </p>
        <p className="mb-8 text-slate-500 dark:text-slate-400">
          لا تقلق — بياناتك آمنة. يمكنك إعادة المحاولة أو العودة للصفحة الرئيسية.
        </p>

        {/* Actions */}
        <div className="mb-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={onReset}
            aria-label="إعادة المحاولة"
            className="rounded-lg bg-blue-600 px-6 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            إعادة المحاولة
          </button>
          <button
            type="button"
            onClick={onReload}
            aria-label="تحديث الصفحة"
            className="rounded-lg bg-slate-200 px-6 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-300 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            تحديث الصفحة
          </button>
          <a
            href="/"
            aria-label="العودة للرئيسية"
            className="rounded-lg border border-slate-300 px-6 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            الرئيسية
          </a>
        </div>

        {/* Error ID */}
        {errorId && (
          <p className="mb-4 text-xs text-slate-400 dark:text-slate-600">
            رمز الخطأ: <code className="font-mono">{errorId}</code>
          </p>
        )}

        {/* Collapsible tech details */}
        <div className="text-start">
          <button
            type="button"
            onClick={() => setShowDetails((v) => !v)}
            aria-expanded={showDetails}
            className="text-sm text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            {showDetails ? 'إخفاء التفاصيل ▲' : 'عرض تفاصيل الخطأ ▼'}
          </button>

          {showDetails && (
            <div className="mt-3 max-h-52 overflow-auto rounded-lg bg-slate-100 p-4 dark:bg-slate-800">
              <p className="mb-2 font-mono text-sm text-red-600 dark:text-red-400">
                {error?.toString()}
              </p>
              {errorInfo?.componentStack && (
                <pre className="whitespace-pre-wrap text-xs text-slate-500 dark:text-slate-400">
                  {errorInfo.componentStack}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Widget-level convenience wrapper ─────────────────────────────────────────
export const WidgetErrorBoundary = ({ children, name }) => (
  <ErrorBoundary level="widget" key={name}>
    {children}
  </ErrorBoundary>
);

export default ErrorBoundary;
