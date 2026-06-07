/**
 * Backup & Export Management — Admin Panel
 *
 * Section 1: Data Export — real CSV / JSON downloads from live API data
 *   • Risk Register  (CSV + JSON)
 *   • Users          (CSV)
 *   • Departments    (CSV)
 *
 * Section 2: Database Backup — DB-level backups (backend not yet implemented;
 *   shows graceful empty state)
 */

import React, { useState } from 'react';
import {
  Database,
  Download,
  FileText,
  FileJson,
  Users,
  Building,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ShieldAlert,
  Clock,
  PackageOpen,
  TableProperties,
} from 'lucide-react';
import { departmentAPI, userAPI } from '../../services/systemAPI';
import { riskRegisterAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

// ── CSV / JSON download helpers ───────────────────────────────────────────────

function flattenRow(obj, prefix = '') {
  return Object.entries(obj).reduce((acc, [k, v]) => {
    const key = prefix ? `${prefix}_${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Date)) {
      Object.assign(acc, flattenRow(v, key));
    } else {
      acc[key] = v == null ? '' : String(v);
    }
    return acc;
  }, {});
}

function toCSV(rows) {
  if (!rows.length) return '';
  const flat = rows.map((r) => flattenRow(r));
  const headers = [...new Set(flat.flatMap(Object.keys))];
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return [
    headers.map(escape).join(','),
    ...flat.map((r) => headers.map((h) => escape(r[h] ?? '')).join(',')),
  ].join('\r\n');
}

function downloadBlob(content, filename, mime = 'text/plain') {
  const blob = new Blob(['\uFEFF' + content], { type: mime }); // BOM for Arabic in Excel
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

function datestamp() {
  return new Date().toISOString().slice(0, 10);
}

// ── Data fetchers ─────────────────────────────────────────────────────────────

async function fetchRisks() {
  const data = await riskRegisterAPI.getAll({ page_size: 1000 });
  return Array.isArray(data) ? data : data?.results || [];
}

async function fetchUsers() {
  const data = await userAPI.getUsers({ page_size: 1000 });
  return Array.isArray(data) ? data : data?.results || [];
}

async function fetchDepts() {
  const data = await departmentAPI.getDepartments();
  return Array.isArray(data) ? data : data?.results || [];
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ExportCard({ icon: Icon, title, subtitle, color, actions }) {
  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="mb-4 flex items-start gap-3">
        <div
          className={`flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl ${color}`}
        >
          <Icon className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-2">{actions}</div>
    </div>
  );
}

function ExportBtn({ label, icon: Icon, onClick, busy, busyText }) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
    >
      {busy ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Icon className="h-3.5 w-3.5" />}
      {busy ? busyText : label}
    </button>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────

export default function BackupManagementPage() {
  const { t } = useUI();
  const [busy, setBusy] = useState({});
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Generic runner: fetch → convert → download
  const run = (key, fetchFn, exportFn) => async () => {
    if (busy[key]) return;
    setBusy((p) => ({ ...p, [key]: true }));
    try {
      const rows = await fetchFn();
      if (!rows.length) {
        showToast(t('backup.noData'), 'warn');
        return;
      }
      exportFn(rows);
      showToast(t('backup.exportSuccess').replace('{count}', rows.length));
    } catch {
      showToast(t('backup.exportError'), 'error');
    } finally {
      setBusy((p) => ({ ...p, [key]: false }));
    }
  };

  // Risk Register
  const exportRisksCSV = run('risks_csv', fetchRisks, (rows) =>
    downloadBlob(toCSV(rows), `risk-register-${datestamp()}.csv`, 'text/csv;charset=utf-8;')
  );
  const exportRisksJSON = run('risks_json', fetchRisks, (rows) =>
    downloadBlob(
      JSON.stringify(rows, null, 2),
      `risk-register-${datestamp()}.json`,
      'application/json'
    )
  );

  // Users (strip password field for security)
  const exportUsersCSV = run('users_csv', fetchUsers, (rows) => {
    const safe = rows.map(({ password: _password, ...r }) => r);
    downloadBlob(toCSV(safe), `users-${datestamp()}.csv`, 'text/csv;charset=utf-8;');
  });

  // Departments
  const exportDeptsCSV = run('depts_csv', fetchDepts, (rows) =>
    downloadBlob(toCSV(rows), `departments-${datestamp()}.csv`, 'text/csv;charset=utf-8;')
  );

  return (
    <div className="space-y-8 p-6">
      {/* Toast notification */}
      {toast && (
        <div
          className={`fixed top-5 end-5 z-50 flex items-center gap-3 rounded-xl border px-4 py-3 shadow-lg ${
            toast.type === 'success'
              ? 'border-green-200 bg-green-50 text-green-800 dark:border-green-800 dark:bg-green-900/30 dark:text-green-300'
              : toast.type === 'warn'
                ? 'border-yellow-200 bg-yellow-50 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300'
                : 'border-red-200 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-900/30 dark:text-red-300'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
          ) : (
            <AlertCircle className="h-5 w-5 flex-shrink-0 text-yellow-500" />
          )}
          <span className="text-sm font-medium">{toast.msg}</span>
        </div>
      )}

      {/* Page header */}
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/10 dark:bg-emerald-500/20">
          <Download className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900 dark:text-white">
            {t('backup.pageTitle')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">{t('backup.pageSubtitle')}</p>
        </div>
      </div>

      {/* ── Section 1: Data Export ────────────────────────────────────────── */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <TableProperties className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h2 className="text-base font-semibold text-slate-700 dark:text-slate-200">
            {t('backup.dataExportSection')}
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {/* Risk Register */}
          <ExportCard
            icon={ShieldAlert}
            title={t('backup.riskRegisterTitle')}
            subtitle={t('backup.riskRegisterDesc')}
            color="bg-rose-500"
            actions={
              <>
                <ExportBtn
                  label="CSV"
                  icon={FileText}
                  busy={busy.risks_csv}
                  onClick={exportRisksCSV}
                  busyText={t('backup.exporting')}
                />
                <ExportBtn
                  label="JSON"
                  icon={FileJson}
                  busy={busy.risks_json}
                  onClick={exportRisksJSON}
                  busyText={t('backup.exporting')}
                />
              </>
            }
          />

          {/* Users */}
          <ExportCard
            icon={Users}
            title={t('backup.userListTitle')}
            subtitle={t('backup.userListDesc')}
            color="bg-sky-500"
            actions={
              <ExportBtn
                label="CSV"
                icon={FileText}
                busy={busy.users_csv}
                onClick={exportUsersCSV}
                busyText={t('backup.exporting')}
              />
            }
          />

          {/* Departments */}
          <ExportCard
            icon={Building}
            title={t('backup.departmentsTitle')}
            subtitle={t('backup.departmentsDesc')}
            color="bg-indigo-500"
            actions={
              <ExportBtn
                label="CSV"
                icon={FileText}
                busy={busy.depts_csv}
                onClick={exportDeptsCSV}
                busyText={t('backup.exporting')}
              />
            }
          />
        </div>

        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">{t('backup.footnote')}</p>
      </section>

      {/* ── Section 2: Database Backup ────────────────────────────────────── */}
      <section>
        <div className="mb-4 flex items-center gap-2">
          <Database className="h-4 w-4 text-slate-500 dark:text-slate-400" />
          <h2 className="text-base font-semibold text-slate-700 dark:text-slate-200">
            {t('backup.dbSection')}
          </h2>
        </div>

        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center dark:border-slate-600 dark:bg-slate-800/50">
          <PackageOpen className="mx-auto mb-3 h-12 w-12 text-slate-300 dark:text-slate-600" />
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {t('backup.dbNotEnabled')}
          </p>
          <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
            {t('backup.dbNotEnabledDesc')}
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-700 dark:bg-amber-900/20 dark:text-amber-300">
            <Clock className="h-4 w-4" />
            {t('backup.dbRecommendation')}
          </div>
        </div>
      </section>
    </div>
  );
}
