import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  FileText,
  Settings,
  CheckCircle,
  Gauge,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useUI } from '../context/useUI';
import { riskAppetiteAPI } from '../services/riskAPI';
import SettingsModal from './risk-appetite/SettingsModal';
import { ScoreGauge, ThresholdCard } from './risk-appetite/AppetiteWidgets';

const severityClass = (sev) => {
  if (sev === 'critical') return 'bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800';
  if (sev === 'high')
    return 'bg-orange-50 border-orange-200 dark:bg-orange-900/20 dark:border-orange-800';
  return 'bg-yellow-50 border-yellow-200 dark:bg-yellow-900/20 dark:border-yellow-800';
};

const severityIconClass = (sev) => {
  if (sev === 'critical') return 'text-red-600 dark:text-red-400';
  if (sev === 'high') return 'text-orange-600 dark:text-orange-400';
  return 'text-yellow-600 dark:text-yellow-400';
};

export default function RiskAppetitePage() {
  const { t, isRtl } = useUI();

  const [appetite, setAppetite] = useState(null);
  const [violations, setViolations] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [activeRes, violRes, allRes] = await Promise.allSettled([
        riskAppetiteAPI.getActive(),
        riskAppetiteAPI.getViolations(),
        riskAppetiteAPI.getAll(),
      ]);
      if (activeRes.status === 'fulfilled') setAppetite(activeRes.value);
      if (violRes.status === 'fulfilled') setViolations(violRes.value?.violations || []);
      if (allRes.status === 'fulfilled') {
        const all = Array.isArray(allRes.value) ? allRes.value : allRes.value?.results || [];
        setHistory(all);
      }
    } catch {
      /* ignore */
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleSave = async (formData) => {
    if (appetite?.id) {
      await riskAppetiteAPI.update(appetite.id, formData);
    } else {
      await riskAppetiteAPI.create(formData);
    }
    await load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
              {t('appetite.title')}
            </h1>
            {appetite ? (
              <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full font-medium">
                {t('common.active') || 'Active'}
              </span>
            ) : (
              <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full font-medium">
                {t('appetite.notConfigured').split('—')[0]}
              </span>
            )}
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {t('appetite.subtitle')}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleRefresh}
            className="flex items-center gap-2 px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg text-sm text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            <Settings className="w-4 h-4" />
            {t('appetite.settings')}
          </button>
        </div>
      </div>

      {/* Not configured */}
      {!appetite && (
        <div className="bg-slate-50 dark:bg-slate-800 border border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-10 text-center">
          <Gauge className="w-12 h-12 mx-auto text-slate-400 mb-3" />
          <p className="text-slate-500 dark:text-slate-400 text-sm">
            {t('appetite.notConfigured')}
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="mt-4 px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            {t('appetite.settings')}
          </button>
        </div>
      )}

      {appetite && (
        <>
          {/* Violations */}
          {violations.length > 0 ? (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-500" />
                {t('appetite.violations')}
              </h2>
              {violations.map((v, i) => (
                <div
                  key={i}
                  className={`rounded-lg border p-4 flex items-start gap-3 ${severityClass(v.severity)}`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 flex-shrink-0 mt-0.5 ${severityIconClass(v.severity)}`}
                  />
                  <div>
                    <p className="font-medium text-slate-800 dark:text-slate-200 text-sm">
                      {v.message}
                    </p>
                    {v.limit && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        الحالي: {v.count} / الحد: {v.limit}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-lg border border-emerald-200 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-900/20 p-4">
              <CheckCircle className="w-5 h-5 text-emerald-600 dark:text-emerald-400 flex-shrink-0" />
              <p className="text-sm font-medium text-emerald-800 dark:text-emerald-300">
                {t('appetite.noViolations')}
              </p>
            </div>
          )}

          {/* Appetite Statement */}
          {appetite.appetite_statement && (
            <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-200 dark:border-blue-800 p-6">
              <h3 className="font-bold text-blue-800 dark:text-blue-300 mb-3 flex items-center gap-2 text-sm">
                <FileText className="w-4 h-4" />
                {t('appetite.statement')}
              </h3>
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-line text-sm leading-relaxed">
                {appetite.appetite_statement}
              </p>
              {appetite.appetite_statement_en && (
                <p
                  className="text-xs text-slate-500 dark:text-slate-400 mt-3 italic border-t border-blue-200 dark:border-blue-700 pt-3"
                  dir="ltr"
                >
                  {appetite.appetite_statement_en}
                </p>
              )}
              {(appetite.approved_by_name || appetite.approved_date) && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-3">
                  {t('appetite.approvedBy')}: {appetite.approved_by_name}
                  {appetite.approved_date && ` — ${appetite.approved_date}`}
                </p>
              )}
              {appetite.review_date && (
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t('appetite.reviewDate')}: {appetite.review_date}
                </p>
              )}
            </div>
          )}

          {/* Score Gauges */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-6 space-y-5">
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              {t('appetite.subtitle')}
            </h3>
            <ScoreGauge label={t('appetite.maxAcceptable')} value={appetite.max_acceptable_score} />
            <ScoreGauge label={t('appetite.maxResidual')} value={appetite.max_residual_score} />
          </div>

          {/* Threshold Cards — score levels */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              حدود المستويات
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <ThresholdCard
                label={t('appetite.criticalThreshold')}
                limit={appetite.critical_threshold}
                current={null}
                color="red"
              />
              <ThresholdCard
                label={t('appetite.highThreshold')}
                limit={appetite.high_threshold}
                current={null}
                color="orange"
              />
              <ThresholdCard
                label={t('appetite.mediumThreshold')}
                limit={appetite.medium_threshold}
                current={null}
                color="blue"
              />
            </div>
          </div>

          {/* Threshold Cards — open counts */}
          <div>
            <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-3">
              حدود الأعداد المفتوحة
            </h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <ThresholdCard
                label={t('appetite.maxCritical')}
                limit={appetite.max_open_critical}
                current={violations.find((v) => v.type === 'too_many_critical')?.count ?? null}
                color="red"
              />
              <ThresholdCard
                label={t('appetite.maxHigh')}
                limit={appetite.max_open_high}
                current={violations.find((v) => v.type === 'too_many_high')?.count ?? null}
                color="orange"
              />
              <ThresholdCard
                label={t('appetite.maxTotal')}
                limit={appetite.max_total_open}
                current={violations.find((v) => v.type === 'too_many_total')?.count ?? null}
                color="blue"
              />
            </div>
          </div>

          {/* Enforcement badge */}
          <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4 flex items-center gap-4">
            <Settings className="w-6 h-6 text-slate-400 flex-shrink-0" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t('appetite.enforcement')}
              </p>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">
                {t(`appetite.${appetite.enforcement}`)}
              </p>
            </div>
          </div>

          {/* History */}
          {history.length > 1 && (
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
                <h3 className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  سجل التغييرات
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 dark:bg-slate-700/50">
                    <tr>
                      <th className="px-4 py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                        التاريخ
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                        الحد المقبول
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                        الحد المتبقي
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                        السياسة
                      </th>
                      <th className="px-4 py-3 text-start text-xs font-medium text-slate-500 dark:text-slate-400">
                        الحالة
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                    {history.map((h) => (
                      <tr key={h.id} className="hover:bg-slate-50 dark:hover:bg-slate-700/30">
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {h.created_at?.split('T')[0]}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {h.max_acceptable_score}
                        </td>
                        <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                          {h.max_residual_score}
                        </td>
                        <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                          {h.enforcement_display || h.enforcement}
                        </td>
                        <td className="px-4 py-3">
                          {h.is_active ? (
                            <span className="text-xs bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 px-2 py-0.5 rounded-full">
                              نشط
                            </span>
                          ) : (
                            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">
                              قديم
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* Settings Modal */}
      {showModal && (
        <SettingsModal
          appetite={appetite}
          onSave={handleSave}
          onClose={() => setShowModal(false)}
          t={t}
        />
      )}
    </div>
  );
}
