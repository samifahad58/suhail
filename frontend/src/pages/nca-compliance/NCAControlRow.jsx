// ControlRow, SubdomainSection, DomainAccordion for NCACompliance
import { useState, useMemo } from 'react';
import { ChevronDown, ChevronRight, Paperclip, Shield, Loader2 } from 'lucide-react';
import { complianceAPI } from '../../services/api';
import { ECC_VERBATIM } from '../../data/eccVerbatimTexts';
import {
  resolveStatus,
  matchesFilters,
  Glass,
  ProgressBar,
  UNCLASSIFIED_LABEL,
} from './NCAHelpers.jsx';
import { useUI } from '../../context/useUI';
import { useSemanticColor, FRESHNESS_LABELS_AR } from '../../lib/design-tokens';

function EvidenceBadgeButton({ ctrl, useCC, onClick }) {
  // Phase 1 evidence linking is keyed to ComplianceControl PKs only. SC-backed
  // frameworks (ISO) don't carry an `evidence_summary` field — Phase-5 will
  // migrate them.
  //
  // Hook discipline: `useSemanticColor` must be called on every render so
  // it stays at the top, before any conditional return.
  const summary = ctrl?.evidence_summary;
  const worst = summary?.worst_freshness || 'none';
  const count = summary?.count || 0;
  const { interactive } = useSemanticColor('freshness', worst);

  // No evidence_summary: usually means an SC-backed framework (ISO) since
  // CC controls always carry the prefetch annotation. Render a disabled
  // placeholder with an explanatory tooltip — keeps the column visually
  // consistent. If useCC is true the row is a CC control without any
  // evidence linked yet (rare edge case) — allow the click so the user
  // can open the side-panel to add one.
  if (!summary) {
    const placeholderTitle = useCC
      ? 'لا يوجد دليل — اضغط لإضافة'
      : 'رفع الأدلة غير متاح للأطر القديمة (سيُتاح بعد المرحلة 5)';
    return (
      <button
        type="button"
        disabled={!useCC}
        onClick={useCC ? onClick : undefined}
        title={placeholderTitle}
        className={
          useCC
            ? `relative inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${interactive}`
            : 'relative inline-flex cursor-not-allowed items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-400 opacity-60 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-500'
        }
      >
        <Paperclip className="h-3.5 w-3.5" />
        <span className="text-[10px] font-bold">0</span>
      </button>
    );
  }

  const tip =
    count > 0
      ? `${count} دليل (${FRESHNESS_LABELS_AR[worst] || worst})`
      : 'لا يوجد دليل — اضغط لإضافة';
  return (
    <button
      type="button"
      onClick={onClick}
      title={tip}
      className={`relative inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold transition ${interactive}`}
    >
      <Paperclip className="h-3.5 w-3.5" />
      <span className="text-[10px] font-bold">{count}</span>
    </button>
  );
}

const PRIORITY_LABELS = { high: 'عالية', medium: 'متوسطة', low: 'منخفضة' };
const STATUS_LABELS = { compliant: 'مُمتثل', partial: 'جزئي', not_compliant: 'غير مُمتثل' };

// Locale-aware title resolver — picks the active language with graceful fallback.
function localizedTitle(node, lang) {
  if (!node) return '';
  if (lang === 'ar') return node.name_ar || node.name_en || '';
  return node.name_en || node.name_ar || '';
}

// ── PriorityBadge ─────────────────────────────────────────────────────────────

