import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Loader2,
  AlertCircle,
  ArrowRight,
  ArrowLeft,
  ListChecks,
  Users,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { useUI } from '../context/useUI';
import { committeeAPI } from '../services/api';

const STATUS_BADGE = {
  scheduled: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300',
  in_progress: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  completed: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  cancelled: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300',
  postponed: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
};

export default function CommitteeMeetingsPage() {
  const { committeeId } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useUI();
  const isRTL = lang === 'ar';

  const [meetings, setMeetings] = useState([]);
  const [committee, setCommittee] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const BackArrow = isRTL ? ArrowLeft : ArrowRight;

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [meetingsRes, committeeRes] = await Promise.allSettled([
        committeeAPI.getMeetings({ committee: committeeId }),
        committeeAPI.get(committeeId),
      ]);
      if (meetingsRes.status === 'fulfilled') {
        const data = meetingsRes.value;
        setMeetings(Array.isArray(data) ? data : (data?.results ?? []));
      } else {
        setError(t('committeeMeetings.loadError'));
      }
      if (committeeRes.status === 'fulfilled') {
        setCommittee(committeeRes.value);
      }
    } finally {
      setLoading(false);
    }
  }, [committeeId, t]);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6" dir={isRTL ? 'rtl' : 'ltr'}>
      {/* ── Header ── */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <button
            onClick={() => navigate('/governance/committees')}
            className="inline-flex items-center gap-1 text-sm text-sky-600 dark:text-sky-400 hover:underline mb-2"
          >
            <BackArrow size={14} />
            {t('committeeMeetings.backToCommittees')}
          </button>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {committee ? committee.name : t('committeeMeetings.title')}
          </h2>
          {committee && (
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {t('committeeMeetings.subtitle')}
            </p>
          )}
        </div>
      </div>

      {/* ── Meetings list ── */}
      <PageCard
        title={t('committeeMeetings.listTitle')}
        subtitle={`${meetings.length} ${t('committeeMeetings.meetingCount')}`}
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-slate-400">
            <Loader2 className="animate-spin h-5 w-5" />
            <span>{t('common.loading')}</span>
          </div>
        ) : error ? (
          <div className="flex flex-col items-center gap-3 py-12 text-red-500">
            <AlertCircle className="h-8 w-8" />
            <p>{error}</p>
          </div>
        ) : meetings.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-slate-400 text-center">
            <Calendar className="h-10 w-10" />
            <p className="text-sm">{t('committeeMeetings.noMeetings')}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {meetings.map((m) => (
              <button
                key={m.id}
                onClick={() => navigate(`/governance/committees/${committeeId}/meetings/${m.id}`)}
                className="w-full text-left rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 p-4 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-slate-900 dark:text-white text-sm">
                      {m.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Calendar size={11} />
                        {new Date(m.date).toLocaleString()}
                      </span>
                      {m.location && (
                        <span className="flex items-center gap-1">
                          <MapPin size={11} />
                          {m.location}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={11} />
                        {m.duration_minutes} {t('committees.minutes')}
                      </span>
                      <span className="flex items-center gap-1">
                        <ListChecks size={11} />
                        {m.decisions_count ?? 0} {t('meetingDetail.decisionsCount')}
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={11} />
                        {m.attendees_count ?? 0}
                      </span>
                    </div>
                  </div>
                  <span
                    className={`flex-shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${STATUS_BADGE[m.status] ?? ''}`}
                  >
                    {m.status_display ?? m.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </PageCard>
    </div>
  );
}
