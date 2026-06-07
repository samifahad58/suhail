import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowRight,
  Download,
  Eye,
  Send,
  CheckCircle,
  XCircle,
  RotateCcw,
  Globe,
  Loader2,
  AlertCircle,
  History,
  CheckSquare,
} from 'lucide-react';
import { PageCard } from '../components/ui';
import { complianceAPI } from '../services/api';
import { useUI } from '../context/useUI';
import { useAuth } from '../context/AuthContext';
import { ApprovalStatusBar } from '../components/policy/ApprovalStatusBar';
import { ApprovalHistory } from '../components/policy/ApprovalHistory';
import { ApprovalActionDialog } from '../components/policy/ApprovalActionDialog';
import { SubmitApprovalDialog } from '../components/policy/SubmitApprovalDialog';
import { VersionHistory } from '../components/policy/VersionHistory';
import { SendAcknowledgmentDialog } from '../components/policy/SendAcknowledgmentDialog';
import { AcknowledgmentStats } from '../components/policy/AcknowledgmentStats';

const STATUS_CFG = {
  draft: {
    cls: 'bg-slate-100 text-slate-600 border-slate-200',
    labelKey: 'policies.statusLabels.draft',
  },
  review: {
    cls: 'bg-amber-100 text-amber-700 border-amber-200',
    labelKey: 'policies.statusLabels.review',
  },
  submitted: {
    cls: 'bg-blue-100 text-blue-700 border-blue-200',
    labelKey: 'policies.statusLabels.submitted',
  },
  under_review: {
    cls: 'bg-indigo-100 text-indigo-700 border-indigo-200',
    labelKey: 'policies.statusLabels.under_review',
  },
  approved: {
    cls: 'bg-emerald-100 text-emerald-700 border-emerald-200',
    labelKey: 'policies.statusLabels.approved',
  },
  published: {
    cls: 'bg-green-100 text-green-700 border-green-200',
    labelKey: 'policies.statusLabels.published',
  },
  rejected: {
    cls: 'bg-red-100 text-red-700 border-red-200',
    labelKey: 'policies.statusLabels.rejected',
  },
  archived: {
    cls: 'bg-slate-100 text-slate-400 border-slate-200',
    labelKey: 'policies.statusLabels.archived',
  },
  deprecated: {
    cls: 'bg-red-100 text-red-700 border-red-200',
    labelKey: 'policies.statusLabels.deprecated',
  },
};

