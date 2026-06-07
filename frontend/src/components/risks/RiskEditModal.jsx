import React from 'react';
import { X } from 'lucide-react';
import { useUI } from '../../context/useUI';
import RiskTimelineStepper from './RiskTimelineStepper';

export default function RiskEditModal({
  show,
  editingRisk,
  setEditingRisk,
  onClose,
  onSubmit,
  loading,
  validationErrors,
}) {
  const { t } = useUI();
  if (!show || !editingRisk) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="flex w-full max-w-3xl max-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {t('riskRegister.editModal.title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="flex-1 overflow-y-auto px-6 py-4">
          {/* Lifecycle stepper */}
          <div className="mb-5 rounded-lg bg-slate-50 p-4 dark:bg-slate-800/50">
            <RiskTimelineStepper status={editingRisk.status} />
          </div>

          {validationErrors?.submit && (
            <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-400">
              {validationErrors.submit}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.titleField')}
              </label>
              <input
                type="text"
                value={editingRisk.title || ''}
                onChange={(e) => setEditingRisk({ ...editingRisk, title: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.description')}
              </label>
              <textarea
                value={editingRisk.description || ''}
                onChange={(e) => setEditingRisk({ ...editingRisk, description: e.target.value })}
                rows={3}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.riskOwner')}
              </label>
              <input
                type="text"
                value={editingRisk.riskOwner || ''}
                onChange={(e) => setEditingRisk({ ...editingRisk, riskOwner: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.dueDate')}
              </label>
              <input
                type="date"
                value={editingRisk.dueDate || ''}
                onChange={(e) => setEditingRisk({ ...editingRisk, dueDate: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.status')}
              </label>
              <select
                value={editingRisk.status || ''}
                onChange={(e) => setEditingRisk({ ...editingRisk, status: e.target.value })}
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="">{t('riskRegister.editModal.statusPlaceholder')}</option>
                <option value="Open">{t('riskRegister.bulkStatuses.open')}</option>
                <option value="In Progress">{t('riskRegister.bulkStatuses.inProgress')}</option>
                <option value="Closed">{t('riskRegister.bulkStatuses.closed')}</option>
                <option value="Accepted">{t('riskRegister.bulkStatuses.accepted')}</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                {t('riskRegister.editModal.strategy')}
              </label>
              <select
                value={editingRisk.treatmentStrategy || ''}
                onChange={(e) =>
                  setEditingRisk({ ...editingRisk, treatmentStrategy: e.target.value })
                }
                className="mt-1 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:ring-2 focus:ring-sky-500/30 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
              >
                <option value="">{t('riskRegister.editModal.strategyPlaceholder')}</option>
                <option value="Mitigate">{t('riskRegister.treatment.strategies.mitigate')}</option>
                <option value="Accept">{t('riskRegister.treatment.strategies.accept')}</option>
                <option value="Transfer">{t('riskRegister.treatment.strategies.transfer')}</option>
                <option value="Avoid">{t('riskRegister.treatment.strategies.avoid')}</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 mt-6 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {t('riskRegister.editModal.cancel')}
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-500 disabled:opacity-50"
            >
              {loading ? t('riskRegister.editModal.updating') : t('riskRegister.editModal.update')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
