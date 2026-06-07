import { useState, useEffect, useCallback } from 'react';
import {
  Shield,
  Target,
  TrendingUp,
  AlertTriangle,
  FileCheck,
  CheckSquare,
  Plus,
  Loader2,
  AlertCircle,
  BarChart2,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { useUI } from '../context/useUI';
import { strategyAPI, userAPI, riskAPI, complianceAPI, acknowledgmentAPI } from '../services/api';
import {
  KpiCard,
  ProgressModal,
  DeleteConfirm,
  ObjectiveCard,
  ProgressChart,
} from './strategy/StrategyComponents';
import { ObjectiveModal } from './strategy/ObjectiveModal';

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function StrategyPage() {
  const { t } = useUI();

  // KPI state
  const [kpisLoading, setKpisLoading] = useState(true);
  const [kpis, setKpis] = useState({
    totalRisks: '—',
    criticalRisks: '—',
    compliancePct: '—',
    ackRate: '—',
  });

  // Objectives state
  const [objectives, setObjectives] = useState([]);
  const [objLoading, setObjLoading] = useState(true);
  const [objError, setObjError] = useState(null);
  const [users, setUsers] = useState([]);
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null); // { mode, obj }
  const [progressModal, setProgressModal] = useState(null); // obj
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [showChart, setShowChart] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  // ── Fetch KPIs ────────────────────────────────────────────────────────────────

  useEffect(() => {
    Promise.allSettled([
      riskAPI.getRisks({ page_size: 1 }),
      riskAPI.getRisks({ severity: 'critical', page_size: 1 }),
      complianceAPI.getFrameworks(),
      acknowledgmentAPI.getStats(),
    ])
      .then(([totalRes, criticalRes, frameworksRes, statsRes]) => {
        const totalRisks =
          totalRes.status === 'fulfilled'
            ? (totalRes.value?.count ??
              (Array.isArray(totalRes.value) ? totalRes.value.length : '—'))
            : '—';
        const criticalRisks =
          criticalRes.status === 'fulfilled'
            ? (criticalRes.value?.count ??
              (Array.isArray(criticalRes.value) ? criticalRes.value.length : '—'))
            : '—';
        let compliancePct = '—';
        if (frameworksRes.status === 'fulfilled') {
          const fw = Array.isArray(frameworksRes.value)
            ? frameworksRes.value
            : frameworksRes.value?.results || [];
          if (fw.length > 0) {
            const avg = fw.reduce((s, f) => s + (f.compliance_percentage ?? 0), 0) / fw.length;
            compliancePct = `${Math.round(avg)}%`;
          }
        }
        let ackRate = '—';
        if (statsRes.status === 'fulfilled' && statsRes.value) {
          const s = statsRes.value;
          if (s.total > 0) ackRate = `${Math.round((s.acknowledged / s.total) * 100)}%`;
        }
        setKpis({ totalRisks, criticalRisks, compliancePct, ackRate });
      })
      .finally(() => setKpisLoading(false));
  }, []);

  // ── Fetch Objectives + Users ──────────────────────────────────────────────────

  const loadObjectives = useCallback(async () => {
    setObjLoading(true);
    setObjError(null);
    try {
      const [objs, usersData] = await Promise.all([
        strategyAPI.getObjectives(),
        userAPI.getUsers ? userAPI.getUsers() : Promise.resolve([]),
      ]);
      setObjectives(Array.isArray(objs) ? objs : objs.results || []);
      const ul = Array.isArray(usersData) ? usersData : usersData.results || [];
      setUsers(ul);
    } catch {
      setObjError(t('strategyPage.loadError'));
    } finally {
      setObjLoading(false);
    }
  }, [t]);

  useEffect(() => {
    loadObjectives();
  }, [loadObjectives]);

  // ── CRUD handlers ─────────────────────────────────────────────────────────────

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        await strategyAPI.createObjective(payload);
        showToast(t('strategyPage.created'));
      } else {
        await strategyAPI.updateObjective(modal.obj.id, payload);
        showToast(t('strategyPage.updated'));
      }
      setModal(null);
      loadObjectives();
    } catch {
      showToast(t('strategyPage.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleProgressSave = async (data) => {
    setSaving(true);
    try {
      await strategyAPI.updateProgress(progressModal.id, data);
      showToast(t('strategyPage.updated'));
      setProgressModal(null);
      loadObjectives();
    } catch {
      showToast(t('strategyPage.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await strategyAPI.deleteObjective(deleteTarget.id);
      showToast(t('strategyPage.deleted'));
      setDeleteTarget(null);
      loadObjectives();
    } catch {
      showToast(t('strategyPage.deleteError'));
    } finally {
      setDeleting(false);
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('strategyPage.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('strategyPage.subtitle')}
          </p>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div className="rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 px-4 py-3 text-sm text-sky-700 dark:text-sky-300">
          {toast}
        </div>
      )}

      {/* Vision & Mission */}
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-blue-50 to-sky-50 p-5 dark:from-blue-900/20 dark:to-sky-900/10 dark:border-slate-700/70">
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <h3 className="font-bold text-slate-900 dark:text-white">{t('strategyPage.vision')}</h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('strategyPage.visionText')}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 p-5 dark:from-emerald-900/20 dark:to-teal-900/10 dark:border-slate-700/70">
          <div className="flex items-center gap-2 mb-2">
            <Target className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <h3 className="font-bold text-slate-900 dark:text-white">
              {t('strategyPage.mission')}
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            {t('strategyPage.missionText')}
          </p>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          icon={TrendingUp}
          color="blue"
          value={kpis.totalRisks}
          label={t('strategyPage.kpiTotalRisks')}
          loading={kpisLoading}
        />
        <KpiCard
          icon={AlertTriangle}
          color="red"
          value={kpis.criticalRisks}
          label={t('strategyPage.kpiCriticalRisks')}
          loading={kpisLoading}
        />
        <KpiCard
          icon={FileCheck}
          color="emerald"
          value={kpis.compliancePct}
          label={t('strategyPage.kpiCompliance')}
          loading={kpisLoading}
        />
        <KpiCard
          icon={CheckSquare}
          color="amber"
          value={kpis.ackRate}
          label={t('strategyPage.kpiAckRate')}
          loading={kpisLoading}
        />
      </div>

      {/* Objectives section */}
      <PageCard
        title={t('strategyPage.cardTitle')}
        subtitle={t('strategyPage.cardSubtitle')}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowChart((v) => !v)}
              className="inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-600 shadow-sm transition hover:border-sky-400 hover:text-sky-600 dark:border-slate-700/70 dark:bg-slate-900/80 dark:text-slate-300"
            >
              <BarChart2 className="h-3.5 w-3.5" />
              {showChart ? t('strategyPage.hideChart') : t('strategyPage.showChart')}
            </button>
            <button
              type="button"
              onClick={() => setModal({ mode: 'add', obj: null })}
              className="inline-flex items-center gap-1 rounded-full bg-sky-600 hover:bg-sky-700 px-3 py-1.5 text-xs font-bold text-white shadow-sm transition"
            >
              <Plus className="h-3.5 w-3.5" />
              {t('strategyPage.addObjective')}
            </button>
          </div>
        }
      >
        {/* Progress chart */}
        {showChart && objectives.length > 0 && (
          <div className="mb-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 p-4">
            <ProgressChart objectives={objectives} t={t} />
          </div>
        )}

        {/* Loading / Error / Empty */}
        {objLoading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
            <Loader2 className="animate-spin h-5 w-5" />
            <span>{t('common.loading')}</span>
          </div>
        ) : objError ? (
          <div className="flex flex-col items-center gap-3 py-12 text-red-500">
            <AlertCircle className="h-8 w-8" />
            <p>{objError}</p>
          </div>
        ) : objectives.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-slate-400 text-center">
            <Target className="h-10 w-10" />
            <p>{t('strategyPage.noObjectives')}</p>
            <button
              onClick={() => setModal({ mode: 'add', obj: null })}
              className="text-sm text-sky-500 hover:underline"
            >
              {t('strategyPage.addFirst')}
            </button>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {objectives.map((obj, i) => (
              <ObjectiveCard
                key={obj.id}
                obj={obj}
                index={i}
                onEdit={(o) => setModal({ mode: 'edit', obj: o })}
                onDelete={(o) => setDeleteTarget(o)}
                onUpdateProgress={(o) => setProgressModal(o)}
              />
            ))}
          </div>
        )}
      </PageCard>

      {/* Modals */}
      {modal && (
        <ObjectiveModal
          mode={modal.mode}
          obj={modal.obj}
          users={users}
          onSave={handleSave}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}
      {progressModal && (
        <ProgressModal
          obj={progressModal}
          onSave={handleProgressSave}
          onClose={() => setProgressModal(null)}
          saving={saving}
        />
      )}
      {deleteTarget && (
        <DeleteConfirm
          obj={deleteTarget}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}
    </div>
  );
}
