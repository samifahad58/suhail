/**
 * F-10 — Visual Permissions Dashboard
 * Read-only role × module matrix + tree view for admins.
 */
import { useState, useEffect } from 'react';
import {
  Shield,
  ShieldCheck,
  Users,
  RefreshCw,
  AlertTriangle,
  ChevronDown,
  ChevronRight,
  Eye,
  Plus,
  Pencil,
  Trash2,
  Lock,
} from 'lucide-react';
import { useUI } from '../../context/useUI';
import { permissionsMapAPI } from '../../services/systemAPI';

// ── Level → colours ───────────────────────────────────────────────────────────
const LEVEL_STYLES = {
  full: 'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300',
  executive:
    'bg-purple-100 text-purple-700 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300',
  specialist: 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300',
  owner: 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300',
  readonly: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
};

const ACTION_ICONS = { view: Eye, add: Plus, change: Pencil, delete: Trash2 };
const ACTION_COLORS = {
  view: 'text-sky-500',
  add: 'text-emerald-500',
  change: 'text-amber-500',
  delete: 'text-red-500',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function countGranted(modules) {
  let granted = 0,
    total = 0;
  Object.values(modules || {}).forEach((actions) => {
    Object.values(actions).forEach((v) => {
      total++;
      if (v) granted++;
    });
  });
  return { granted, total };
}

// ── Matrix View ───────────────────────────────────────────────────────────────
function MatrixView({ roles, modules, actions, t }) {
  const roleEntries = Object.entries(roles);
  const moduleEntries = Object.entries(modules);
  const actionEntries = Object.entries(actions);

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            {/* Role headers */}
            <tr className="bg-slate-800 text-white">
              <th
                rowSpan={2}
                className="sticky right-0 z-20 bg-slate-800 px-4 py-3 text-right text-xs font-bold uppercase tracking-wider w-44 border-l border-slate-600"
              >
                {t('admin.permissions.module')} / {t('admin.permissions.role')}
              </th>
              {roleEntries.map(([key, role]) => (
                <th
                  key={key}
                  colSpan={actionEntries.length}
                  className="px-3 py-3 text-center border-l border-slate-600 min-w-[7rem]"
                >
                  <div className="text-xs font-semibold">{role.name_ar}</div>
                  <div className="flex items-center justify-center gap-1 mt-0.5">
                    <Users className="h-3 w-3 text-slate-400" />
                    <span className="text-[10px] text-slate-300">{role.user_count}</span>
                  </div>
                </th>
              ))}
            </tr>
            {/* Action sub-headers */}
            <tr className="bg-slate-700 border-b-2 border-slate-600">
              {roleEntries.map(([roleKey]) =>
                actionEntries.map(([actKey]) => {
                  const Icon = ACTION_ICONS[actKey] || Eye;
                  return (
                    <th
                      key={`${roleKey}-${actKey}`}
                      className="px-1 py-2 border-l border-slate-600"
                      title={actions[actKey]?.name_ar}
                    >
                      <Icon
                        className={`h-3.5 w-3.5 mx-auto ${ACTION_COLORS[actKey] || 'text-slate-300'}`}
                      />
                    </th>
                  );
                })
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {moduleEntries.map(([modKey, mod], mIdx) => (
              <tr
                key={modKey}
                className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                  mIdx % 2 === 0
                    ? 'bg-white dark:bg-slate-900'
                    : 'bg-slate-50/40 dark:bg-slate-800/20'
                }`}
              >
                {/* Module name — sticky right column */}
                <td className="sticky right-0 z-10 px-4 py-3 font-medium text-slate-800 dark:text-slate-200 border-l border-slate-200 dark:border-slate-700 bg-inherit text-xs">
                  {mod.name_ar}
                </td>
                {/* Permission cells */}
                {roleEntries.map(([roleKey, role]) => {
                  const isAdmin = roleKey === 'admin';
                  return actionEntries.map(([actKey]) => {
                    const granted = isAdmin ? true : !!role.modules?.[modKey]?.[actKey];
                    return (
                      <td
                        key={`${roleKey}-${modKey}-${actKey}`}
                        className="border-l border-slate-100 dark:border-slate-700/50 px-1 py-3 text-center"
                      >
                        {isAdmin ? (
                          <Lock
                            className="h-4 w-4 mx-auto text-emerald-500"
                            title="Admin — full access"
                          />
                        ) : granted ? (
                          <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                            <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                              ✓
                            </span>
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600 text-sm">—</span>
                        )}
                      </td>
                    );
                  });
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 border-t border-slate-200 dark:border-slate-700 px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {t('admin.permissions.legend')}:
        </span>
        <span className="flex items-center gap-1.5">
          <span className="inline-flex items-center justify-center h-4 w-4 rounded-full bg-emerald-100">
            <span className="text-emerald-600 text-xs font-bold">✓</span>
          </span>
          {t('admin.permissions.allowed')}
        </span>
        <span className="flex items-center gap-1.5">
          <Lock className="h-3.5 w-3.5 text-emerald-500" /> Admin
        </span>
        <span className="flex items-center gap-1.5">
          <span className="text-slate-300 font-bold">—</span>
          {t('admin.permissions.denied')}
        </span>
      </div>
    </div>
  );
}

// ── Tree View ─────────────────────────────────────────────────────────────────
function TreeView({ roles, modules, actions, t }) {
  const [openRoles, setOpenRoles] = useState({});
  const toggle = (key) => setOpenRoles((prev) => ({ ...prev, [key]: !prev[key] }));

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      {Object.entries(roles).map(([key, role]) => {
        const { granted, total } = countGranted(role.modules);
        const pct = total ? Math.round((granted / total) * 100) : 0;
        const isOpen = !!openRoles[key];
        const isAdmin = key === 'admin';

        return (
          <div
            key={key}
            className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 overflow-hidden shadow-sm"
          >
            {/* Card header */}
            <button
              type="button"
              onClick={() => toggle(key)}
              className="w-full flex items-center gap-3 p-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${LEVEL_STYLES[role.level] || LEVEL_STYLES.readonly}`}
              >
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-slate-900 dark:text-white text-sm truncate">
                  {role.name_ar}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {role.name_en}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="flex items-center gap-1 text-xs text-slate-500">
                  <Users className="h-3 w-3" /> {role.user_count}
                </span>
                {isOpen ? (
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-400" />
                )}
              </div>
            </button>

            {/* Progress bar */}
            <div className="px-4 pb-2">
              <div className="flex justify-between text-xs text-slate-500 mb-1">
                <span>
                  {isAdmin
                    ? t('admin.permissions.fullAccess')
                    : `${granted}/${total} ${t('admin.permissions.allowed')}`}
                </span>
                <span className="font-semibold">{isAdmin ? '100' : pct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-slate-100 dark:bg-slate-700">
                <div
                  className={`h-1.5 rounded-full transition-all ${isAdmin ? 'bg-red-500' : 'bg-emerald-500'}`}
                  style={{ width: `${isAdmin ? 100 : pct}%` }}
                />
              </div>
            </div>

            {/* Module breakdown (collapsible) */}
            {isOpen && (
              <div className="border-t border-slate-100 dark:border-slate-700 px-4 py-3 space-y-2">
                {Object.entries(modules).map(([modKey, mod]) => {
                  const modPerms = isAdmin
                    ? Object.fromEntries(Object.keys(actions).map((a) => [a, true]))
                    : role.modules?.[modKey] || {};
                  const grantedActs = Object.entries(modPerms).filter(([, v]) => v);

                  return (
                    <div key={modKey} className="flex items-start justify-between gap-2">
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300 shrink-0">
                        {mod.name_ar}
                      </span>
                      <div className="flex flex-wrap gap-1 justify-end">
                        {grantedActs.length > 0 ? (
                          grantedActs.map(([actKey]) => {
                            const Icon = ACTION_ICONS[actKey] || Eye;
                            return (
                              <span
                                key={actKey}
                                title={actions[actKey]?.name_ar}
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                              >
                                <Icon className="h-2.5 w-2.5" />
                                {actions[actKey]?.name_ar}
                              </span>
                            );
                          })
                        ) : (
                          <span className="text-[10px] text-slate-400">
                            {t('admin.permissions.noAccess')}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Role Detail View ──────────────────────────────────────────────────────────
function RoleView({ roles, modules, actions, t }) {
  const [selected, setSelected] = useState(Object.keys(roles)[0] || '');
  const role = roles[selected];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Role selector */}
      <div className="space-y-2">
        {Object.entries(roles).map(([key, r]) => {
          const { granted, total } = countGranted(r.modules);
          const pct = key === 'admin' ? 100 : total ? Math.round((granted / total) * 100) : 0;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelected(key)}
              className={`w-full flex items-center gap-3 rounded-xl border px-4 py-3 text-right transition-all ${
                selected === key
                  ? 'border-purple-400 bg-purple-50 dark:bg-purple-900/20 dark:border-purple-600 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-slate-300'
              }`}
            >
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border ${LEVEL_STYLES[r.level] || LEVEL_STYLES.readonly}`}
              >
                <Shield className="h-4 w-4" />
              </div>
              <div className="flex-1 min-w-0 text-right">
                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                  {r.name_ar}
                </p>
                <p className="text-xs text-slate-500">
                  {r.user_count} {t('admin.permissions.users')}
                </p>
              </div>
              <span
                className={`text-xs font-bold ${key === 'admin' ? 'text-red-500' : 'text-emerald-600'}`}
              >
                {pct}%
              </span>
            </button>
          );
        })}
      </div>

      {/* Detail panel */}
      {role && (
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
          <div
            className={`px-6 py-4 border-b border-slate-200 dark:border-slate-700 flex items-center gap-4`}
          >
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-xl border-2 ${LEVEL_STYLES[role.level] || LEVEL_STYLES.readonly}`}
            >
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">{role.name_ar}</h3>
              <p className="text-sm text-slate-500">
                {role.name_en} · {role.user_count} {t('admin.permissions.users')}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-700">
                  <th className="px-4 py-3 text-right text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    {t('admin.permissions.module')}
                  </th>
                  {Object.entries(actions).map(([actKey, act]) => (
                    <th
                      key={actKey}
                      className="px-3 py-3 text-center text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                    >
                      {act.name_ar}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {Object.entries(modules).map(([modKey, mod]) => {
                  const isAdmin = selected === 'admin';
                  return (
                    <tr
                      key={modKey}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200 text-xs">
                        {mod.name_ar}
                      </td>
                      {Object.entries(actions).map(([actKey]) => {
                        const granted = isAdmin ? true : !!role.modules?.[modKey]?.[actKey];
                        return (
                          <td key={actKey} className="px-3 py-3 text-center">
                            {isAdmin ? (
                              <Lock className="h-4 w-4 mx-auto text-emerald-500" />
                            ) : granted ? (
                              <span className="inline-flex items-center justify-center h-5 w-5 rounded-full bg-emerald-100 dark:bg-emerald-900/40">
                                <span className="text-emerald-600 dark:text-emerald-400 text-xs font-bold">
                                  ✓
                                </span>
                              </span>
                            ) : (
                              <span className="text-slate-300 dark:text-slate-600">—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function PermissionsPage() {
  const { t } = useUI();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [viewMode, setViewMode] = useState('matrix'); // matrix | tree | role

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await permissionsMapAPI.get();
      setData(res);
    } catch (e) {
      setError(e?.response?.data?.detail || e?.message || 'Failed to load');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  // Summary stats
  const totalUsers = data
    ? Object.values(data.roles).reduce((s, r) => s + (r.user_count || 0), 0)
    : 0;
  const roleCount = data ? Object.keys(data.roles).length : 0;
  const moduleCount = data ? Object.keys(data.modules).length : 0;

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-900/40">
              <ShieldCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            {t('admin.permissions.mapTitle')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('admin.permissions.mapSubtitle')}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          {t('common.refresh') || 'Refresh'}
        </button>
      </div>

      {/* ── Loading / Error ── */}
      {loading && (
        <div className="flex items-center justify-center py-24 gap-3 text-slate-400">
          <RefreshCw className="h-6 w-6 animate-spin" />
          <span>{t('common.loading') || 'Loading…'}</span>
        </div>
      )}

      {error && (
        <div className="flex flex-col items-center justify-center py-16 gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="h-6 w-6 text-red-500" />
          </div>
          <p className="text-slate-600 dark:text-slate-300">{error}</p>
          <button
            onClick={load}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 text-sm"
          >
            {t('common.retry') || 'Retry'}
          </button>
        </div>
      )}

      {data && !loading && (
        <>
          {/* ── Stats ── */}
          <div className="grid grid-cols-3 gap-4">
            {[
              {
                label: t('admin.permissions.rolesCount'),
                value: roleCount,
                icon: Shield,
                color: 'text-purple-600',
                bg: 'bg-purple-100',
              },
              {
                label: t('admin.permissions.users'),
                value: totalUsers,
                icon: Users,
                color: 'text-blue-600',
                bg: 'bg-blue-100',
              },
              {
                label: t('admin.permissions.modulesCount'),
                value: moduleCount,
                icon: ShieldCheck,
                color: 'text-emerald-600',
                bg: 'bg-emerald-100',
              },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <div
                key={label}
                className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 p-4 flex items-center gap-4"
              >
                <div
                  className={`h-10 w-10 rounded-xl flex items-center justify-center ${bg} dark:bg-opacity-20`}
                >
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
                <div>
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* ── View mode tabs ── */}
          <div className="flex gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
            {[
              { key: 'matrix', label: t('admin.permissions.matrixView') },
              { key: 'tree', label: t('admin.permissions.treeView') },
              { key: 'role', label: t('admin.permissions.roleView') },
            ].map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setViewMode(key)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  viewMode === key
                    ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* ── Views ── */}
          {viewMode === 'matrix' && (
            <MatrixView roles={data.roles} modules={data.modules} actions={data.actions} t={t} />
          )}
          {viewMode === 'tree' && (
            <TreeView roles={data.roles} modules={data.modules} actions={data.actions} t={t} />
          )}
          {viewMode === 'role' && (
            <RoleView roles={data.roles} modules={data.modules} actions={data.actions} t={t} />
          )}
        </>
      )}
    </div>
  );
}
