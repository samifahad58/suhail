import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  Save,
  Loader2,
  AlertCircle,
  ChevronRight,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { useUI } from '../context/useUI';
import { committeeAPI, userAPI } from '../services/api';
import { DecisionModal, StatusUpdateModal } from './committee-meeting/DecisionModals';
import { DecisionsList, MeetingInfoSidebar } from './committee-meeting/DecisionsList';

// ── Badge maps ─────────────────────────────────────────────────────────────────

const MEETING_STATUS_BADGE = {
  scheduled: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  postponed: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

// Status flow for meetings
const MEETING_TRANSITIONS = {
  scheduled: ['in_progress', 'postponed', 'cancelled'],
  in_progress: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
  postponed: ['scheduled', 'cancelled'],
};

// ── Main Page ──────────────────────────────────────────────────────────────────

export default function CommitteeMeetingDetailPage() {
  const { committeeId, meetingId } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';

  const [meeting, setMeeting] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [minutes, setMinutes] = useState('');
  const [savingMin, setSavingMin] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);
  const [decisionModal, setDecisionModal] = useState(null);
  const [statusModal, setStatusModal] = useState(null);
  const [savingDecision, setSavingDecision] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const loadMeeting = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meetingRes, usersRes] = await Promise.allSettled([
        committeeAPI.getMeeting(meetingId),
        userAPI.getUsers ? userAPI.getUsers() : Promise.resolve([]),
      ]);
      if (meetingRes.status === 'fulfilled') {
        setMeeting(meetingRes.value);
        setMinutes(meetingRes.value.minutes ?? '');
      } else {
        setError(t('meetingDetail.loadError'));
      }
      if (usersRes.status === 'fulfilled') {
        setUsers(Array.isArray(usersRes.value) ? usersRes.value : (usersRes.value?.results ?? []));
      }
    } finally {
      setLoading(false);
    }
  }, [meetingId, t]);

  useEffect(() => {
    loadMeeting();
  }, [loadMeeting]);

  const handleSaveMinutes = async () => {
    setSavingMin(true);
    try {
      const updated = await committeeAPI.saveMinutes(meetingId, minutes);
      setMeeting(updated);
      showToast(t('meetingDetail.minutesSaved'));
    } catch {
      showToast(t('meetingDetail.saveError'));
    } finally {
      setSavingMin(false);
    }
  };

  const handleMeetingStatus = async (newStatus) => {
    setSavingStatus(true);
    try {
      const updated = await committeeAPI.updateMeetingStatus(meetingId, newStatus);
      setMeeting(updated);
      showToast(t('meetingDetail.statusUpdated'));
    } catch {
      showToast(t('meetingDetail.saveError'));
    } finally {
      setSavingStatus(false);
    }
  };

  const handleSaveDecision = async (payload) => {
    setSavingDecision(true);
    try {
      if (decisionModal.mode === 'add') {
        await committeeAPI.createDecision(payload);
        showToast(t('meetingDetail.decisionCreated'));
      } else {
        await committeeAPI.updateDecision(decisionModal.obj.id, payload);
        showToast(t('meetingDetail.decisionUpdated'));
      }
      setDecisionModal(null);
      loadMeeting();
    } catch {
      showToast(t('meetingDetail.saveError'));
    } finally {
      setSavingDecision(false);
    }
  };

  const handleDeleteDecision = async (decisionId) => {
    try {
      await committeeAPI.deleteDecision(decisionId);
      showToast(t('meetingDetail.decisionDeleted'));
      loadMeeting();
    } catch {
      showToast(t('meetingDetail.saveError'));
    }
  };

  const handleDecisionStatus = async (newStatus, notes) => {
    setSavingDecision(true);
    try {
      await committeeAPI.updateDecisionStatus(statusModal.id, { status: newStatus, notes });
      showToast(t('meetingDetail.statusUpdated'));
      setStatusModal(null);
      loadMeeting();
    } catch {
      showToast(t('meetingDetail.saveError'));
    } finally {
      setSavingDecision(false);
    }
  };

  const BackArrow = isRTL ? ArrowLeft : ArrowRight;

  // ── Loading / Error states ───────────────────────────────────────────────────
  if (loading)
    return (
      <div className="flex items-center justify-center gap-2 py-24 text-slate-400">
        <Loader2 className="animate-spin h-6 w-6" />
        <span>{t('common.loading')}</span>
      </div>
    );

  if (error)
    return (
      <div className="flex flex-col items-center gap-3 py-24 text-red-500">
        <AlertCircle className="h-10 w-10" />
        <p>{error}</p>
      </div>
    );

  if (!meeting) return null;

  const transitions = MEETING_TRANSITIONS[meeting.status] ?? [];
  const decisions = meeting.decisions ?? [];

  const TRANSITION_LABELS = {
    in_progress: t('meetingDetail.transition_in_progress'),
    completed: t('meetingDetail.transition_completed'),
    cancelled: t('meetingDetail.transition_cancelled'),
    postponed: t('meetingDetail.transition_postponed'),
    scheduled: t('meetingDetail.transition_scheduled'),
  };

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            onClick={() => navigate(`/governance/committees/${committeeId}/meetings`)}
            className="inline-flex items-center gap-1 text-sm text-sky-600 dark:text-sky-400 hover:underline mb-2"
          >
            <BackArrow size={14} />
            {t('meetingDetail.backToMeetings')}
          </button>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{meeting.title}</h2>
          <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
            <span className="flex items-center gap-1">
              <Calendar size={13} />
              {new Date(meeting.date).toLocaleString()}
            </span>
            {meeting.location && (
              <span className="flex items-center gap-1">
                <MapPin size={13} />
                {meeting.location}
              </span>
            )}
            <span className="flex items-center gap-1">
              <Clock size={13} />
              {meeting.duration_minutes} {t('committees.minutes')}
            </span>
          </div>
        </div>
        <span
          className={`px-3 py-1 rounded-full text-sm font-semibold ${MEETING_STATUS_BADGE[meeting.status] ?? ''}`}
        >
          {meeting.status_display ?? meeting.status}
        </span>
      </div>

      {/* ── Toast ── */}
      {toast && (
        <div className="rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 px-4 py-3 text-sm text-sky-700 dark:text-sky-300">
          {toast}
        </div>
      )}

      {/* ── Status progression buttons ── */}
      {transitions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-slate-400 self-center">
            {t('meetingDetail.changeStatusTo')}:
          </span>
          {transitions.map((s) => (
            <button
              key={s}
              disabled={savingStatus}
              onClick={() => handleMeetingStatus(s)}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-60 transition-colors"
            >
              {savingStatus ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <ChevronRight size={11} />
              )}
              {TRANSITION_LABELS[s] ?? s}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* ── Left column ── */}
        <div className="lg:col-span-2 space-y-6">
          {/* Agenda */}
          {meeting.agenda && (
            <PageCard title={t('meetingDetail.agendaTitle')}>
              <pre className="whitespace-pre-wrap text-sm text-slate-700 dark:text-slate-300 font-sans leading-relaxed">
                {meeting.agenda}
              </pre>
            </PageCard>
          )}

          {/* Minutes */}
          <PageCard
            title={t('meetingDetail.minutesTitle')}
            action={
              <button
                onClick={handleSaveMinutes}
                disabled={savingMin}
                className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-700 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-60"
              >
                {savingMin ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
                {t('meetingDetail.saveMinutes')}
              </button>
            }
          >
            <textarea
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              rows={7}
              placeholder={t('meetingDetail.minutesPlaceholder')}
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-sm bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 outline-none focus:ring-2 ring-sky-500 resize-y"
            />
          </PageCard>

          {/* Decisions list */}
          <DecisionsList
            decisions={decisions}
            onAdd={() => setDecisionModal({ mode: 'add', obj: null })}
            onEdit={(d) => setDecisionModal({ mode: 'edit', obj: d })}
            onDelete={handleDeleteDecision}
            onUpdateStatus={(d) => setStatusModal(d)}
          />
        </div>

        {/* ── Right column: Info + Attendees ── */}
        <MeetingInfoSidebar meeting={meeting} decisions={decisions} users={users} />
      </div>

      {/* ── Modals ── */}
      {decisionModal && (
        <DecisionModal
          mode={decisionModal.mode}
          obj={decisionModal.obj}
          meetingId={Number(meetingId)}
          users={users}
          onSave={handleSaveDecision}
          onClose={() => setDecisionModal(null)}
          saving={savingDecision}
        />
      )}
      {statusModal && (
        <StatusUpdateModal
          decision={statusModal}
          onSave={handleDecisionStatus}
          onClose={() => setStatusModal(null)}
          saving={savingDecision}
        />
      )}
    </div>
  );
}
