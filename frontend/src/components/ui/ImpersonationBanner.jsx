/**
 * ImpersonationBanner.jsx
 *
 * A fixed, full-width banner rendered at the very top of the viewport
 * whenever a superuser admin is impersonating another account.
 *
 * • Cannot be dismissed — only removed by clicking "Exit".
 * • Survives page navigation (mounted in AppLayout).
 * • Uses amber colour palette to be visually distinct from all other UI.
 */

import React from 'react';
import { UserCog, LogOut, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useUI } from '../../context/useUI';

export const BANNER_HEIGHT = 44; // px — used by AppLayout to offset content

export default function ImpersonationBanner() {
  const { isImpersonating, impersonationTarget, stopImpersonating } = useAuth();
  const { t } = useUI();

  if (!isImpersonating || !impersonationTarget) return null;

  const displayName = impersonationTarget.fullName || impersonationTarget.username;
  const role = impersonationTarget.role;

  return (
    <div
      className="fixed inset-x-0 top-0 z-[9999] flex items-center justify-between gap-3 px-4 py-2.5
                 bg-amber-500 text-white shadow-lg select-none"
      style={{ minHeight: BANNER_HEIGHT }}
      role="alert"
      aria-live="polite"
    >
      {/* Left — identity info */}
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle className="h-4 w-4 shrink-0 text-amber-100" aria-hidden />
        <UserCog className="h-4 w-4 shrink-0" aria-hidden />
        <span className="text-sm font-medium truncate">
          {t('impersonation.banner')}&nbsp;
          <strong className="font-bold">{displayName}</strong>
          {role && (
            <span className="ms-1.5 rounded-full bg-amber-600/60 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
              {role}
            </span>
          )}
        </span>
      </div>

      {/* Right — exit button */}
      <button
        type="button"
        onClick={stopImpersonating}
        className="flex shrink-0 items-center gap-1.5 rounded-lg bg-white/20 px-3 py-1.5
                   text-xs font-semibold text-white hover:bg-white/30 active:scale-95 transition"
      >
        <LogOut className="h-3.5 w-3.5" />
        {t('impersonation.stop')}
      </button>
    </div>
  );
}