function StatusBadge({ status }) {
  const { t } = useUI();
  const cfg = STATUS_CFG[status] || STATUS_CFG.draft;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${cfg.cls}`}
    >
      {t(cfg.labelKey)}
    </span>
  );
}

export default function PolicyDetailPage() {
  const { id } = useParams();
  const { t, lang } = useUI();
  const { user } = useAuth();

  const [policy, setPolicy] = useState(null);
  const [approvals, setApprovals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [historyLoading, _setHistoryLoading] = useState(false);
  const [error, setError] = useState(null);
  const [actionDialog, setActionDialog] = useState(null); // 'approve'|'reject'|'return'
  const [submitDialog, setSubmitDialog] = useState(false);
  const [publishDialog, setPublishDialog] = useState(false);
  const [publishSummary, setPublishSummary] = useState('');
  const [publishing, setPublishing] = useState(false);
  const [ackDialog, setAckDialog] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [pol, hist] = await Promise.all([
        complianceAPI.getPolicy(id),
        complianceAPI.getApprovalHistory(id),
      ]);
      setPolicy(pol);
      setApprovals(Array.isArray(hist) ? hist : []);
    } catch (err) {
      setError(err.response?.data?.detail || t('policies.loadError'));
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleActionSuccess = () => {
    setActionDialog(null);
    setSubmitDialog(false);
    load();
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await complianceAPI.publish(id, publishSummary);
      setPublishDialog(false);
      setPublishSummary('');
      load();
    } catch (err) {
      alert(err.response?.data?.error || t('policies.actions.publishFailed'));
    } finally {
      setPublishing(false);
    }
  };

  const handleDownload = (url, name) => {
    if (!url) return;
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'policy';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (d) =>
    d
      ? new Date(d).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        })
      : '—';

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64 gap-2 text-slate-400">
        <Loader2 className="animate-spin h-5 w-5" />
        <span>{t('common.loading')}</span>
      </div>
    );
  }

  if (error || !policy) {
    return (
      <div className="flex flex-col items-center justify-center min-h-64 gap-3 text-red-500">
        <AlertCircle className="h-8 w-8" />
        <p>{error || t('policies.notFound')}</p>
        <Link to="/governance/policies" className="text-blue-500 underline text-sm">
          {t('policies.backToList')}
        </Link>
      </div>
    );
  }

  // Derived
  const canApprove = policy.can_approve;
  const isOwner = policy.created_by === user?.id || policy.owner === user?.id;
  const canSubmit = isOwner && ['draft', 'rejected', 'review'].includes(policy.status);
  const canPublish =
    (isOwner || user?.role === 'admin' || user?.role === 'grc_manager') &&
    policy.status === 'approved';
  const canSendAck =
    (isOwner || user?.role === 'admin' || user?.role === 'grc_manager') &&
    policy.status === 'published';

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
        <Link
          to="/governance/policies"
          className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          {t('policies.title')}
        </Link>
        <ArrowRight className="h-4 w-4 flex-shrink-0" />
        <span className="text-slate-800 dark:text-white font-medium truncate">{policy.title}</span>
      </div>

      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{policy.title}</h2>
            <StatusBadge status={policy.status} />
          </div>
          {policy.version && <span className="text-sm text-slate-400">v{policy.version}</span>}
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap gap-2">
          {canSubmit && (
            <button
              onClick={() => setSubmitDialog(true)}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
            >
              <Send size={15} />
              {t('policies.actions.submit')}
            </button>
          )}
          {canApprove && (
            <>
              <button
                onClick={() => setActionDialog('approve')}
                className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
              >
                <CheckCircle size={15} />
                {t('policies.actions.approve')}
              </button>
              <button
                onClick={() => setActionDialog('reject')}
                className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
              >
                <XCircle size={15} />
                {t('policies.actions.reject')}
              </button>
              <button
                onClick={() => setActionDialog('return')}
                className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
              >
                <RotateCcw size={15} />
                {t('policies.actions.return')}
              </button>
            </>
          )}
          {canPublish && (
            <button
              onClick={() => setPublishDialog(true)}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
            >
              <Globe size={15} />
              {t('policies.actions.publish')}
            </button>
          )}
          {canSendAck && (
            <button
              onClick={() => setAckDialog(true)}
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-bold transition-all shadow"
            >
              <CheckSquare size={15} />
              {t('acknowledgments.sendRequest')}
            </button>
          )}
          {policy.file_attachment && (
            <button
              onClick={() => handleDownload(policy.file_attachment, policy.title)}
              className="flex items-center gap-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 px-4 py-2 rounded-lg text-sm font-bold transition-all"
            >
              <Download size={15} />
              {t('policies.download')}
            </button>
          )}
        </div>
      </div>

      {/* Approval Status Bar */}
      <PageCard title={t('policies.approvalProgress')}>
        <ApprovalStatusBar status={policy.status} />
      </PageCard>

      {/* Main content + sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: description + document preview */}
        <div className="lg:col-span-2 space-y-6">
          {policy.description && (
            <PageCard title={t('policies.description')}>
              <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed">
                {policy.description}
              </p>
            </PageCard>
          )}

          {policy.file_attachment && (
            <PageCard title={t('policies.documentPreview')}>
              <div className="h-[500px] bg-slate-100 dark:bg-slate-950 rounded-lg overflow-hidden">
                <iframe
                  src={`${policy.file_attachment}#toolbar=0&navpanes=0`}
                  className="w-full h-full border-none"
                  title="PDF"
                />
              </div>
            </PageCard>
          )}
        </div>

        {/* Right: metadata */}
        <div className="space-y-4">
          <PageCard title={t('policies.metadata')}>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">
                  {t('policies.policyType')}
                </dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {policy.policy_type || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">
                  {t('policies.owner')}
                </dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {policy.owner_name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">
                  {t('policies.department')}
                </dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {policy.department_name || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">
                  {t('policies.nextReview')}
                </dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {formatDate(policy.next_review_date)}
                </dd>
              </div>
              {policy.published_at && (
                <div>
                  <dt className="text-xs text-slate-400 dark:text-slate-500">
                    {t('policies.publishedAt')}
                  </dt>
                  <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                    {formatDate(policy.published_at)}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-xs text-slate-400 dark:text-slate-500">
                  {t('policies.createdAt')}
                </dt>
                <dd className="font-medium text-slate-700 dark:text-slate-300 mt-0.5">
                  {formatDate(policy.created_at)}
                </dd>
              </div>
            </dl>
          </PageCard>
        </div>
      </div>

      {/* Approval History */}
      <PageCard
        title={
          <div className="flex items-center gap-2">
            <History className="h-4 w-4" />
            {t('policies.approvalHistory')}
          </div>
        }
      >
        <ApprovalHistory approvals={approvals} loading={historyLoading} />
      </PageCard>

      {/* Version History */}
      <PageCard
        title={
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-indigo-500" />
            {t('policies.versionHistory') || 'تاريخ الإصدارات'}
          </div>
        }
        subtitle={t('policies.versionHistorySubtitle') || 'كل إصدار منشور من هذه السياسة'}
      >
        <VersionHistory policyId={id} onRestore={load} />
      </PageCard>

      {/* Acknowledgment Stats */}
      {policy.status === 'published' && (
        <PageCard
          title={
            <div className="flex items-center gap-2">
              <CheckSquare className="h-4 w-4 text-indigo-500" />
              {t('acknowledgments.stats')}
            </div>
          }
        >
          <AcknowledgmentStats policyId={id} />
        </PageCard>
      )}

      {/* Publish dialog */}
      {publishDialog && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[70] p-4"
          onClick={() => setPublishDialog(false)}
        >
          <div
            className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md p-6 border dark:border-slate-700 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 mb-4">
              <Globe className="h-5 w-5 text-green-500" />
              <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                {t('policies.actions.publish')}
              </h3>
            </div>
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">
              {t('policies.publishDialog.description') ||
                'سيتم إنشاء إصدار جديد ونشر السياسة. أضف ملخصاً للتغييرات (اختياري).'}
            </p>
            <textarea
              value={publishSummary}
              onChange={(e) => setPublishSummary(e.target.value)}
              rows={3}
              placeholder={
                t('policies.publishDialog.summaryPlaceholder') || 'ملخص التغييرات في هذا الإصدار…'
              }
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-2 text-sm text-slate-800 dark:text-slate-100 resize-none outline-none focus:ring-2 ring-green-500 mb-4"
            />
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setPublishDialog(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {t('common.cancel')}
              </button>
              <button
                onClick={handlePublish}
                disabled={publishing}
                className="flex items-center gap-2 px-5 py-2 text-sm font-bold text-white bg-green-600 hover:bg-green-700 rounded-lg transition-all disabled:opacity-60"
              >
                {publishing && <Loader2 size={14} className="animate-spin" />}
                <Globe size={14} />
                {t('policies.actions.publish')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Dialogs */}
      {actionDialog && (
        <ApprovalActionDialog
          policyId={id}
          action={actionDialog}
          onSuccess={handleActionSuccess}
          onClose={() => setActionDialog(null)}
        />
      )}
      {submitDialog && (
        <SubmitApprovalDialog
          policyId={id}
          onSuccess={handleActionSuccess}
          onClose={() => setSubmitDialog(false)}
        />
      )}
      {ackDialog && (
        <SendAcknowledgmentDialog
          policyId={id}
          policyTitle={policy.title}
          policyVersion={policy.version}
          onSuccess={() => {}}
          onClose={() => setAckDialog(false)}
        />
      )}
    </div>
  );
}
