// ExceptionCard — expandable card with timeline for ExceptionsPage
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  User,
  Calendar,
  ArrowUpRight,
  Shield,
  CheckCircle2,
  XCircle,
  CheckCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Timer,
  Clock,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';
import { STATUS_CFG, levelBadge, fmt, fmtTime } from './ExceptionHelpers';

// ─── StatusBadge ──────────────────────────────────────────────────────────────

function StatusBadge({ status, isExpiringSoon }) {
  const { t } = useUI();
  const cfg = STATUS_CFG[status] || STATUS_CFG.pending_analyst;
  const Icon = cfg.icon;
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${cfg.cls}`}
    >
      <Icon className="h-2.5 w-2.5" />
      {t(cfg.labelKey)}
      {isExpiringSoon && status === 'approved' && (
        <span className="ml-0.5 text-amber-600 dark:text-amber-400 font-bold">
          ⚠ {t('exceptions.expiring')}
        </span>
      )}
    </span>
  );
}

// ─── WorkflowTimeline ─────────────────────────────────────────────────────────

function WorkflowTimeline({ item }) {
  const { t, lang } = useUI();
  const steps = [];

  // Step 1 — Submission
  steps.push({
    key: 'submit',
    icon: ShieldAlert,
    color: 'text-blue-600 dark:text-blue-400',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200/60 dark:border-blue-700/40',
    label: t('exceptions.workflow.exceptionSubmitted'),
    user: item.submitted_by_name,
    role: t('exceptions.workflow.riskOwner'),
    date: item.submitted_at,
    note: item.justification,
    done: true,
  });

  // Step 2 — Analyst review
  if (item.analyst_reviewed_at) {
    const isEscalated =
      item.status === 'pending_manager' ||
      item.status === 'approved' ||
      item.status === 'rejected' ||
      item.status === 'expired';
    steps.push({
      key: 'analyst',
      icon: isEscalated ? ArrowUpRight : CheckCheck,
      color: isEscalated
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-slate-600 dark:text-slate-400',
      bgColor: 'bg-amber-50 dark:bg-amber-900/20 border-amber-200/60 dark:border-amber-700/40',
      label: isEscalated
        ? t('exceptions.workflow.escalatedToManager')
        : t('exceptions.workflow.resolvedByAnalyst'),
      user: item.analyst_reviewed_by_name,
      role: t('exceptions.workflow.riskAnalyst'),
      date: item.analyst_reviewed_at,
      note: item.analyst_notes,
      done: true,
    });
  } else if (['pending_analyst'].includes(item.status)) {
    steps.push({
      key: 'analyst_pending',
      icon: Clock,
      color: 'text-slate-400',
      bgColor: 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
      label: t('exceptions.workflow.awaitingAnalyst'),
      user: null,
      role: t('exceptions.workflow.riskAnalyst'),
      date: null,
      note: null,
      done: false,
      pulse: true,
    });
  }

  // Step 3 — Manager decision
  if (item.manager_decision_at) {
    const approved = item.status === 'approved' || item.status === 'expired';
    steps.push({
      key: 'manager',
      icon: approved ? CheckCircle2 : XCircle,
      color: approved ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400',
      bgColor: approved
        ? 'bg-green-50 dark:bg-green-900/20 border-green-200/60 dark:border-green-700/40'
        : 'bg-red-50 dark:bg-red-900/20 border-red-200/60 dark:border-red-700/40',
      label: approved
        ? t('exceptions.workflow.exceptionApproved')
        : t('exceptions.workflow.exceptionRejected'),
      user: item.manager_decision_by_name,
      role: t('exceptions.workflow.grcManager'),
      date: item.manager_decision_at,
      note: item.manager_notes,
      done: true,
    });
  } else if (item.status === 'pending_manager') {
    steps.push({
      key: 'manager_pending',
      icon: Clock,
      color: 'text-blue-400',
      bgColor: 'bg-blue-50 dark:bg-blue-900/20 border-blue-200/60 dark:border-blue-700/40',
      label: t('exceptions.workflow.awaitingManager'),
      user: null,
      role: t('exceptions.workflow.grcManager'),
      date: null,
      note: null,
      done: false,
      pulse: true,
    });
  }

  // Step 4 — Expiry
  if (item.status === 'expired') {
    steps.push({
      key: 'expired',
      icon: Timer,
      color: 'text-red-700 dark:text-red-400',
      bgColor: 'bg-red-50 dark:bg-red-950/30 border-red-200/60 dark:border-red-800/40',
      label: t('exceptions.workflow.exceptionExpired'),
      user: t('exceptions.workflow.system'),
      role: t('exceptions.workflow.automatic'),
      date: item.expiry_date,
      note: `${t('exceptions.workflow.expiryLapsed')} ${fmt(item.expiry_date, lang)}`,
      done: true,
    });
  }

  return (
    <div className="relative pl-6">
      <div className="absolute left-[11px] top-0 bottom-0 w-px bg-slate-200 dark:bg-slate-700" />
      <div className="space-y-4">
        {steps.map((step) => {
          const Icon = step.icon;
          return (
            <div key={step.key} className="relative flex gap-3">
              <div
                className={`absolute -left-6 flex h-6 w-6 items-center justify-center rounded-full border ${step.bgColor} ${step.pulse ? 'ring-2 ring-blue-400/40 ring-offset-1' : ''}`}
              >
                <Icon className={`h-3 w-3 ${step.color} ${step.pulse ? 'animate-pulse' : ''}`} />
              </div>
              <div className={`flex-1 rounded-lg border px-3 py-2.5 ${step.bgColor}`}>
                <div className="flex items-start justify-between gap-2 flex-wrap">
                  <div>
                    <p
                      className={`text-xs font-semibold ${step.done ? step.color : 'text-slate-400'}`}
                    >
                      {step.label}
                    </p>
                    {step.user && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                        <User className="h-2.5 w-2.5" />
                        {step.user}
                        {step.role && <span className="text-slate-400">· {step.role}</span>}
                      </p>
                    )}
                  </div>
                  {step.date && (
                    <span className="text-[10px] text-slate-400 dark:text-slate-500 shrink-0">
                      {fmtTime(step.date)}
                    </span>
                  )}
                </div>
                {step.note && (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed border-t border-current/10 pt-1.5 line-clamp-3">
                    {step.note}
                  </p>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── ExceptionCard ────────────────────────────────────────────────────────────

export default function ExceptionCard({ item, userRole, onAction, busy }) {
  const navigate = useNavigate();
  const { t, lang } = useUI();
  const [expanded, setExpanded] = useState(false);
  const [showTimeline, setShowTimeline] = useState(false);

  const effectiveStatus = item.is_expired ? 'expired' : item.status;
  const badge = levelBadge(item.risk_inherent_score || 0);

  const canAnalystAct =
    ['risk_analyst', 'grc_manager', 'admin'].includes(userRole) &&
    item.status === 'pending_analyst';
  const canManagerAct =
    ['grc_manager', 'admin'].includes(userRole) && item.status === 'pending_manager';

  const accent =
    effectiveStatus === 'approved'
      ? 'border-l-4 border-l-green-500'
      : effectiveStatus === 'rejected'
        ? 'border-l-4 border-l-red-500'
        : effectiveStatus === 'expired'
          ? 'border-l-4 border-l-red-700'
          : effectiveStatus === 'resolved'
            ? 'border-l-4 border-l-slate-400'
            : effectiveStatus === 'pending_manager'
              ? 'border-l-4 border-l-blue-500'
              : 'border-l-4 border-l-amber-400';

  const handleRiskLinkClick = () => {
    const q = item.risk_unique_id
      ? encodeURIComponent(item.risk_unique_id)
      : String(item.risk || '');
    navigate(`/risks/register?q=${q}`);
  };

  return (
    <div
      className={`rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 overflow-hidden hover:shadow-sm transition-shadow ${accent}`}
    >
      <div className="p-4 flex flex-col sm:flex-row sm:items-start gap-4">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-900/20 border border-orange-200/50 dark:border-orange-700/30">
          <ShieldAlert className="h-5 w-5 text-orange-600 dark:text-orange-400" />
        </div>

        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex flex-wrap items-start gap-2">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
                  {item.exception_id}
                </span>
                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100 leading-snug">
                  {item.title}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <StatusBadge status={effectiveStatus} isExpiringSoon={item.is_expiring_soon} />
              {badge.labelKey && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}
                >
                  <Shield className="h-2.5 w-2.5" />
                  {t(badge.labelKey)}
                </span>
              )}
              {item.is_expiring_soon && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-amber-50 dark:bg-amber-900/20 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  <Timer className="h-2.5 w-2.5" />
                  {item.days_until_expiry}
                  {t('exceptions.daysLeft')}
                </span>
              )}
            </div>
          </div>

          {item.risk_title && (
            <button
              onClick={handleRiskLinkClick}
              className="flex items-center gap-1.5 text-xs group w-full text-left"
              title={`Open ${item.risk_unique_id} in Risk Register`}
            >
              <Shield className="h-3 w-3 shrink-0 text-slate-400" />
              {item.risk_unique_id && (
                <span className="font-mono text-[10px] bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 px-1.5 py-0.5 rounded group-hover:bg-blue-100 transition-colors shrink-0">
                  {item.risk_unique_id}
                </span>
              )}
              <span className="truncate font-medium text-blue-600 dark:text-blue-400 group-hover:underline">
                {item.risk_title}
              </span>
              <ExternalLink className="h-2.5 w-2.5 text-blue-400 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          )}

          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            {item.submitted_by_name && (
              <span className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {item.submitted_by_name}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {fmt(item.submitted_at, lang)}
            </span>
            {item.expiry_date && (
              <span
                className={`flex items-center gap-1 ${item.is_expiring_soon || effectiveStatus === 'expired' ? 'text-red-600 dark:text-red-400 font-medium' : 'text-amber-600 dark:text-amber-400'}`}
              >
                <Timer className="h-3 w-3" />
                {effectiveStatus === 'expired'
                  ? t('exceptions.expiredLabel') + ' '
                  : t('exceptions.expiresLabel') + ' '}
                {fmt(item.expiry_date, lang)}
              </span>
            )}
          </div>
        </div>

        <button
          onClick={() => setExpanded((v) => !v)}
          className="shrink-0 rounded-lg p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          aria-label="Toggle details"
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
      </div>

      {expanded && (
        <div className="px-4 pb-4 space-y-4 border-t border-slate-100 dark:border-slate-700/60 pt-4">
          <div className="flex gap-1 border-b border-slate-100 dark:border-slate-700/60 pb-0">
            <button
              onClick={() => setShowTimeline(false)}
              className={`px-3 py-1.5 text-xs font-medium rounded-t transition-colors ${!showTimeline ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-500' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('exceptions.card.details')}
            </button>
            <button
              onClick={() => setShowTimeline(true)}
              className={`px-3 py-1.5 text-xs font-medium rounded-t transition-colors ${showTimeline ? 'text-blue-600 dark:text-blue-400 border-b-2 border-blue-500' : 'text-slate-500 hover:text-slate-700'}`}
            >
              {t('exceptions.card.timeline')}
            </button>
          </div>

          {!showTimeline ? (
            <div className="space-y-3 pt-1">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                  {t('exceptions.card.justification')}
                </p>
                <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                  {item.justification}
                </p>
              </div>

              {item.analyst_notes && (
                <div className="rounded-lg bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800/30 px-3 py-2.5 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                    {t('exceptions.card.analystNotes')}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {item.analyst_notes}
                  </p>
                  {item.analyst_reviewed_by_name && (
                    <p className="text-xs text-slate-400">
                      {t('exceptions.card.by')} {item.analyst_reviewed_by_name} ·{' '}
                      {fmt(item.analyst_reviewed_at, lang)}
                    </p>
                  )}
                </div>
              )}

              {item.manager_notes && (
                <div
                  className={`rounded-lg border px-3 py-2.5 space-y-1 ${effectiveStatus === 'approved' || effectiveStatus === 'expired' ? 'bg-green-50 dark:bg-green-900/10 border-green-100 dark:border-green-800/30' : 'bg-red-50 dark:bg-red-900/10 border-red-100 dark:border-red-800/30'}`}
                >
                  <p
                    className={`text-xs font-semibold uppercase tracking-wide ${effectiveStatus === 'approved' || effectiveStatus === 'expired' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}
                  >
                    {effectiveStatus === 'rejected'
                      ? t('exceptions.card.managerRejectionNotes')
                      : t('exceptions.card.managerApprovalNotes')}
                  </p>
                  <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                    {item.manager_notes}
                  </p>
                  {item.manager_decision_by_name && (
                    <p className="text-xs text-slate-400">
                      {t('exceptions.card.by')} {item.manager_decision_by_name} ·{' '}
                      {fmt(item.manager_decision_at, lang)}
                    </p>
                  )}
                </div>
              )}

              {canAnalystAct && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={() => onAction('escalate', item)}
                    disabled={busy}
                  >
                    <ArrowUpRight className="h-3.5 w-3.5 me-1" />
                    {t('exceptions.card.escalateBtn')}
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAction('resolve', item)}
                    disabled={busy}
                  >
                    <CheckCheck className="h-3.5 w-3.5 me-1" />
                    {t('exceptions.card.resolveBtn')}
                  </Button>
                </div>
              )}
              {canManagerAct && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => onAction('approve', item)}
                    disabled={busy}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 me-1" />
                    {t('exceptions.card.approveBtn')}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => onAction('reject', item)}
                    disabled={busy}
                  >
                    <XCircle className="h-3.5 w-3.5 me-1" />
                    {t('exceptions.card.rejectBtn')}
                  </Button>
                </div>
              )}
            </div>
          ) : (
            <div className="pt-1">
              <WorkflowTimeline item={item} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
