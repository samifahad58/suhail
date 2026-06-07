import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';

const EMPTY = {
  title: '',
  description: '',
  recommendation: '',
  severity: 'medium',
  status: 'open',
  due_date: '',
};

export default function FindingFormModal({ open, finding, onClose, onSubmit }) {
  const { t } = useUI();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (finding) {
      setForm({
        title: finding.title || '',
        description: finding.description || '',
        recommendation: finding.recommendation || '',
        severity: finding.severity || 'medium',
        status: finding.status || 'open',
        due_date: finding.due_date || '',
      });
    } else {
      setForm(EMPTY);
    }
    setError(null);
  }, [open, finding]);

  if (!open) return null;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setError(t('findings.errors.titleRequired', 'Title is required'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.detail || err?.message || t('findings.errors.saveFailed', 'Failed')
      );
    } finally {
      setSaving(false);
    }
  };

  const ic =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  const lc = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {finding
              ? t('findings.editFinding', 'Edit Finding')
              : t('findings.addFinding', 'Add Finding')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('common.close', 'Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
              {error}
            </div>
          )}

          <div>
            <label className={lc} htmlFor="finding-title">
              {t('findings.fields.title', 'Title')} *
            </label>
            <input
              id="finding-title"
              name="title"
              value={form.title}
              onChange={onChange}
              className={ic}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={lc} htmlFor="finding-severity">
                {t('findings.fields.severity', 'Severity')}
              </label>
              <select
                id="finding-severity"
                name="severity"
                value={form.severity}
                onChange={onChange}
                className={ic}
              >
                <option value="low">{t('findings.severity.low', 'Low')}</option>
                <option value="medium">{t('findings.severity.medium', 'Medium')}</option>
                <option value="high">{t('findings.severity.high', 'High')}</option>
                <option value="critical">{t('findings.severity.critical', 'Critical')}</option>
              </select>
            </div>
            <div>
              <label className={lc} htmlFor="finding-status">
                {t('findings.fields.status', 'Status')}
              </label>
              <select
                id="finding-status"
                name="status"
                value={form.status}
                onChange={onChange}
                className={ic}
              >
                <option value="open">{t('findings.status.open', 'Open')}</option>
                <option value="in_progress">
                  {t('findings.status.inProgress', 'In Progress')}
                </option>
                <option value="closed">{t('findings.status.closed', 'Closed')}</option>
                <option value="wont_fix">{t('findings.status.wontFix', "Won't Fix")}</option>
              </select>
            </div>
          </div>

          <div>
            <label className={lc} htmlFor="finding-due">
              {t('findings.fields.dueDate', 'Due Date')}
            </label>
            <input
              id="finding-due"
              name="due_date"
              type="date"
              value={form.due_date}
              onChange={onChange}
              className={ic}
            />
          </div>

          <div>
            <label className={lc} htmlFor="finding-desc">
              {t('findings.fields.description', 'Description')}
            </label>
            <textarea
              id="finding-desc"
              name="description"
              value={form.description}
              onChange={onChange}
              rows={3}
              className={ic}
            />
          </div>

          <div>
            <label className={lc} htmlFor="finding-rec">
              {t('findings.fields.recommendation', 'Recommendation')}
            </label>
            <textarea
              id="finding-rec"
              name="recommendation"
              value={form.recommendation}
              onChange={onChange}
              rows={3}
              className={ic}
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {finding ? t('common.save', 'Save') : t('findings.addFinding', 'Add Finding')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
