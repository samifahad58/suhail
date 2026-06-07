import { useState, useEffect, useCallback } from 'react';
import {
  AlertTriangle,
  Plus,
  RefreshCw,
  X,
  CheckCircle2,
  Loader2,
  Download,
  Activity,
  Clock,
  BarChart3,
} from 'lucide-react';
import { useUI } from '../context/useUI';
import { kriAPI, riskAPI } from '../services/api';

import KRICard from './kri/KRICard';
import { KRIFormModal, RecordMeasurementModal, HistoryModal } from './kri/KRIModals';

// ── Toast ─────────────────────────────────────────────────────────────────────

function Toast({ toast, onClose }) {
  if (!toast) return null;
  const cls =
    toast.type === 'success'
      ? 'bg-green-50 border-green-200 text-green-800 dark:bg-green-900/30 dark:border-green-800 dark:text-green-300'
      : 'bg-red-50 border-red-200 text-red-800 dark:bg-red-900/30 dark:border-red-800 dark:text-red-300';
  return (
    <div
      className={`fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border max-w-sm ${cls}`}
    >
      {toast.type === 'success' ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      )}
      <p className="text-sm font-medium flex-1">{toast.message}</p>
      <button onClick={onClose}>
        <X className="h-4 w-4 opacity-60 hover:opacity-100" />
      </button>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function KRIDashboardPage() {
  const { t } = useUI();

  const [kris, setKris] = useState([]);
  const [dashboard, setDashboard] = useState(null);
  const [risks, setRisks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const [showForm, setShowForm] = useState(false);
  const [editKRI, setEditKRI] = useState(null);
  const [measureKRI, setMeasureKRI] = useState(null);
  const [historyKRI, setHistoryKRI] = useState(null);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const [krisData, dashData, risksData, usersData] = await Promise.allSettled([
        kriAPI.getAll({ active: 'true' }),
        kriAPI.getDashboard(),
        riskAPI.getRisks(),
        import('../services/systemAPI').then((m) => m.userAPI.getUsers()),
      ]);
      if (krisData.status === 'fulfilled') {
        const d = krisData.value;
        setKris(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (dashData.status === 'fulfilled') setDashboard(dashData.value);
      if (risksData.status === 'fulfilled') {
        const d = risksData.value;
        setRisks(Array.isArray(d) ? d : (d?.results ?? []));
      }
      if (usersData.status === 'fulfilled') {
        const d = usersData.value;
        setUsers(Array.isArray(d) ? d : (d?.results ?? []));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredKRIs = kris.filter((k) => {
    if (statusFilter && k.current_status !== statusFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        k.name.toLowerCase().includes(q) ||
        k.risk_title?.toLowerCase().includes(q) ||
        k.name_en?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleExportExcel = useCallback(async () => {
    // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
    const XLSX = await import('xlsx');
    const rows = kris.map((k) => ({
      [t('kri.name')]: k.name,
      [t('kri.risk')]: k.risk_title,
      [t('kri.owner')]: k.owner_name,
      [t('kri.unit')]: k.unit_display,
      [t('kri.frequency')]: k.frequency_display,
      [t('kri.thresholdGreen')]: k.threshold_green,
      [t('kri.thresholdYellow')]: k.threshold_yellow,
      [t('kri.thresholdRed')]: k.threshold_red,
      [t('kri.currentValue')]: k.current_value,
      [t('kri.status')]: k.current_status_display,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'KRI');
    XLSX.writeFile(wb, `suhail-kri-report-${new Date().toISOString().split('T')[0]}.xlsx`);
  }, [kris, t]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 p-6">
        <RefreshCw className="h-6 w-6 animate-spin text-blue-500 me-2" />
        <span className="text-slate-500">{t('kri.loading')}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6" dir="rtl">
      <Toast toast={toast} onClose={() => setToast(null)} />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{t('kri.title')}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{t('kri.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExportExcel}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <Download className="h-4 w-4" /> Excel
          </button>
          <button
            onClick={() => fetchData()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-600 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={() => {
              setEditKRI(null);
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium transition"
          >
            <Plus className="h-4 w-4" /> {t('kri.addNew')}
          </button>
        </div>
      </div>

      {/* Stat Cards */}
      {dashboard && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            {
              label: t('kri.total'),
              value: dashboard.total,
              icon: BarChart3,
              color: 'text-blue-600',
              bg: 'bg-blue-50 dark:bg-blue-900/20',
            },
            {
              label: t('kri.statusGreen'),
              value: dashboard.green,
              icon: CheckCircle2,
              color: 'text-green-600',
              bg: 'bg-green-50 dark:bg-green-900/20',
            },
            {
              label: t('kri.statusYellow'),
              value: dashboard.yellow,
              icon: AlertTriangle,
              color: 'text-yellow-600',
              bg: 'bg-yellow-50 dark:bg-yellow-900/20',
            },
            {
              label: t('kri.statusRed'),
              value: dashboard.red,
              icon: AlertTriangle,
              color: 'text-red-600',
              bg: 'bg-red-50 dark:bg-red-900/20',
            },
            {
              label: t('kri.statusNone'),
              value: dashboard.not_measured,
              icon: Clock,
              color: 'text-gray-500',
              bg: 'bg-gray-50 dark:bg-gray-800',
            },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className={`rounded-xl p-4 ${bg}`}>
              <div className="flex items-center gap-2 mb-2">
                <Icon className={`h-5 w-5 ${color}`} />
                <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  {label}
                </span>
              </div>
              <p className={`text-2xl font-bold ${color}`}>{value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Critical Alerts */}
      {dashboard?.critical_kris?.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-4">
          <h3 className="font-bold text-red-700 dark:text-red-300 mb-2 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" /> {t('kri.critical')}
          </h3>
          {dashboard.critical_kris.map((k) => (
            <div
              key={k.id}
              className="flex justify-between items-center py-2 border-b border-red-100 dark:border-red-800 last:border-0"
            >
              <span className="text-red-800 dark:text-red-200">{k.name}</span>
              <span className="font-bold text-red-600 dark:text-red-400">
                {k.current_value} {k.unit_display}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Overdue Alerts */}
      {dashboard?.overdue_kris?.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-xl p-4">
          <h3 className="font-bold text-yellow-700 dark:text-yellow-300 mb-2 flex items-center gap-2">
            <Clock className="w-5 h-5" /> {t('kri.overdue')}
          </h3>
          {dashboard.overdue_kris.map((k) => (
            <div
              key={k.id}
              className="flex justify-between items-center py-2 border-b border-yellow-100 dark:border-yellow-800 last:border-0"
            >
              <span className="text-yellow-800 dark:text-yellow-200">{k.name}</span>
              <span className="text-sm text-yellow-600 dark:text-yellow-400">
                {k.frequency_display}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <input
          type="text"
          placeholder={t('kri.search')}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500 w-64"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">{t('kri.allStatuses')}</option>
          <option value="green">{t('kri.statusGreen')}</option>
          <option value="yellow">{t('kri.statusYellow')}</option>
          <option value="red">{t('kri.statusRed')}</option>
          <option value="none">{t('kri.statusNone')}</option>
        </select>
      </div>

      {/* KRI Cards Grid */}
      {filteredKRIs.length === 0 ? (
        <div className="text-center py-16">
          <Activity className="h-12 w-12 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400">{t('kri.noKRIs')}</p>
          <button
            onClick={() => {
              setEditKRI(null);
              setShowForm(true);
            }}
            className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
          >
            <Plus className="h-4 w-4 inline me-1" /> {t('kri.addNew')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredKRIs.map((k) => (
            <KRICard
              key={k.id}
              kri={k}
              t={t}
              onRecordMeasurement={setMeasureKRI}
              onViewHistory={setHistoryKRI}
              onEdit={(kr) => {
                setEditKRI(kr);
                setShowForm(true);
              }}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showForm && (
        <KRIFormModal
          kri={editKRI}
          risks={risks}
          users={users}
          t={t}
          onSave={() => {
            setShowForm(false);
            setEditKRI(null);
            showToast(t('kri.measurementRecorded'));
            fetchData();
          }}
          onClose={() => {
            setShowForm(false);
            setEditKRI(null);
          }}
        />
      )}
      {measureKRI && (
        <RecordMeasurementModal
          kri={measureKRI}
          t={t}
          onSave={() => {
            showToast(t('kri.measurementRecorded'));
            fetchData();
          }}
          onClose={() => setMeasureKRI(null)}
        />
      )}
      {historyKRI && <HistoryModal kri={historyKRI} t={t} onClose={() => setHistoryKRI(null)} />}
    </div>
  );
}
