// Action Modal + Submit Exception Modal for ExceptionsPage
import { useState, useEffect, useRef } from 'react';
import {
  ShieldAlert,
  ArrowUpRight,
  CheckCircle2,
  XCircle,
  CheckCheck,
  ChevronDown,
  Search,
  X,
} from 'lucide-react';
import Button from '../../components/ui/Button';
import { levelBadge } from './ExceptionHelpers';

// ─────────────────────────────────────────────────────────────────────────────
// ActionModal
// ─────────────────────────────────────────────────────────────────────────────

export function ActionModal({ action, exception: exc, onConfirm, onCancel, busy }) {
  const [notes, setNotes] = useState('');
  const [expiry, setExpiry] = useState('');
  useEffect(() => {
    setNotes('');
    setExpiry('');
  }, [action]);
  if (!action) return null;

  const cfg = {
    escalate: {
      title: 'Escalate to GRC Manager',
      icon: ArrowUpRight,
      iconCls: 'text-blue-600',
      notesLabel: 'Analyst Notes',
      notesPlaceholder: 'Explain why escalation is needed...',
      confirmLabel: 'Escalate',
      confirmVariant: 'primary',
      required: false,
    },
    resolve: {
      title: 'Resolve Exception',
      icon: CheckCheck,
      iconCls: 'text-slate-600',
      notesLabel: 'Resolution Notes',
      notesPlaceholder: 'Describe how the risk was resolved...',
      confirmLabel: 'Mark Resolved',
      confirmVariant: 'primary',
      required: false,
    },
    approve: {
      title: 'Approve Exception',
      icon: CheckCircle2,
      iconCls: 'text-green-600',
      notesLabel: 'Approval Conditions / Comments',
      notesPlaceholder: 'State any conditions or monitoring requirements...',
      confirmLabel: 'Approve',
      confirmVariant: 'success',
      showExpiry: true,
      required: false,
    },
    reject: {
      title: 'Reject Exception',
      icon: XCircle,
      iconCls: 'text-red-600',
      notesLabel: 'Rejection Reason',
      notesPlaceholder: 'Explain the grounds for rejection...',
      confirmLabel: 'Reject',
      confirmVariant: 'danger',
      required: true,
    },
  };

  const c = cfg[action];
  if (!c) return null;
  const Icon = c.icon;

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800">
            <Icon className={`h-5 w-5 ${c.iconCls}`} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {c.title}
            </h3>
            {exc && (
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {exc.exception_id} — {exc.title}
              </p>
            )}
          </div>
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            {c.notesLabel} {c.required && <span className="text-red-500">*</span>}
          </label>
          <textarea
            rows={3}
            autoFocus
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"
            placeholder={c.notesPlaceholder}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>

        {c.showExpiry && (
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Exception Expiry Date <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              type="date"
              min={new Date().toISOString().split('T')[0]}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
              value={expiry}
              onChange={(e) => setExpiry(e.target.value)}
            />
          </div>
        )}

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant={c.confirmVariant}
            size="sm"
            loading={busy}
            onClick={() => {
              if (!c.required || notes.trim()) onConfirm(notes, expiry || null);
            }}
          >
            {c.confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SubmitExceptionModal
// ─────────────────────────────────────────────────────────────────────────────

export function SubmitExceptionModal({ risks, onSubmit, onCancel, busy, currentUserId, userRole }) {
  const [selectedRisk, setSelectedRisk] = useState(null);
  const [form, setForm] = useState({ title: '', justification: '', expiry_date: '' });
  const [search, setSearch] = useState('');
  const [dropOpen, setDropOpen] = useState(false);
  const [err, setErr] = useState({});
  const dropRef = useRef(null);

  useEffect(() => {
    const h = (e) => {
      if (dropRef.current && !dropRef.current.contains(e.target)) setDropOpen(false);
    };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const selectRisk = (r) => {
    setSelectedRisk(r);
    setForm((f) => ({ ...f, title: r.risk_title || '' }));
    setSearch('');
    setDropOpen(false);
    setErr((e) => ({ ...e, risk: undefined }));
  };

  const eligible = (risks || []).filter((r) => {
    if (Number(r.inherent_score || 0) < 10) return false;
    if (userRole === 'risk_owner') {
      return (
        Number(r.owner_primary) === currentUserId || Number(r.owner_secondary) === currentUserId
      );
    }
    return true;
  });

  const filtered = eligible.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      (r.risk_unique_id || '').toLowerCase().includes(q) ||
      (r.risk_title || '').toLowerCase().includes(q)
    );
  });

  const validate = () => {
    const e = {};
    if (!selectedRisk) e.risk = 'Please select a risk';
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.justification.trim()) e.justification = 'Justification is required';
    setErr(e);
    return Object.keys(e).length === 0;
  };

  const selBadge = selectedRisk ? levelBadge(selectedRisk.inherent_score) : null;
  const today = new Date().toISOString().split('T')[0];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-700 p-6 space-y-4 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-900/30">
            <ShieldAlert className="h-5 w-5 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Submit Exception Request
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              Only <span className="font-medium text-orange-600 dark:text-orange-400">High</span> or{' '}
              <span className="font-medium text-red-600 dark:text-red-400">Critical</span> risks are
              eligible.
              {userRole === 'risk_owner' && ' Only risks where you are listed as owner are shown.'}
            </p>
          </div>
        </div>

        {/* Risk selector */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Risk <span className="text-red-500">*</span>
          </label>
          <div className="relative" ref={dropRef}>
            <button
              type="button"
              onClick={() => setDropOpen((v) => !v)}
              className={`w-full flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm text-left transition-all focus:outline-none focus:ring-2 focus:ring-blue-400 bg-white dark:bg-slate-800 ${err.risk ? 'border-red-400' : selectedRisk ? 'border-blue-300 dark:border-blue-600' : 'border-slate-200 dark:border-slate-700'}`}
            >
              {selectedRisk ? (
                <span className="flex items-center gap-2 min-w-0 flex-1">
                  <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded shrink-0">
                    {selectedRisk.risk_unique_id || `#${selectedRisk.id}`}
                  </span>
                  <span className="truncate text-slate-900 dark:text-slate-100 text-sm font-medium">
                    {selectedRisk.risk_title}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${selBadge.cls}`}
                  >
                    {selBadge.label} ({selectedRisk.inherent_score})
                  </span>
                </span>
              ) : (
                <span className="text-slate-400 flex-1">— Select a risk —</span>
              )}
              <ChevronDown
                className={`h-4 w-4 text-slate-400 shrink-0 transition-transform ${dropOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {dropOpen && (
              <div className="absolute z-50 w-full mt-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-xl overflow-hidden">
                <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-100 dark:border-slate-700">
                  <Search className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search by ID or title..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
                  />
                  {search && (
                    <button onClick={() => setSearch('')}>
                      <X className="h-3.5 w-3.5 text-slate-400 hover:text-slate-600" />
                    </button>
                  )}
                </div>
                {filtered.length === 0 ? (
                  <div className="px-4 py-8 text-center">
                    <ShieldAlert className="h-7 w-7 text-slate-300 dark:text-slate-600 mx-auto mb-2" />
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {eligible.length === 0
                        ? userRole === 'risk_owner'
                          ? 'No High/Critical risks found where you are listed as Risk Owner.'
                          : 'No High or Critical risks found.'
                        : 'No risks match your search.'}
                    </p>
                  </div>
                ) : (
                  <ul className="max-h-52 overflow-y-auto py-1">
                    {filtered.map((r) => {
                      const b = levelBadge(r.inherent_score);
                      return (
                        <li
                          key={r.id}
                          onClick={() => selectRisk(r)}
                          className={`flex items-center gap-2 px-3 py-2.5 cursor-pointer transition-colors select-none ${selectedRisk?.id === r.id ? 'bg-blue-50 dark:bg-blue-900/20' : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'}`}
                        >
                          <span className="font-mono text-[11px] bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 px-1.5 py-0.5 rounded shrink-0">
                            {r.risk_unique_id || `#${r.id}`}
                          </span>
                          <span className="flex-1 text-sm text-slate-800 dark:text-slate-200 truncate">
                            {r.risk_title}
                          </span>
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold shrink-0 ${b.cls}`}
                          >
                            {b.label} ({r.inherent_score})
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                {eligible.length > 0 && (
                  <div className="px-3 py-1.5 border-t border-slate-100 dark:border-slate-700 text-[10px] text-slate-400">
                    {filtered.length} of {eligible.length} eligible{' '}
                    {eligible.length === 1 ? 'risk' : 'risks'}
                    {search && ` matching "${search}"`}
                  </div>
                )}
              </div>
            )}
          </div>
          {err.risk && <p className="text-xs text-red-500 mt-1">{err.risk}</p>}
        </div>

        {/* Title */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Exception Title <span className="text-red-500">*</span>
            </label>
            {selectedRisk && (
              <span className="text-[10px] text-blue-500">Auto-filled — edit if needed</span>
            )}
          </div>
          <input
            type="text"
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            placeholder="e.g. Legacy Server Cannot Be Patched"
            className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400 ${err.title ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
          />
          {err.title && <p className="text-xs text-red-500">{err.title}</p>}
        </div>

        {/* Justification */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Business Justification <span className="text-red-500">*</span>
          </label>
          <textarea
            rows={4}
            value={form.justification}
            onChange={(e) => setForm((f) => ({ ...f, justification: e.target.value }))}
            placeholder="Explain why this risk cannot be resolved within normal timelines..."
            className={`w-full rounded-lg border px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none ${err.justification ? 'border-red-400' : 'border-slate-200 dark:border-slate-700'}`}
          />
          {err.justification && <p className="text-xs text-red-500">{err.justification}</p>}
        </div>

        {/* Expiry */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Requested Expiry Date <span className="text-slate-400 font-normal">(optional)</span>
          </label>
          <input
            type="date"
            min={today}
            value={form.expiry_date}
            onChange={(e) => setForm((f) => ({ ...f, expiry_date: e.target.value }))}
            className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <p className="text-[11px] text-slate-400">
            The final expiry date is confirmed by the GRC Manager on approval.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="outline" size="sm" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            loading={busy}
            onClick={() => {
              if (validate()) onSubmit({ risk: selectedRisk.id, ...form });
            }}
          >
            Submit Exception
          </Button>
        </div>
      </div>
    </div>
  );
}
