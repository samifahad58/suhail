/**
 * Renders the list of decisions for a committee meeting,
 * plus the right-column info/attendees sidebar.
 */

import {
  ListChecks,
  Plus,
  Users,
  Calendar,
  Check,
  Pencil,
  Trash2,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import { PageCard } from '../../components/ui';
import { useUI } from '../../context/useUI';

// ── Badge maps (mirrors constants in parent) ───────────────────────────────────

const DECISION_STATUS_BADGE = {
  pending: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  in_progress: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  overdue: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  cancelled: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
};

const PRIORITY_BADGE = {
  high: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  medium: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  low: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

// ── DecisionsList ──────────────────────────────────────────────────────────────

export function DecisionsList({ decisions, onAdd, onEdit, onDelete, onUpdateStatus }) {
  const { t } = useUI();

  return (
    <PageCard
      title={t('meetingDetail.decisionsTitle')}
      subtitle={`${decisions.length} ${t('meetingDetail.decisionsCount')}`}
      action={
        <button
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-700 px-3 py-1.5 text-xs font-bold text-white"
        >
          <Plus size={12} />
          {t('meetingDetail.addDecision')}
        </button>
      }
    >
      {decisions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-slate-400 text-center">
          <ListChecks className="h-8 w-8" />
          <p className="text-sm">{t('meetingDetail.noDecisions')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {decisions.map((d) => (
            <DecisionCard
              key={d.id}
              d={d}
              onEdit={onEdit}
              onDelete={onDelete}
              onUpdateStatus={onUpdateStatus}
            />
          ))}
        </div>
      )}
    </PageCard>
  );
}

// ── DecisionCard ───────────────────────────────────────────────────────────────

function DecisionCard({ d, onEdit, onDelete, onUpdateStatus }) {
  const { t } = useUI();

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="text-xs font-mono text-slate-400 bg-slate-100 dark:bg-slate-700 px-1.5 py-0.5 rounded">
              {d.decision_number}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${PRIORITY_BADGE[d.priority] ?? ''}`}
            >
              {d.priority_display ?? d.priority}
            </span>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${DECISION_STATUS_BADGE[d.status] ?? ''}`}
            >
              {d.status_display ?? d.status}
            </span>
            {d.is_overdue && (
              <span className="flex items-center gap-0.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 px-2 py-0.5 text-[10px] font-semibold">
                <AlertTriangle size={9} />
                {t('meetingDetail.overdue')}
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-900 dark:text-white">{d.title}</p>
          {d.description && (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{d.description}</p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
            {d.assigned_to_name && (
              <span className="flex items-center gap-1">
                <Users size={10} />
                {d.assigned_to_name}
              </span>
            )}
            {d.due_date && (
              <span className="flex items-center gap-1">
                <Calendar size={10} />
                {d.due_date}
              </span>
            )}
          </div>
          {d.notes && (
            <p className="mt-2 text-xs text-slate-400 dark:text-slate-500 italic">{d.notes}</p>
          )}
        </div>
        <div className="flex-shrink-0 flex items-center gap-1">
          <button
            onClick={() => onUpdateStatus(d)}
            title={t('meetingDetail.updateStatus')}
            className="rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-500 hover:bg-white dark:hover:bg-slate-700 transition-colors"
          >
            <Check size={13} />
          </button>
          <button
            onClick={() => onEdit(d)}
            className="rounded-lg border border-blue-200 dark:border-blue-800 p-1.5 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
          >
            <Pencil size={13} />
          </button>
          <button
            onClick={() => onDelete(d.id)}
            className="rounded-lg border border-red-200 dark:border-red-800 p-1.5 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MeetingInfoSidebar ────────────────────────────────────────────────────────

export function MeetingInfoSidebar({ meeting, decisions, users }) {
  const { t } = useUI();

  return (
    <div className="space-y-6">
      <PageCard title={t('meetingDetail.infoTitle')}>
        <dl className="space-y-3 text-sm">
          {meeting.created_by_name && (
            <div>
              <dt className="text-xs font-semibold text-slate-400 uppercase mb-0.5">
                {t('meetingDetail.createdBy')}
              </dt>
              <dd className="text-slate-700 dark:text-slate-300">{meeting.created_by_name}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-semibold text-slate-400 uppercase mb-0.5">
              {t('meetingDetail.attendeesCount')}
            </dt>
            <dd className="text-slate-700 dark:text-slate-300">{meeting.attendees_count ?? 0}</dd>
          </div>
          <div>
            <dt className="text-xs font-semibold text-slate-400 uppercase mb-0.5">
              {t('meetingDetail.decisionsCount')}
            </dt>
            <dd className="text-slate-700 dark:text-slate-300">{decisions.length}</dd>
          </div>
        </dl>
      </PageCard>

      {meeting.attendees && meeting.attendees.length > 0 && (
        <PageCard title={t('meetingDetail.attendeesTitle')}>
          <div className="flex flex-wrap gap-2">
            {users
              .filter((u) => meeting.attendees.includes(u.id))
              .map((u) => (
                <span
                  key={u.id}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-100 dark:bg-sky-900/30 px-2.5 py-0.5 text-xs text-sky-700 dark:text-sky-300"
                >
                  <Users size={10} />
                  {u.full_name}
                </span>
              ))}
            {meeting.attendees.length > 0 &&
              users.filter((u) => meeting.attendees.includes(u.id)).length === 0 && (
                <span className="text-xs text-slate-400">
                  {meeting.attendees_count} {t('meetingDetail.attendeesTitle').toLowerCase()}
                </span>
              )}
          </div>
        </PageCard>
      )}

      {meeting.minutes && (
        <PageCard title={t('meetingDetail.minutesSavedLabel')}>
          <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm">
            <FileText size={14} />
            <span>{t('meetingDetail.minutesAvailable')}</span>
          </div>
        </PageCard>
      )}
    </div>
  );
}
