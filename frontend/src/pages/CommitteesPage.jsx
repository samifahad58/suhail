import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Calendar,
  Plus,
  Loader2,
  AlertCircle,
  AlertTriangle,
  ListChecks,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { useUI } from '../context/useUI';
import { committeeAPI, userAPI } from '../services/api';
import { CommitteeModal, MeetingModal, DeleteConfirm } from './committees/CommitteeModals';
import { CommitteeCard } from './committees/CommitteeCard';

// ── Main Page ─────────────────────────────────────────────────────────────────

export default function CommitteesPage() {
  const { t } = useUI();
  const navigate = useNavigate();

  const [committees, setCommittees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ upcoming: 0, pending: 0, overdue: 0 });
  const [toast, setToast] = useState('');
  const [modal, setModal] = useState(null);
  const [meetingModal, setMeetingModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [comms, usersData, upcomingMeetings, dashboard] = await Promise.allSettled([
        committeeAPI.getAll(),
        userAPI.getUsers ? userAPI.getUsers() : Promise.resolve([]),
        committeeAPI.getMeetings({ upcoming: 'true' }),
        committeeAPI.getDecisionsDashboard(),
      ]);
      if (comms.status === 'fulfilled') {
        setCommittees(Array.isArray(comms.value) ? comms.value : (comms.value?.results ?? []));
      } else {
        setError(t('committees.loadError'));
      }
      if (usersData.status === 'fulfilled') {
        const ul = Array.isArray(usersData.value)
          ? usersData.value
          : (usersData.value?.results ?? []);
        setUsers(ul);
      }
      const upcoming =
        upcomingMeetings.status === 'fulfilled'
          ? (Array.isArray(upcomingMeetings.value)
              ? upcomingMeetings.value
              : (upcomingMeetings.value?.results ?? [])
            ).length
          : 0;
      const db = dashboard.status === 'fulfilled' ? dashboard.value : {};
      setStats({ upcoming, pending: db.pending ?? 0, overdue: db.overdue ?? 0 });
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleSave = async (payload) => {
    setSaving(true);
    try {
      if (modal.mode === 'add') {
        await committeeAPI.create(payload);
        showToast(t('committees.created'));
      } else {
        await committeeAPI.update(modal.obj.id, payload);
        showToast(t('committees.updated'));
      }
      setModal(null);
      load();
    } catch {
      showToast(t('committees.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await committeeAPI.remove(deleteTarget.id);
      showToast(t('committees.deleted'));
      setDeleteTarget(null);
      load();
    } catch {
      showToast(t('committees.deleteError'));
    } finally {
      setDeleting(false);
    }
  };

  const handleSchedule = async (payload) => {
    setSaving(true);
    try {
      const meeting = await committeeAPI.createMeeting(payload);
      showToast(t('committees.meetingCreated'));
      setMeetingModal(null);
      navigate(`/governance/committees/${payload.committee}/meetings/${meeting.id}`);
    } catch {
      showToast(t('committees.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const activeCount = committees.filter((c) => c.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {t('committeesPage.title')}
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t('committeesPage.subtitle')}
          </p>
        </div>
        <button
          onClick={() => setModal({ mode: 'add', obj: null })}
          className="inline-flex items-center gap-1.5 rounded-full bg-sky-600 hover:bg-sky-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition"
        >
          <Plus className="h-4 w-4" />
          {t('committees.addCommittee')}
        </button>
      </div>

      {toast && (
        <div className="rounded-lg bg-sky-50 dark:bg-sky-900/20 border border-sky-200 dark:border-sky-800 px-4 py-3 text-sm text-sky-700 dark:text-sky-300">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          {
            value: activeCount,
            label: t('committeesPage.totalCommittees'),
            icon: Users,
            color: 'text-blue-600 dark:text-blue-400',
          },
          {
            value: stats.upcoming,
            label: t('committees.upcomingMeetings'),
            icon: Calendar,
            color: 'text-emerald-600 dark:text-emerald-400',
          },
          {
            value: stats.pending,
            label: t('committees.pendingDecisionsAll'),
            icon: ListChecks,
            color: 'text-amber-600 dark:text-amber-400',
          },
          {
            value: stats.overdue,
            label: t('committees.overdueDecisions'),
            icon: AlertTriangle,
            color: 'text-red-600 dark:text-red-400',
          },
        ].map(({ value, label, icon: Icon, color }) => (
          <div
            key={label}
            className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/95 p-4 shadow-sm dark:border-slate-700/70 dark:bg-slate-900/80"
          >
            <Icon className={`h-5 w-5 mb-1 ${color}`} />
            <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 text-center">{label}</p>
          </div>
        ))}
      </div>

      <PageCard title={t('committeesPage.listTitle')} subtitle={t('committeesPage.listSubtitle')}>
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
        ) : committees.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-12 text-slate-400 text-center">
            <Users className="h-10 w-10" />
            <p>{t('committees.noCommittees')}</p>
            <button
              onClick={() => setModal({ mode: 'add', obj: null })}
              className="text-sm text-sky-500 hover:underline"
            >
              {t('committees.addFirst')}
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {committees.map((c, i) => (
              <CommitteeCard
                key={c.id}
                committee={c}
                colorIdx={i}
                onEdit={(obj) => setModal({ mode: 'edit', obj })}
                onDelete={(obj) => setDeleteTarget(obj)}
                onSchedule={(obj) => setMeetingModal(obj.id)}
                onViewMeetings={(c) => navigate(`/governance/committees/${c.id}/meetings`)}
              />
            ))}
          </div>
        )}
      </PageCard>

      {modal && (
        <CommitteeModal
          mode={modal.mode}
          obj={modal.obj}
          users={users}
          onSave={handleSave}
          onClose={() => setModal(null)}
          saving={saving}
        />
      )}
      {meetingModal && (
        <MeetingModal
          committeeId={meetingModal}
          onSave={handleSchedule}
          onClose={() => setMeetingModal(null)}
          saving={saving}
        />
      )}
      {deleteTarget && (
        <DeleteConfirm
          name={deleteTarget.name}
          onConfirm={handleDelete}
          onClose={() => setDeleteTarget(null)}
          deleting={deleting}
        />
      )}
    </div>
  );
}
