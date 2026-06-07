import { Lock, CheckCircle2, XCircle, Info } from 'lucide-react';
import { getRoleColor } from '../../../constants/roles';

const ACTION_COLORS = {
  view: 'text-sky-600',
  add: 'text-emerald-600',
  change: 'text-amber-600',
  delete: 'text-red-600',
};

function RolePill({ role }) {
  const builtinColors = getRoleColor(role.key);
  const color = role.custom
    ? role.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'
    : `${builtinColors.bg} ${builtinColors.text} ${builtinColors.border}`;
  return (
    <div
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${color}`}
    >
      {role.locked && <Lock className="h-3 w-3" />}
      {role.label}
    </div>
  );
}

function PermCell({ granted, locked, onChange, t }) {
  if (locked) {
    return (
      <div className="flex items-center justify-center">
        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
      </div>
    );
  }
  return (
    <button
      type="button"
      onClick={onChange}
      className="flex items-center justify-center w-full h-full rounded-lg transition-transform hover:scale-110 active:scale-95"
      title={granted ? t('admin.permissions.grantedTooltip') : t('admin.permissions.deniedTooltip')}
    >
      {granted ? (
        <CheckCircle2 className="h-5 w-5 text-emerald-500" />
      ) : (
        <XCircle className="h-5 w-5 text-slate-300 hover:text-slate-400" />
      )}
    </button>
  );
}

export default function MatrixTable({ visibleRoles, MODULE_KEYS, ACTION_KEYS, matrix, toggle, t }) {
  return (
    <>
      {/* Info banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-blue-200 bg-blue-50 dark:border-blue-700/40 dark:bg-blue-900/20 px-5 py-3 text-sm text-blue-700 dark:text-blue-300">
        <Info className="h-4 w-4 shrink-0 mt-0.5" />
        <span>{t('admin.permissions.infoBanner')}</span>
      </div>

      {/* Matrix table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60">
                <th
                  rowSpan={2}
                  className="w-44 border-l border-slate-200 dark:border-slate-700 p-4 text-right text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400"
                >
                  {t('admin.permissions.moduleRole')}
                </th>
                {visibleRoles.map((role) => (
                  <th
                    key={role.key}
                    colSpan={4}
                    className="border-l border-slate-200 dark:border-slate-700 px-2 py-3 text-center"
                  >
                    <RolePill role={role} />
                  </th>
                ))}
              </tr>
              <tr className="border-b-2 border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800/60">
                {visibleRoles.map((role) =>
                  ACTION_KEYS.map((actionKey) => (
                    <th
                      key={`${role.key}-${actionKey}`}
                      className="border-l border-slate-100 dark:border-slate-700/50 px-2 py-2 text-center"
                    >
                      <span className={`text-[11px] font-semibold ${ACTION_COLORS[actionKey]}`}>
                        {t(`admin.permissions.actionLabels.${actionKey}`)}
                      </span>
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {MODULE_KEYS.map((mod, mIdx) => {
                const Icon = mod.icon;
                return (
                  <tr
                    key={mod.key}
                    className={`transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40 ${mIdx % 2 === 0 ? 'bg-white dark:bg-slate-900' : 'bg-slate-50/40 dark:bg-slate-800/20'}`}
                  >
                    <td className="border-l border-slate-200 dark:border-slate-700 px-4 py-3">
                      <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                        <Icon className="h-4 w-4 text-slate-400 shrink-0" />
                        {t(`admin.permissions.modules.${mod.key}`)}
                      </div>
                    </td>
                    {visibleRoles.map((role) =>
                      ACTION_KEYS.map((actionKey) => {
                        const granted = !!matrix[role.key]?.[mod.key]?.[actionKey];
                        return (
                          <td
                            key={`${role.key}-${mod.key}-${actionKey}`}
                            className="border-l border-slate-100 dark:border-slate-700/50 px-1 py-3 text-center"
                          >
                            <PermCell
                              granted={granted}
                              locked={role.locked}
                              onChange={() => toggle(role.key, mod.key, actionKey)}
                              t={t}
                            />
                          </td>
                        );
                      })
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-6 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-5 py-3 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-700 dark:text-slate-300">
          {t('admin.permissions.legendTitle')}
        </span>
        <span className="flex items-center gap-1.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-500" /> {t('admin.permissions.granted')}
        </span>
        <span className="flex items-center gap-1.5">
          <XCircle className="h-4 w-4 text-slate-300" /> {t('admin.permissions.denied')}
        </span>
        <span className="flex items-center gap-1.5">
          <Lock className="h-4 w-4 text-red-500" /> {t('admin.permissions.locked')}
        </span>
        <span className="flex items-center gap-1.5 mr-auto text-amber-600 dark:text-amber-400">
          {t('admin.permissions.hint')}
        </span>
      </div>
    </>
  );
}
