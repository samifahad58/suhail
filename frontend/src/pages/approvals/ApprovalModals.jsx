import React, { useState, useEffect } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import Button from '../../components/ui/Button';

// ─────────────────────────────────────────────────────────────────────────────
// Reject modal
// ─────────────────────────────────────────────────────────────────────────────

export function RejectModal({ target, onConfirm, onCancel, isProcessing, t }) {
  const [reason, setReason] = useState('');
  useEffect(() => {
    if (target) setReason('');
  }, [target]);
  if (!target) return null;
  const name = target.item.action_item || target.item.title || `#${target.item.id}`;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl
        border border-slate-200 dark:border-slate-700 p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
            bg-red-100 dark:bg-red-900/30"
          >
            <XCircle className="h-5 w-5 text-red-600 dark:text-red-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t('approvals.rejectModal.title')}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
              {name}
            </p>
          </div>
        </div>
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('approvals.rejectModal.reasonLabel')}
          </label>
          <textarea
            rows={3}
            autoFocus
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700
              bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100
              placeholder-slate-400 dark:placeholder-slate-500
              focus:outline-none focus:ring-2 focus:ring-red-400 focus:border-transparent resize-none"
            placeholder={t('approvals.rejectModal.reasonPlaceholder')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isProcessing}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            onClick={() => onConfirm(target, reason)}
            loading={isProcessing}
          >
            {t('approvals.rejectModal.confirm')}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Approve exception modal (GRC Manager — notes required)
// ─────────────────────────────────────────────────────────────────────────────

export function ApproveExceptionModal({ target, onConfirm, onCancel, isProcessing, t }) {
  const [notes, setNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  useEffect(() => {
    if (target) {
      setNotes('');
      setExpiryDate('');
    }
  }, [target]);
  if (!target) return null;
  const name = target.title || `#${target.id}`;
  const canSubmit = notes.trim().length > 0;
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl
        border border-slate-200 dark:border-slate-700 p-6 space-y-5"
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full
            bg-green-100 dark:bg-green-900/30"
          >
            <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {t('approvals.approveModal.title')}
            </h3>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2 leading-snug">
              {name}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('approvals.approveModal.notesLabel')} <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={3}
            autoFocus
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700
              bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100
              placeholder-slate-400 dark:placeholder-slate-500
              focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent resize-none"
            placeholder={t('approvals.approveModal.notesPlaceholder')}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          {!canSubmit && notes.length > 0 && (
            <p className="text-xs text-red-500">{t('approvals.approveModal.notesRequired')}</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            {t('approvals.approveModal.expiryLabel')}{' '}
            <span className="text-slate-400 font-normal">({t('common.optional')})</span>
          </label>
          <input
            type="date"
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700
              bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100
              focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
            min={new Date().toISOString().split('T')[0]}
          />
          <p className="text-xs text-slate-400 dark:text-slate-500">
            {t('approvals.approveModal.expiryHint')}
          </p>
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={isProcessing}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="success"
            size="sm"
            onClick={() => onConfirm(target, notes.trim(), expiryDate || null)}
            loading={isProcessing}
            disabled={!canSubmit}
          >
            <CheckCircle2 className="h-3.5 w-3.5 me-1.5" />
            {t('approvals.approveModal.confirm')}
          </Button>
        </div>
      </div>
    </div>
  );
}
