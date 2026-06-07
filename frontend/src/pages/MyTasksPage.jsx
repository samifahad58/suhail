import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus, Trash2, ChevronDown, Search, X, AlertTriangle } from 'lucide-react';
import { PageCard } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import { useUI } from '../context/useUI';
import { useToast } from '../hooks/useToast';
import ToastContainer from '../components/ui/ToastContainer';
import { treatmentAPI, userAPI } from '../services/api';
import { USER_ROLES } from '../constants/roles';

// ── Roles allowed to create / delete / see all tasks ──────────────────────
// Admin = System Admin / CISO
// GRC_MANAGER = GRC Manager
// GOVERNANCE_SPECIALIST = Risk/Governance Manager
// RISK_ANALYST = Risk Manager
const MANAGER_ROLES = [
  USER_ROLES.ADMIN,
  USER_ROLES.GRC_MANAGER,
  USER_ROLES.GOVERNANCE_SPECIALIST,
  USER_ROLES.RISK_ANALYST,
];

// Keep English values for API communication
const STATUS_VALUES = ['Pending', 'In Progress', 'Completed'];
const PRIORITY_VALUES = ['High', 'Medium', 'Low'];

const PRIORITY_CLS = {
  High: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  Medium: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  Low: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
};

const STATUS_CLS = {
  Pending: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  'In Progress': 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  Completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
};

// ── Row background: changes based on overdue / status ─────────────────────
const ROW_STATUS_BG = {
  overdue: 'bg-red-50 hover:bg-red-100/60 dark:bg-red-900/15 dark:hover:bg-red-900/25',
  Completed:
    'bg-emerald-50/60 hover:bg-emerald-100/40 dark:bg-emerald-900/10 dark:hover:bg-emerald-900/20',
  'In Progress':
    'bg-amber-50/60 hover:bg-amber-100/40 dark:bg-amber-900/10 dark:hover:bg-amber-900/20',
  Pending: 'hover:bg-slate-50 dark:hover:bg-slate-800/40',
};

const TODAY = new Date().toISOString().slice(0, 10);

// ── Form defaults ─────────────────────────────────────────────────────────
// `title`       → maps to action_item (first line)
// `description` → appended to action_item after '\n---\n' separator
const EMPTY_FORM = {
  title: '',
  description: '',
  assigned_to: '',
  deadline: '',
  status: 'Pending',
  priority: 'Medium',
};

// ── Helper: split action_item into title + description ───────────────────
function splitActionItem(raw = '') {
  const [title, ...rest] = raw.split('\n---\n');
  return { title: title.trim(), description: rest.join('\n---\n').trim() };
}

// ── Helper: map English status value → translation key ───────────────────
function statusKey(val) {
  if (val === 'In Progress') return 'inProgress';
  return val.toLowerCase();
}

