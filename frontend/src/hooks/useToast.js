import { useState, useCallback } from 'react';

let _toastId = 0;

/**
 * useToast — lightweight toast notification hook
 *
 * Returns { toasts, toast }
 *   toast.success(message)
 *   toast.error(message)
 *   toast.info(message)
 *
 * Pair with <ToastContainer toasts={toasts} /> in the same component.
 */
export function useToast() {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success', duration = 4000) => {
    const id = ++_toastId;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, duration);
  }, []);

  const toast = {
    success: (msg) => addToast(msg, 'success'),
    error: (msg) => addToast(msg, 'error'),
    info: (msg) => addToast(msg, 'info'),
  };

  return { toasts, toast };
}
