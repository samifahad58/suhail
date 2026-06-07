import React from 'react';
import { CheckCircle, XCircle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    wrap: 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-900/30 dark:border-emerald-600 dark:text-emerald-300',
    icon: <CheckCircle className="h-5 w-5 shrink-0 text-emerald-500" />,
  },
  error: {
    wrap: 'bg-red-50 border-red-300 text-red-800 dark:bg-red-900/30 dark:border-red-600 dark:text-red-300',
    icon: <XCircle className="h-5 w-5 shrink-0 text-red-500" />,
  },
  info: {
    wrap: 'bg-sky-50 border-sky-300 text-sky-800 dark:bg-sky-900/30 dark:border-sky-600 dark:text-sky-300',
    icon: <Info className="h-5 w-5 shrink-0 text-sky-500" />,
  },
};

/**
 * ToastContainer — renders the active toasts from useToast()
 *
 * Usage:
 *   const { toasts, toast } = useToast();
 *   ...
 *   <ToastContainer toasts={toasts} />
 */
export default function ToastContainer({ toasts = [] }) {
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full"
      aria-live="polite"
    >
      {toasts.map(({ id, message, type }) => {
        const { wrap, icon } = STYLES[type] || STYLES.info;
        return (
          <div
            key={id}
            className={`flex items-start gap-3 rounded-xl border px-4 py-3 shadow-lg text-sm font-medium animate-fade-in ${wrap}`}
            role="alert"
          >
            {icon}
            <span className="flex-1">{message}</span>
          </div>
        );
      })}
    </div>
  );
}
