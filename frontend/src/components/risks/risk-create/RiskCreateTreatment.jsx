import React from 'react';
import { CheckCircle, User } from 'lucide-react';
import { useUI } from '../../../context/useUI';

export default function RiskCreateTreatment({
  modalFormData,
  setModalFormData,
  validationErrors,
  setValidationErrors,
  users,
}) {
  const { t } = useUI();
  return (
    <>
      {/* Section E: Treatment Plan */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
          <CheckCircle className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.treatment.treatmentTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.treatmentStrategy')}
            </label>
            <select
              value={modalFormData.treatmentStrategy || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, treatmentStrategy: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="Mitigate">{t('riskRegister.treatment.strategies.mitigate')}</option>
              <option value="Accept">{t('riskRegister.treatment.strategies.accept')}</option>
              <option value="Transfer">{t('riskRegister.treatment.strategies.transfer')}</option>
              <option value="Avoid">{t('riskRegister.treatment.strategies.avoid')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.controlType')}
            </label>
            <select
              value={modalFormData.treatmentControlType || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, treatmentControlType: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.treatment.selectPlaceholder')}</option>
              <option value="Preventive">
                {t('riskRegister.treatment.controlTypes.preventive')}
              </option>
              <option value="Detective">
                {t('riskRegister.treatment.controlTypes.detective')}
              </option>
              <option value="Corrective">
                {t('riskRegister.treatment.controlTypes.corrective')}
              </option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.startDate')}
            </label>
            <input
              type="date"
              value={modalFormData.startDate || ''}
              onChange={(e) => setModalFormData((prev) => ({ ...prev, startDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.dueDate')}
            </label>
            <input
              type="date"
              value={modalFormData.dueDate || ''}
              onChange={(e) => setModalFormData((prev) => ({ ...prev, dueDate: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.actionPlan')}
            </label>
            <textarea
              value={modalFormData.actionPlan || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, actionPlan: e.target.value }))
              }
              rows={3}
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.implementationStatus')}
            </label>
            <select
              value={modalFormData.implementationStatus || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, implementationStatus: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            >
              <option value="">{t('riskRegister.treatment.selectPlaceholder')}</option>
              <option value="Pending">{t('riskRegister.treatment.implementation.pending')}</option>
              <option value="In Progress">
                {t('riskRegister.treatment.implementation.inProgress')}
              </option>
              <option value="Completed">
                {t('riskRegister.treatment.implementation.completed')}
              </option>
            </select>
          </div>
        </div>
      </div>

      {/* Section F: Ownership */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900">
        <div className="flex items-center gap-2 mb-4 border-b border-slate-200 pb-2 dark:border-slate-700">
          <User className="h-5 w-5 text-slate-600 dark:text-slate-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('riskRegister.treatment.ownershipTitle')}
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.riskAssessor')}
            </label>
            <input
              type="text"
              value={modalFormData.assessorPrimary || ''}
              onChange={(e) =>
                setModalFormData((prev) => ({ ...prev, assessorPrimary: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder-slate-400 focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('riskRegister.treatment.riskOwner')} <span className="text-red-500">*</span>
            </label>
            <select
              value={modalFormData.riskOwner || ''}
              onChange={(e) => {
                setModalFormData((prev) => ({ ...prev, riskOwner: e.target.value }));
                setValidationErrors((prev) => ({ ...prev, owner_primary: undefined }));
              }}
              className={`w-full rounded-lg border px-3 py-2 text-slate-900 bg-white focus:ring-2 focus:ring-sky-500 focus:border-sky-500 dark:bg-slate-800 dark:text-white ${validationErrors.owner_primary ? 'border-red-400 ring-1 ring-red-300' : 'border-slate-300 dark:border-slate-600'}`}
            >
              <option value="">{t('riskRegister.treatment.selectUser')}</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.full_name || user.username || `User ${user.id}`}
                </option>
              ))}
            </select>
            {validationErrors.owner_primary && (
              <p className="mt-1 text-xs text-red-600 dark:text-red-400">
                {validationErrors.owner_primary}
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
