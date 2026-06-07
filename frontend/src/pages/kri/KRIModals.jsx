// KRIFormModal, RecordMeasurementModal, HistoryModal for KRIDashboardPage
import { useState, useEffect } from 'react';
import { X, Loader2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  ResponsiveContainer,
} from 'recharts';
import { kriAPI } from '../../services/api';

// ── KRIFormModal ──────────────────────────────────────────────────────────────

export function KRIFormModal({ kri, risks, users, onSave, onClose, t }) {
  const isEdit = !!kri;
  const [form, setForm] = useState({
    name: kri?.name || '',
    name_en: kri?.name_en || '',
    description: kri?.description || '',
    risk: kri?.risk || '',
    owner: kri?.owner || '',
    unit: kri?.unit || 'count',
    frequency: kri?.frequency || 'monthly',
    threshold_direction: kri?.threshold_direction || 'above',
    threshold_green: kri?.threshold_green ?? '',
    threshold_yellow: kri?.threshold_yellow ?? '',
    threshold_red: kri?.threshold_red ?? '',
    is_active: kri?.is_active ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (
      !form.name.trim() ||
      !form.risk ||
      form.threshold_green === '' ||
      form.threshold_yellow === '' ||
      form.threshold_red === ''
    ) {
      setError(t('kri.fillRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        ...form,
        risk: Number(form.risk),
        owner: form.owner ? Number(form.owner) : null,
        threshold_green: Number(form.threshold_green),
        threshold_yellow: Number(form.threshold_yellow),
        threshold_red: Number(form.threshold_red),
      };
      if (isEdit) {
        await kriAPI.update(kri.id, payload);
      } else {
        await kriAPI.create(payload);
      }
      onSave();
    } catch {
      setError(isEdit ? t('kri.saveFailed') : t('kri.createFailed'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {isEdit ? t('kri.editIndicator') : t('kri.addNew')}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.name')} <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => set('name', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                Name (EN)
              </label>
              <input
                type="text"
                value={form.name_en}
                onChange={(e) => set('name_en', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('kri.risk')} <span className="text-red-500">*</span>
            </label>
            <select
              value={form.risk}
              onChange={(e) => set('risk', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">— {t('common.select') || t('kri.search')} —</option>
              {risks.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.risk_unique_id} - {r.risk_title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.owner')}
              </label>
              <select
                value={form.owner}
                onChange={(e) => set('owner', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">—</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.full_name || u.username}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.unit')}
              </label>
              <select
                value={form.unit}
                onChange={(e) => set('unit', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="count">{t('kri.unitCount')}</option>
                <option value="percentage">{t('kri.unitPct')}</option>
                <option value="days">{t('kri.unitDays')}</option>
                <option value="hours">{t('kri.unitHours')}</option>
                <option value="currency">{t('kri.unitCurrency')}</option>
                <option value="score">{t('kri.unitScore')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.frequency')}
              </label>
              <select
                value={form.frequency}
                onChange={(e) => set('frequency', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="daily">{t('kri.freqDaily')}</option>
                <option value="weekly">{t('kri.freqWeekly')}</option>
                <option value="monthly">{t('kri.freqMonthly')}</option>
                <option value="quarterly">{t('kri.freqQuarterly')}</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.direction')}
              </label>
              <select
                value={form.threshold_direction}
                onChange={(e) => set('threshold_direction', e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="above">{t('kri.aboveWorse')}</option>
                <option value="below">{t('kri.belowWorse')}</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.thresholdGreen')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                value={form.threshold_green}
                onChange={(e) => set('threshold_green', e.target.value)}
                className="w-full rounded-lg border border-green-400 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.thresholdYellow')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                value={form.threshold_yellow}
                onChange={(e) => set('threshold_yellow', e.target.value)}
                className="w-full rounded-lg border border-yellow-400 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-yellow-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.thresholdRed')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                value={form.threshold_red}
                onChange={(e) => set('threshold_red', e.target.value)}
                className="w-full rounded-lg border border-red-400 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t('kri.description')}
            </label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => set('description', e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            >
              {t('kri.cancel')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {isEdit ? t('kri.saveChanges') : t('kri.addNew')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── RecordMeasurementModal ────────────────────────────────────────────────────

export function RecordMeasurementModal({ kri, onSave, onClose, t }) {
  const [value, setValue] = useState('');
  const [period, setPeriod] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (value === '') {
      setError(t('kri.valueRequired'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await kriAPI.recordMeasurement(kri.id, { value: Number(value), period, notes });
      setResult(res);
    } catch {
      setError(t('kri.recordFailed'));
    } finally {
      setSaving(false);
    }
  };

  const statusColors = {
    green: t('kri.statusNormal'),
    yellow: t('kri.statusWarning'),
    red: t('kri.statusCritical'),
  };
  const statusBg = {
    green: 'bg-green-100 text-green-800',
    yellow: 'bg-yellow-100 text-yellow-800',
    red: 'bg-red-100 text-red-800',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('kri.recordMeasurement')}: {kri.name}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {result ? (
          <div className="p-6 text-center space-y-4">
            <div
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-lg font-bold ${statusBg[result.measurement.status]}`}
            >
              {statusColors[result.measurement.status]}
            </div>
            <p className="text-3xl font-bold text-slate-900 dark:text-white">
              {result.measurement.value}
            </p>
            <p className="text-sm text-slate-500">{kri.unit_display}</p>
            <button
              onClick={() => {
                onSave();
                onClose();
              }}
              className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
            >
              {t('kri.done')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            {error && (
              <div className="rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 px-4 py-3 text-sm text-red-700 dark:text-red-300">
                {error}
              </div>
            )}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.value')} <span className="text-red-500">*</span>
              </label>
              <input
                type="number"
                step="any"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-3 text-2xl font-bold text-center text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                autoFocus
              />
              <p className="text-xs text-slate-400 mt-1 text-center">
                {kri.unit_display} • {t('kri.thresholds')}: {kri.threshold_green} /{' '}
                {kri.threshold_yellow} / {kri.threshold_red}
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.period')}
              </label>
              <input
                type="text"
                value={period}
                onChange={(e) => setPeriod(e.target.value)}
                placeholder="2026-03"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t('kri.notes')}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2 border-t border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300"
              >
                {t('kri.cancel')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium disabled:opacity-50 flex items-center gap-2"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {t('kri.recordMeasurement')}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

// ── HistoryModal ──────────────────────────────────────────────────────────────

export function HistoryModal({ kri, onClose, t }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    kriAPI
      .getHistory(kri.id, 12)
      .then(setData)
      .finally(() => setLoading(false));
  }, [kri.id]);

  const statusBadge = {
    green: 'bg-green-100 text-green-700',
    yellow: 'bg-yellow-100 text-yellow-700',
    red: 'bg-red-100 text-red-700',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white dark:bg-slate-900 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {t('kri.history')}: {kri.name}
          </h2>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-blue-500" />
            </div>
          ) : !data?.measurements?.length ? (
            <p className="text-center py-8 text-slate-500">{t('kri.noMeasurements')}</p>
          ) : (
            <>
              <div className="h-64 mb-6">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.measurements}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="period" tick={{ fontSize: 12 }} />
                    <YAxis />
                    <Tooltip />
                    <ReferenceLine
                      y={data.thresholds.green}
                      stroke="#22c55e"
                      strokeDasharray="3 3"
                      label={t('kri.statusGreen')}
                    />
                    <ReferenceLine
                      y={data.thresholds.yellow}
                      stroke="#eab308"
                      strokeDasharray="3 3"
                      label={t('kri.statusYellow')}
                    />
                    <ReferenceLine
                      y={data.thresholds.red}
                      stroke="#dc2626"
                      strokeDasharray="3 3"
                      label={t('kri.statusRed')}
                    />
                    <Line
                      type="monotone"
                      dataKey="value"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                        {t('kri.colPeriod')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                        {t('kri.colValue')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                        {t('kri.colStatus')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                        {t('kri.colNotes')}
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-slate-500">
                        {t('kri.colBy')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {[...data.measurements].reverse().map((m) => (
                      <tr key={m.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                        <td className="px-4 py-2 text-slate-900 dark:text-white">
                          {m.period || m.measured_at?.slice(0, 10)}
                        </td>
                        <td className="px-4 py-2 font-bold text-slate-900 dark:text-white">
                          {m.value}
                        </td>
                        <td className="px-4 py-2">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusBadge[m.status]}`}
                          >
                            {m.status_display}
                          </span>
                        </td>
                        <td className="px-4 py-2 text-slate-500 max-w-[150px] truncate">
                          {m.notes || '—'}
                        </td>
                        <td className="px-4 py-2 text-slate-500">{m.measured_by_name || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
