// Modal components for TreatmentPlansPage
import { useState, useEffect } from 'react';
import { X, History } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { treatmentAPI } from '../../services/riskAPI';
import {
  STATUS_OPTIONS,
  STRATEGY_OPTIONS,
  PRIORITY_OPTIONS,
  STATUS_COLORS,
  STRATEGY_COLORS,
  PRIORITY_COLORS,
  Badge,
} from './TreatmentHelpers';

// ── Modal wrapper ──────────────────────────────────────────────────────────────

export function Modal({ children, onClose, title }) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-700">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}

// ── ReasonModal ────────────────────────────────────────────────────────────────

export function ReasonModal({
  title,
  description,
  placeholder,
  confirmLabel,
  confirmColor,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('');
  const { t } = useUI();
  return (
    <Modal onClose={onClose} title={title}>
      <p className="text-slate-600 dark:text-slate-400 mb-3">{description}</p>
      <textarea
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        rows={3}
        required
        className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 mb-4"
      />
      <div className="flex justify-end gap-3">
        <button
          onClick={onClose}
          className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
        >
          {t('common.cancel') || 'Cancel'}
        </button>
        <button
          onClick={() => {
            if (reason.trim()) onConfirm(reason);
          }}
          disabled={!reason.trim()}
          className={`px-4 py-2 text-white rounded-lg text-sm disabled:opacity-50 ${confirmColor}`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
}

// ── TreatmentFormModal ─────────────────────────────────────────────────────────

export function TreatmentFormModal({ plan, risks, users, controls, saving, t, onSave, onClose }) {
  const [form, setForm] = useState({
    risk: plan?.risk || '',
    action_item: plan?.action_item || '',
    description: plan?.description || '',
    strategy: plan?.strategy || 'Mitigate',
    priority: plan?.priority || 'medium',
    assigned_to: plan?.assigned_to || '',
    status: plan?.status || 'Pending',
    start_date: plan?.start_date || '',
    deadline: plan?.deadline || '',
    completion_percentage: plan?.completion_percentage || 0,
    estimated_cost: plan?.estimated_cost || '',
    notes: plan?.notes || '',
    security_control_cc: plan?.security_control_cc || '',
  });

  const handleChange = (field, value) => setForm((prev) => ({ ...prev, [field]: value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = { ...form };
    if (!data.risk) delete data.risk;
    if (!data.assigned_to) delete data.assigned_to;
    if (!data.start_date) delete data.start_date;
    if (!data.estimated_cost) delete data.estimated_cost;
    if (!data.security_control_cc) delete data.security_control_cc;
    onSave(data);
  };

  const ic =
    'w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm bg-white dark:bg-slate-700 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-blue-500';
  const lc = 'block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1';

  return (
    <Modal onClose={onClose} title={plan ? t('treatment.editPlan') : t('treatment.addNew')}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={lc}>{t('treatment.risk')}</label>
            <select
              value={form.risk}
              onChange={(e) => handleChange('risk', e.target.value)}
              className={ic}
            >
              <option value="">--</option>
              {risks.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.risk_unique_id} - {r.risk_title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={lc}>{t('treatment.strategy')}</label>
            <select
              value={form.strategy}
              onChange={(e) => handleChange('strategy', e.target.value)}
              className={ic}
              required
            >
              {STRATEGY_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {t(`treatment.${s.toLowerCase()}`)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className={lc}>{t('treatment.planTitle')}</label>
          <input
            type="text"
            value={form.action_item}
            onChange={(e) => handleChange('action_item', e.target.value)}
            className={ic}
            required
            maxLength={255}
          />
        </div>

        <div>
          <label className={lc}>{t('treatment.description')}</label>
          <textarea
            value={form.description}
            onChange={(e) => handleChange('description', e.target.value)}
            className={ic}
            rows={3}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className={lc}>{t('treatment.priority')}</label>
            <select
              value={form.priority}
              onChange={(e) => handleChange('priority', e.target.value)}
              className={ic}
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {t(`treatment.${p}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={lc}>{t('treatment.assignedTo')}</label>
            <select
              value={form.assigned_to}
              onChange={(e) => handleChange('assigned_to', e.target.value)}
              className={ic}
            >
              <option value="">--</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || u.username}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={lc}>{t('treatment.status')}</label>
            <select
              value={form.status}
              onChange={(e) => handleChange('status', e.target.value)}
              className={ic}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={lc}>{t('treatment.startDate')}</label>
            <input
              type="date"
              value={form.start_date}
              onChange={(e) => handleChange('start_date', e.target.value)}
              className={ic}
            />
          </div>
          <div>
            <label className={lc}>{t('treatment.dueDate')}</label>
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => handleChange('deadline', e.target.value)}
              className={ic}
              required
            />
          </div>
          <div>
            <label className={lc}>{t('treatment.cost')}</label>
            <input
              type="number"
              step="0.01"
              value={form.estimated_cost}
              onChange={(e) => handleChange('estimated_cost', e.target.value)}
              className={ic}
            />
          </div>
        </div>

        <div>
          <label className={lc}>
            {t('treatment.completionRate')}: {form.completion_percentage}%
          </label>
          <input
            type="range"
            min={0}
            max={100}
            step={5}
            value={form.completion_percentage}
            onChange={(e) => handleChange('completion_percentage', parseInt(e.target.value))}
            className="w-full accent-blue-600"
          />
        </div>

        {controls.length > 0 && (
          <div>
            <label className={lc}>
              {t('treatment.securityControl') || 'الضابط الأمني المرتبط'}
            </label>
            <select
              value={form.security_control_cc}
              onChange={(e) => handleChange('security_control_cc', e.target.value)}
              className={ic}
            >
              <option value="">--</option>
              {controls.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name_en || c.name_ar || ''}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className={lc}>{t('treatment.notes')}</label>
          <textarea
            value={form.notes}
            onChange={(e) => handleChange('notes', e.target.value)}
            className={ic}
            rows={2}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700"
          >
            {t('common.cancel') || 'Cancel'}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition"
          >
            {saving ? t('common.saving') || 'Saving...' : t('common.save') || 'Save'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

// ── TreatmentDetailModal ───────────────────────────────────────────────────────

export function TreatmentDetailModal({ plan, t, isOverdue, onClose }) {
  const [decisions, setDecisions] = useState([]);
  const [loadingDecisions, setLoadingDecisions] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await treatmentAPI.getDecisions(plan.id);
        setDecisions(Array.isArray(data) ? data : []);
      } catch {
        /* ignore */
      }
      setLoadingDecisions(false);
    };
    load();
  }, [plan.id]);

  const Row = ({ label, value, danger }) => (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1 py-2 border-b border-slate-100 dark:border-slate-700 last:border-0">
      <span className="text-sm font-medium text-slate-500 dark:text-slate-400 sm:w-40 shrink-0">
        {label}
      </span>
      <span
        className={`text-sm ${danger ? 'text-red-600 dark:text-red-400 font-semibold' : 'text-slate-900 dark:text-white'}`}
      >
        {value || '-'}
      </span>
    </div>
  );

  const decisionBorderColor = (d) => {
    if (d === 'approved') return 'border-green-500';
    if (d === 'rejected') return 'border-red-500';
    if (d === 'revision_requested') return 'border-yellow-500';
    return 'border-blue-500';
  };

  return (
    <Modal onClose={onClose} title={t('treatment.details')}>
      <div className="space-y-1 mb-6">
        <Row label={t('treatment.risk')} value={plan.risk_title} />
        <Row label={t('treatment.planTitle')} value={plan.action_item} />
        <Row label={t('treatment.description')} value={plan.description} />
        <Row
          label={t('treatment.priority')}
          value={<Badge value={plan.priority || 'medium'} colorMap={PRIORITY_COLORS} />}
        />
        <Row
          label={t('treatment.strategy')}
          value={<Badge value={plan.strategy || 'Mitigate'} colorMap={STRATEGY_COLORS} />}
        />
        <Row
          label={t('treatment.status')}
          value={<Badge value={plan.status} colorMap={STATUS_COLORS} />}
        />
        <Row label={t('treatment.assignedTo')} value={plan.assigned_to_name} />
        <Row label={t('treatment.startDate')} value={plan.start_date} />
        <Row label={t('treatment.dueDate')} value={plan.deadline} danger={isOverdue} />
        <Row label={t('treatment.completionRate')} value={`${plan.completion_percentage || 0}%`} />
        <Row label={t('treatment.cost')} value={plan.estimated_cost} />
        <Row label={t('treatment.notes')} value={plan.notes} />
        <Row label={t('common.createdAt') || 'Created'} value={plan.created_at?.split('T')[0]} />
        <Row label={t('common.updatedAt') || 'Updated'} value={plan.updated_at?.split('T')[0]} />
      </div>

      <div className="border-t border-slate-200 dark:border-slate-700 pt-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
          <History className="w-4 h-4" /> {t('treatment.decisions')}
        </h3>
        {loadingDecisions ? (
          <div className="text-center py-4">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mx-auto" />
          </div>
        ) : decisions.length === 0 ? (
          <p className="text-sm text-slate-400 dark:text-slate-500">{t('treatment.noDecisions')}</p>
        ) : (
          <div className="space-y-3">
            {decisions.map((d) => (
              <div key={d.id} className={`border-s-4 ps-4 py-2 ${decisionBorderColor(d.decision)}`}>
                <div className="flex justify-between items-start">
                  <span className="font-semibold text-sm text-slate-800 dark:text-slate-200">
                    {d.decision_display}
                  </span>
                  <span className="text-xs text-slate-400">
                    {d.created_at ? new Date(d.created_at).toLocaleString() : ''}
                  </span>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{d.reason}</p>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-slate-400">{d.decided_by_name}</span>
                  {d.previous_status && (
                    <span className="text-xs text-slate-400">
                      {d.previous_status} <span className="mx-1">&rarr;</span>{' '}
                      <span className="font-medium text-slate-600 dark:text-slate-300">
                        {d.new_status}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Modal>
  );
}
