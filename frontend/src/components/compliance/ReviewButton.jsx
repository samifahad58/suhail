/**
 * ReviewButton — one-click "mark reviewed" with optimistic update.
 *
 * Snapshots the row, optimistically bumps last_reviewed_at to now() so the
 * freshness badge flips to "fresh" immediately, then calls the API. On
 * failure the row is restored and the parent is notified via onError.
 */
import { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { complianceAPI } from '../../services/api';

export default function ReviewButton({ evidence, onOptimistic, onConfirmed, onError }) {
  const [busy, setBusy] = useState(false);

  const handleClick = async (e) => {
    e.stopPropagation();
    if (busy) return;
    const snapshot = { ...evidence };
    // Optimistic: assume freshness 'fresh' after review (resets the 90-day clock).
    const optimistic = {
      ...evidence,
      last_reviewed_at: new Date().toISOString(),
      freshness_status:
        evidence.valid_until && new Date(evidence.valid_until) < new Date()
          ? 'expired' // an expired doc stays expired even after review
          : evidence.valid_until && (new Date(evidence.valid_until) - new Date()) / 86400000 <= 30
            ? 'expiring_soon' // ditto for near-expiring
            : 'fresh',
    };
    onOptimistic?.(optimistic);
    setBusy(true);
    try {
      const fresh = await complianceAPI.reviewEvidence(evidence.id);
      onConfirmed?.(fresh);
    } catch (err) {
      onOptimistic?.(snapshot); // rollback
      onError?.(err);
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      title="تأشير كمراجَع"
      className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:cursor-wait disabled:opacity-60 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/15"
    >
      {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <CheckCircle2 className="h-3 w-3" />}
      مراجعة
    </button>
  );
}
