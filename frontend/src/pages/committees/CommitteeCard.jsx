// CommitteeCard sub-component for CommitteesPage
import { useState } from 'react';
import {
  Users,
  ChevronDown,
  ChevronUp,
  Calendar,
  Shield,
  Building2,
  Star,
  Pencil,
  Trash2,
  AlertTriangle,
  ListChecks,
} from 'lucide-react';
import { useUI } from '../../context/useUI';

const FREQ_COLORS = {
  weekly: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  biweekly: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  monthly: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  quarterly: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  biannual: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  annual: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  as_needed: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
};

const CARD_COLORS = [
  { bg: 'bg-blue-50 dark:bg-blue-900/20', icon: 'text-blue-600 dark:text-blue-400' },
  { bg: 'bg-emerald-50 dark:bg-emerald-900/20', icon: 'text-emerald-600 dark:text-emerald-400' },
  { bg: 'bg-purple-50 dark:bg-purple-900/20', icon: 'text-purple-600 dark:text-purple-400' },
  { bg: 'bg-amber-50 dark:bg-amber-900/20', icon: 'text-amber-600 dark:text-amber-400' },
];
const ICONS = [Star, Shield, Building2, Users];

function CountDown({ dateStr }) {
  if (!dateStr) return null;
  const diff = Math.ceil((new Date(dateStr) - new Date()) / 86400000);
  if (diff < 0) return <span className="text-red-500 text-[11px]">متأخر</span>;
  if (diff === 0) return <span className="text-amber-500 text-[11px]">اليوم</span>;
  return <span className="text-sky-600 dark:text-sky-400 text-[11px]">بعد {diff} يوم</span>;
}

export function CommitteeCard({
  committee,
  colorIdx,
  onEdit,
  onDelete,
  onSchedule,
  onViewMeetings,
}) {
  const { t } = useUI();
  const [expanded, setExpanded] = useState(false);
  const color = CARD_COLORS[colorIdx % CARD_COLORS.length];
  const Icon = ICONS[colorIdx % ICONS.length];
  const freqStyle = FREQ_COLORS[committee.frequency] ?? FREQ_COLORS.quarterly;

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/95 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-4 p-5 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className={`flex-shrink-0 p-2.5 rounded-xl ${color.bg}`}>
            <Icon className={`h-5 w-5 ${color.icon}`} />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-slate-900 dark:text-white text-sm">{committee.name}</p>
            {committee.chair_name && (
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {committee.chair_name}
              </p>
            )}
          </div>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2">
          {committee.pending_decisions > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 px-2 py-0.5 text-[10px] font-semibold">
              <AlertTriangle size={10} />
              {committee.pending_decisions}
            </span>
          )}
          <span
            className={`hidden sm:inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${freqStyle}`}
          >
            {committee.frequency_display}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 dark:border-slate-800 p-5 space-y-4">
          {committee.description && (
            <p className="text-sm text-slate-600 dark:text-slate-300">{committee.description}</p>
          )}

          <div className="grid grid-cols-2 gap-3">
            {committee.chair_name && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">
                  {t('committees.chair')}
                </p>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 dark:bg-blue-900/30 px-2.5 py-0.5 text-[11px] text-blue-700 dark:text-blue-300">
                  <Star size={10} />
                  {committee.chair_name}
                </span>
              </div>
            )}
            {committee.secretary_name && (
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">
                  {t('committees.secretary')}
                </p>
                <span className="inline-flex rounded-full bg-slate-100 dark:bg-slate-700 px-2.5 py-0.5 text-[11px] text-slate-600 dark:text-slate-300">
                  {committee.secretary_name}
                </span>
              </div>
            )}
          </div>

          {committee.responsibilities && committee.responsibilities.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase mb-2">
                {t('committees.responsibilities')}
              </p>
              <ul className="space-y-1">
                {committee.responsibilities.map((r, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-300"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-sky-500 flex-shrink-0" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {committee.next_meeting && (
            <div className="flex items-center gap-2 text-xs text-slate-500 p-2 rounded-lg bg-sky-50 dark:bg-sky-900/10 border border-sky-100 dark:border-sky-900/30">
              <Calendar size={13} className="text-sky-500" />
              <span>{t('committees.nextMeeting')}:</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {new Date(committee.next_meeting.date).toLocaleDateString()}
              </span>
              <CountDown dateStr={committee.next_meeting.date} />
            </div>
          )}

          <div className="flex gap-4 text-xs text-slate-400">
            <span className="flex items-center gap-1">
              <Calendar size={11} />
              {committee.meetings_count} {t('committees.meetings')}
            </span>
            <span className="flex items-center gap-1">
              <ListChecks size={11} />
              {committee.pending_decisions} {t('committees.pendingDecisionsAll')}
            </span>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              onClick={() => onSchedule(committee)}
              className="flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 dark:bg-sky-900/20 dark:border-sky-800 px-3 py-1.5 text-xs font-medium text-sky-700 dark:text-sky-300 hover:bg-sky-100"
            >
              <Calendar size={12} />
              {t('committees.scheduleMeeting')}
            </button>
            <button
              onClick={() => onViewMeetings(committee)}
              className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-white dark:bg-slate-800 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50"
            >
              <ListChecks size={12} />
              {t('committees.viewMeetings')}
            </button>
            <button
              onClick={() => onEdit(committee)}
              className="flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-800 px-3 py-1.5 text-xs font-medium text-blue-700 dark:text-blue-300 hover:bg-blue-100"
            >
              <Pencil size={12} />
              {t('common.edit')}
            </button>
            <button
              onClick={() => onDelete(committee)}
              className="flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800 px-3 py-1.5 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-100"
            >
              <Trash2 size={12} />
              {t('common.delete')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