// ── Expandable description row ───────────────────────────────────────────
function ExpandableDesc({ text }) {
  const { t } = useUI();
  const [open, setOpen] = useState(false);
  if (!text) return null;
  return (
    <div className="mt-0.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
      >
        <ChevronDown className={`h-3 w-3 transition-transform ${open ? 'rotate-180' : ''}`} />
        {open ? t('task.hideDesc') : t('task.showDesc')}
      </button>
      {open && (
        <p className="mt-1 whitespace-pre-line rounded bg-slate-50 px-2 py-1.5 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {text}
        </p>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function MyTasksPage() {
  const { hasAnyRole } = useAuth();
  const { t, lang } = useUI();
  const { toasts, toast } = useToast();

  const [tasks, setTasks] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);

  // ── Search & filter state ─────────────────────────────────────────────────
  const [rawQuery, setRawQuery] = useState(''); // controlled input value
  const [query, setQuery] = useState(''); // debounced for filtering
  const [isSearching, setIsSearching] = useState(false);
  const [filterTag, setFilterTag] = useState(''); // synced from URL ?filter=
  const timerRef = useRef(null);
  const [searchParams] = useSearchParams();

  const isManager = hasAnyRole(MANAGER_ROLES);

  // ── Fetch tasks ──────────────────────────────────────────────────────────
  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const urlFilter = searchParams.get('filter');
      const params = isManager ? {} : { my_tasks: 'true' };
      // Pass backend filter when arriving from dashboard "overdue" card
      if (urlFilter === 'overdue') params.overdue = 'true';
      const data = await treatmentAPI.getTreatments(params);
      setTasks(Array.isArray(data) ? data : data?.results || []);
    } catch {
      toast.error(t('task.loadError'));
    } finally {
      setLoading(false);
    }
  }, [isManager, searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Load on mount ────────────────────────────────────────────────────────
  useEffect(() => {
    fetchTasks();
    if (isManager) {
      userAPI
        .getUsers()
        .then((d) => setUsers(Array.isArray(d) ? d : d?.results || []))
        .catch(() => {});
    }
  }, [fetchTasks, isManager]);

  // ── Sync URL ?filter= → filterTag (for dashboard card clicks) ────────────
  useEffect(() => {
    setFilterTag(searchParams.get('filter') || '');
  }, [searchParams]);

  // ── Search handler: debounce 200ms so spinner shows during typing ─────────
  const handleSearch = (val) => {
    setRawQuery(val);
    setIsSearching(true);
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setQuery(val);
      setIsSearching(false);
    }, 200);
  };

  // ── Filtered task list (local React state, instant response) ──────────────
  const filteredTasks = useMemo(() => {
    let list = tasks;

    // Apply frontend fallback for "open" filter (overdue is handled server-side)
    if (filterTag === 'open') list = list.filter((t) => t.status !== 'Completed');

    const q = query.toLowerCase().trim();
    if (!q) return list;

    return list.filter((t) => {
      const { title } = splitActionItem(t.action_item);
      return String(t.id).includes(q) || title.toLowerCase().includes(q);
    });
  }, [tasks, query, filterTag]);

  // ── Generic field setter ─────────────────────────────────────────────────
  const setField = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  // ── Close modal + reset ──────────────────────────────────────────────────
  const closeModal = () => {
    setShowModal(false);
    setForm(EMPTY_FORM);
  };

  // ── Submit new task ──────────────────────────────────────────────────────
  const handleSubmit = async (e) => {
    e.preventDefault();

    const titleClean = form.title.trim();
    if (!titleClean) {
      toast.error(t('task.titleRequired'));
      return;
    }
    if (!form.deadline) {
      toast.error(t('task.dueDateRequired'));
      return;
    }
    if (form.deadline < TODAY) {
      toast.error(t('task.dueDatePast'));
      return;
    }

    // Combine title + description into a single action_item string
    const descClean = form.description.trim();
    const actionItem = descClean ? `${titleClean}\n---\n${descClean}` : titleClean;

    try {
      setSubmitting(true);
      const payload = {
        action_item: actionItem,
        deadline: form.deadline,
        status: form.status,
      };
      if (form.assigned_to) payload.assigned_to = Number(form.assigned_to);

      const created = await treatmentAPI.createTreatment(payload);
      setTasks((prev) => [...prev, { ...created, _priority: form.priority }]);
      closeModal();
      toast.success(t('task.addSuccess'));
    } catch (err) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.action_item?.[0] ||
        err?.response?.data?.risk?.[0] ||
        t('task.addError');
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Update status ────────────────────────────────────────────────────────
  const handleStatusChange = async (taskId, newStatus) => {
    try {
      await treatmentAPI.patchTreatment(taskId, { status: newStatus });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t)));
      toast.success(t('task.updateSuccess'));
    } catch {
      toast.error(t('task.updateError'));
    }
  };

  // ── Delete task (managers only) ──────────────────────────────────────────
  const handleDelete = async (taskId) => {
    if (!window.confirm(t('task.deleteConfirm'))) return;
    try {
      await treatmentAPI.deleteTreatment(taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      toast.success(t('task.deleteSuccess'));
    } catch {
      toast.error(t('task.deleteError'));
    }
  };

  // ── Input / textarea shared class ────────────────────────────────────────
  const inputCls =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500';

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} />

      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('task.myTasksTitle')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {isManager ? t('task.subtitleManager') : t('task.subtitleUser')}
          </p>
        </div>

        {/* Add button — managers only */}
        {isManager && (
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            {t('task.addNew')}
          </button>
        )}
      </div>

      {/* ── Search bar ──────────────────────────────────────────────────────── */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Input */}
        <div className="relative min-w-[220px] flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-2.5 right-3 h-4 w-4 text-slate-400 dark:text-slate-500" />
          <input
            type="text"
            value={rawQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={t('task.searchPlaceholder')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-9 pl-9 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500"
          />
          {/* Spinner while debouncing OR clear button */}
          <div className="absolute top-2.5 left-3 flex items-center">
            {isSearching ? (
              <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-500 border-t-transparent" />
            ) : rawQuery ? (
              <button
                type="button"
                aria-label={t('task.clearSearch')}
                onClick={() => {
                  setRawQuery('');
                  clearTimeout(timerRef.current);
                  setQuery('');
                  setIsSearching(false);
                }}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              >
                <X className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        </div>

        {/* Active URL-filter badge (e.g. from dashboard card click) */}
        {filterTag && (
          <span className="flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            {filterTag === 'overdue'
              ? `⚠ ${t('task.filterOverdue')}`
              : filterTag === 'open'
                ? t('task.filterOpen')
                : filterTag}
          </span>
        )}

        {/* Results counter */}
        {!loading && (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            {filteredTasks.length} / {tasks.length} {t('task.taskCount')}
          </span>
        )}
      </div>

      {/* Tasks table */}
      <PageCard title={t('task.taskList')} subtitle={t('task.sortByDueDate')}>
        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          </div>
        ) : filteredTasks.length === 0 ? (
          <p className="py-12 text-center text-slate-500 dark:text-slate-400">
            {tasks.length === 0 ? t('task.noTasksYet') : t('task.noSearchResults')}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px] border-collapse text-right">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                  <th className="px-4 py-3">{t('task.taskHeader')}</th>
                  <th className="px-4 py-3">{t('task.assigneeHeader')}</th>
                  <th className="px-4 py-3">{t('task.priorityHeader')}</th>
                  <th className="px-4 py-3">{t('task.deadlineHeader')}</th>
                  <th className="px-4 py-3">{t('task.statusHeader')}</th>
                  {isManager && <th className="px-4 py-3 w-12">{t('task.deleteHeader')}</th>}
                </tr>
              </thead>
              <tbody>
                {filteredTasks.map((task) => {
                  const isOverdue = task.deadline < TODAY && task.status !== 'Completed';
                  const priority = task._priority || 'Medium';
                  const { title, description } = splitActionItem(task.action_item);

                  // ── Row background: red=overdue, yellow=in-progress, green=completed
                  const rowBg = isOverdue
                    ? ROW_STATUS_BG.overdue
                    : ROW_STATUS_BG[task.status] || ROW_STATUS_BG.Pending;

                  return (
                    <tr
                      key={task.id}
                      className={`border-b border-slate-100 text-sm text-slate-700 transition-colors dark:border-slate-800 dark:text-slate-200 ${rowBg}`}
                    >
                      {/* Title + expandable description */}
                      <td className="px-4 py-3 max-w-[240px]">
                        <p className="font-medium leading-snug">{title}</p>
                        <ExpandableDesc text={description} />
                      </td>

                      {/* Assignee */}
                      <td className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                        {task.owner_name || task.assigned_to_name || '—'}
                      </td>

                      {/* Priority badge */}
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${PRIORITY_CLS[priority]}`}
                        >
                          {t(`task.priority.${priority.toLowerCase()}`)}
                        </span>
                      </td>

                      {/* Due date */}
                      <td
                        className={`px-4 py-3 text-xs whitespace-nowrap ${isOverdue ? 'font-bold text-red-600 dark:text-red-400' : 'text-slate-600 dark:text-slate-300'}`}
                      >
                        <span className="inline-flex items-center gap-1">
                          {new Date(task.deadline).toLocaleDateString(
                            lang === 'ar' ? 'ar-SA' : 'en-US',
                            { year: 'numeric', month: 'short', day: 'numeric' }
                          )}
                          {isOverdue && <AlertTriangle className="h-3.5 w-3.5" />}
                        </span>
                      </td>

                      {/* Status — all users can change */}
                      <td className="px-4 py-3">
                        <select
                          value={task.status}
                          onChange={(e) => handleStatusChange(task.id, e.target.value)}
                          className={`rounded border-transparent px-2 py-1 text-xs font-medium focus:outline-none ${STATUS_CLS[task.status] || STATUS_CLS['Pending']}`}
                        >
                          {STATUS_VALUES.map((s) => (
                            <option key={s} value={s}>
                              {t(`task.status.${statusKey(s)}`)}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Delete — managers only */}
                      {isManager && (
                        <td className="px-4 py-3">
                          <button
                            onClick={() => handleDelete(task.id)}
                            className="rounded p-1 text-red-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/20 transition-colors"
                            title={t('task.deleteTask')}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* ── Add Task Modal ──────────────────────────────────────────────────── */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={closeModal}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="mb-5 text-lg font-bold text-slate-900 dark:text-white">
              {t('task.addTaskTitle')}
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Title (→ action_item) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.titleLabel')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={setField('title')}
                  placeholder={t('task.titlePlaceholder')}
                  className={inputCls}
                />
              </div>

              {/* Description (appended to action_item) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.descriptionLabel')}
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={setField('description')}
                  placeholder={t('task.descriptionPlaceholder')}
                  className={`${inputCls} resize-none`}
                />
              </div>

              {/* Assignee */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.assignedTo')}
                </label>
                <select
                  value={form.assigned_to}
                  onChange={setField('assigned_to')}
                  className={inputCls}
                >
                  <option value="">{t('task.unassigned')}</option>
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.full_name || u.username}
                    </option>
                  ))}
                </select>
              </div>

              {/* Priority (UI-only, stored locally) */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.priorityLabel')}
                </label>
                <select value={form.priority} onChange={setField('priority')} className={inputCls}>
                  {PRIORITY_VALUES.map((p) => (
                    <option key={p} value={p}>
                      {t(`task.priority.${p.toLowerCase()}`)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Deadline */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.dueDateLabel')} <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  min={TODAY}
                  value={form.deadline}
                  onChange={setField('deadline')}
                  className={inputCls}
                />
              </div>

              {/* Status */}
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  {t('task.initialStatus')}
                </label>
                <select value={form.status} onChange={setField('status')} className={inputCls}>
                  {STATUS_VALUES.map((s) => (
                    <option key={s} value={s}>
                      {t(`task.status.${statusKey(s)}`)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Action buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {submitting ? t('task.saving') : t('task.addTaskBtn')}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  {t('task.cancelBtn')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