function PriorityBadge({ priority }) {
  const value = priority || 'high';
  const { badge } = useSemanticColor('priority', value);
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge}`}
    >
      {PRIORITY_LABELS[value] || PRIORITY_LABELS.high}
    </span>
  );
}

// ── PrioritySelect ────────────────────────────────────────────────────────────

// TODO: Investigate why local state patch in handleControlChange doesn't
// trigger re-render despite creating new references. Workaround:
// authoritative refetch via onRefresh after PATCH succeeds.
function PrioritySelect({ controlId, currentPriority, useCC, onSave, onRefresh }) {
  const [saving, setSaving] = useState(false);
  const value = currentPriority || 'high';
  const { interactive } = useSemanticColor('priority', value);
  const handleChange = async (e) => {
    const newValue = e.target.value;
    setSaving(true);
    try {
      await complianceAPI.updateECCControl(controlId, { priority: newValue });
      // Optimistic local update for immediate visual feedback
      onSave(controlId, 'priority', newValue);
      // Authoritative refetch — workaround for the local-patch-not-re-rendering issue
      if (onRefresh) await onRefresh();
    } catch (err) {
      console.error('Failed to save priority', {
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        stack: err?.stack,
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="relative inline-block">
      {saving && (
        <Loader2 className="absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 animate-spin text-slate-500" />
      )}
      <select
        value={value}
        onChange={handleChange}
        disabled={saving}
        className={`appearance-none rounded-lg border py-1 pl-2 pr-6 text-xs font-semibold outline-none transition focus:ring-2 focus:ring-sky-500/20 ${interactive}`}
        style={{ direction: 'rtl' }}
      >
        {Object.entries(PRIORITY_LABELS).map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

// ── StatusSelect ──────────────────────────────────────────────────────────────

function StatusSelect({ controlId, currentStatus, useCC, onSave, onRefresh }) {
  const [saving, setSaving] = useState(false);
  const value = currentStatus || 'not_compliant';
  const { interactive } = useSemanticColor('status', value);
  const handleChange = async (e) => {
    const newValue = e.target.value;
    setSaving(true);
    try {
      await complianceAPI.updateECCControl(controlId, { compliance_status: newValue });
      // Optimistic local update for immediate visual feedback
      onSave(controlId, 'compliance_status', newValue);
      // Authoritative refetch — workaround for the local-patch-not-re-rendering issue
      if (onRefresh) await onRefresh();
    } catch (err) {
      console.error('Failed to save status', {
        message: err?.message,
        response: err?.response?.data,
        status: err?.response?.status,
        stack: err?.stack,
      });
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="relative inline-block">
      {saving && (
        <Loader2 className="absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 animate-spin text-slate-500" />
      )}
      <select
        value={value}
        onChange={handleChange}
        disabled={saving}
        className={`appearance-none rounded-lg border py-1 pl-2 pr-6 text-xs font-semibold outline-none transition focus:ring-2 focus:ring-sky-500/20 ${interactive}`}
        style={{ direction: 'rtl' }}
      >
        {Object.entries(STATUS_LABELS).map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    </div>
  );
}

function getSubControls(code) {
  if (!code) return [];
  const prefix = code.replace(/-/g, '.') + '.';
  return Object.entries(ECC_VERBATIM)
    .filter(([k]) => k.startsWith(prefix))
    .map(([k, v]) => ({ code: k, ...v }))
    .sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
}

// ── ControlRow ────────────────────────────────────────────────────────────────

export function ControlRow({
  ctrl,
  useCC,
  onControlChange,
  onRefresh,
  // Bulk selection — driven from the page state.
  selectable = false,
  selected = false,
  onSelectToggle,
  // Evidence side-panel handoff.
  onOpenEvidence,
}) {
  const [expanded, setExpanded] = useState(false);
  const { lang } = useUI();
  const status = resolveStatus(ctrl);
  const verbatim = ECC_VERBATIM[ctrl.control_code];
  const subs = useMemo(() => getSubControls(ctrl.control_code), [ctrl.control_code]);
  const hasSubs = subs.length > 0;
  const primaryText =
    lang === 'ar'
      ? verbatim?.ar || ctrl.name_ar || ctrl.title || ctrl.name_en || ''
      : verbatim?.en || ctrl.title || ctrl.name_en || ctrl.name_ar || '';
  // CC stores priority on `priority`; SC stores it on `priority_label`.
  const priorityValue = useCC ? ctrl.priority : ctrl.priority_label;

  return (
    <>
      <tr
        className={`group transition-colors border-b border-slate-100 dark:border-white/[0.04] ${
          selected
            ? 'bg-sky-50/60 hover:bg-sky-50 dark:bg-sky-500/[0.06] dark:hover:bg-sky-500/[0.08]'
            : 'hover:bg-slate-50 dark:hover:bg-white/[0.03]'
        }`}
      >
        <td className="w-24 py-3 ps-4 pe-2 align-top">
          <div className="flex items-center gap-1.5">
            {selectable && ctrl.evidence_summary && (
              <input
                type="checkbox"
                checked={selected}
                onChange={() => onSelectToggle?.(ctrl.id)}
                title="تحديد للربط الجماعي"
                className="h-4 w-4 shrink-0 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
              />
            )}
            {hasSubs ? (
              <button
                type="button"
                onClick={() => setExpanded((o) => !o)}
                className="flex h-5 w-5 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-sky-600 dark:hover:bg-white/10 dark:hover:text-cyan-400"
              >
                {expanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
            ) : (
              <span className="w-5" />
            )}
            <span className="font-mono text-xs font-bold text-slate-600 dark:text-slate-400">
              {ctrl.control_code}
            </span>
          </div>
        </td>
        <td className="py-3 px-3 align-top">
          <p className="text-sm font-medium text-slate-700 leading-relaxed dark:text-slate-200">
            {primaryText}
          </p>
        </td>
        <td className="w-28 px-3 py-3 align-top">
          {useCC ? (
            <PrioritySelect
              controlId={ctrl.id}
              currentPriority={priorityValue}
              useCC={useCC}
              onSave={onControlChange}
              onRefresh={onRefresh}
            />
          ) : (
            <PriorityBadge priority={priorityValue} />
          )}
        </td>
        <td className="w-36 px-3 py-3 align-top">
          <StatusSelect
            controlId={ctrl.id}
            currentStatus={status}
            useCC={useCC}
            onSave={onControlChange}
            onRefresh={onRefresh}
          />
        </td>
        <td className="w-20 px-3 py-3 align-top">
          <EvidenceBadgeButton ctrl={ctrl} useCC={useCC} onClick={() => onOpenEvidence?.(ctrl)} />
        </td>
      </tr>

      {expanded &&
        subs.map((sub) => (
          <tr
            key={sub.code}
            className="border-b border-slate-50 bg-slate-50/40 dark:border-white/[0.02] dark:bg-white/[0.015]"
          >
            <td className="py-2 ps-4 pe-2 align-top">
              <div className="flex items-center gap-1.5 ps-5">
                <span className="h-1.5 w-1.5 rounded-full bg-sky-400 dark:bg-cyan-500/40" />
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-500">
                  {sub.code}
                </span>
              </div>
            </td>
            <td className="py-2 px-3 align-top" colSpan={4}>
              <p className="text-xs text-slate-600 leading-relaxed dark:text-slate-400">{sub.ar}</p>
              <p className="mt-0.5 text-[11px] text-slate-500 leading-relaxed dark:text-slate-500">
                {sub.en}
              </p>
            </td>
          </tr>
        ))}
    </>
  );
}

// ── SubdomainSection ──────────────────────────────────────────────────────────

export function SubdomainSection({
  subdomain,
  controls,
  searchTerm,
  statusFilter,
  priorityFilter,
  onControlChange,
  onRefresh,
  useCC,
  selectable,
  selectedIds,
  onSelectToggle,
  onOpenEvidence,
}) {
  const filtered = useMemo(
    () => controls.filter((c) => matchesFilters(c, searchTerm, statusFilter, priorityFilter)),
    [controls, searchTerm, statusFilter, priorityFilter]
  );
  const { lang } = useUI();
  if (filtered.length === 0) return null;
  return (
    <div className="mb-px">
      <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50/80 px-4 py-2 dark:border-slate-700/60 dark:bg-slate-800/40">
        <span className="font-mono text-[11px] font-bold text-sky-600/80 dark:text-sky-400/80">
          {subdomain.code}
        </span>
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          {localizedTitle(subdomain, lang)}
        </span>
      </div>
      <table className="w-full text-sm">
        <tbody>
          {filtered.map((ctrl) => (
            <ControlRow
              key={ctrl.id}
              ctrl={ctrl}
              useCC={useCC}
              onControlChange={onControlChange}
              onRefresh={onRefresh}
              selectable={selectable}
              selected={selectedIds?.has(ctrl.id) || false}
              onSelectToggle={onSelectToggle}
              onOpenEvidence={onOpenEvidence}
            />
          ))}
        </tbody>
      </table>
    </div>
  );
}

// DomainAccordion was the per-framework outer renderer used pre-Phase-3.
// FrameworkDomainView fully replaced it; the component had no remaining
// consumers and its inline compliance math (compliant+partial*0.5)/total
// also bypassed `lib/compliance-math.js`. Removed during Phase 3 final pass.
