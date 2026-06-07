import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  ClipboardCheck,
  Info,
  Plus,
  Edit3,
  Shield,
  AlertTriangle,
} from 'lucide-react';
import { PageCard } from '../../components/ui';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';
import { vendorAPI } from '../../services/vendorAPI';
import VendorFormModal from './VendorFormModal';

const TABS = ['overview', 'contracts', 'assessments', 'risks'];

export default function VendorDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useUI();

  const [vendor, setVendor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState('overview');
  const [editOpen, setEditOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await vendorAPI.getVendor(id);
      setVendor(data);
    } catch (err) {
      setError(
        err?.response?.data?.detail || t('vendors.errors.loadFailed', 'Failed to load vendor')
      );
    } finally {
      setLoading(false);
    }
  }, [id, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdate = async (data) => {
    await vendorAPI.updateVendor(id, data);
    await load();
  };

  const handleAddContract = async () => {
    const contractNumber = window.prompt(t('vendors.contracts.promptNumber', 'Contract number:'));
    if (!contractNumber) return;
    const startDate = window.prompt(t('vendors.contracts.promptStart', 'Start date (YYYY-MM-DD):'));
    if (!startDate) return;
    try {
      await vendorAPI.createVendorContract(id, {
        contract_number: contractNumber,
        start_date: startDate,
        currency: 'SAR',
        renewal_type: 'manual',
      });
      await load();
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to create contract');
    }
  };

  const handleAddAssessment = async () => {
    try {
      await vendorAPI.createVendorAssessment(id, {
        assessment_type: 'initial',
        status: 'draft',
      });
      await load();
    } catch (err) {
      alert(err?.response?.data?.detail || 'Failed to create assessment');
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="py-20 text-center text-sm text-slate-500">
          {t('common.loading', 'جاري التحميل...')}
        </div>
      </div>
    );
  }

  if (error || !vendor) {
    return (
      <div className="p-6">
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
          {error || t('vendors.errors.notFound', 'Vendor not found')}
        </div>
      </div>
    );
  }

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  return (
    <div className="space-y-6 p-6">
      <button
        type="button"
        onClick={() => navigate('/vendors')}
        className="inline-flex items-center gap-1 text-sm text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
      >
        <BackIcon className="h-4 w-4" />
        {t('vendors.backToList', 'العودة للقائمة')}
      </button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{vendor.name}</h1>
          {vendor.name_ar && <p className="text-slate-500 dark:text-slate-400">{vendor.name_ar}</p>}
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {vendor.vendor_type_display || vendor.vendor_type}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {t(`vendors.criticality.${vendor.criticality}`, vendor.criticality)}
            </span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {t(`vendors.status.${vendor.status}`, vendor.status)}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate(`/vendors/${id}/assess`)}>
            <Shield className="h-4 w-4 me-1" />
            {t('wizard.startAssessment', 'Start Assessment')}
          </Button>
          <Button variant="outline" onClick={() => setEditOpen(true)}>
            <Edit3 className="h-4 w-4 me-1" />
            {t('common.edit', 'Edit')}
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div
        className="flex gap-1 border-b border-slate-200 dark:border-slate-700"
        role="tablist"
        data-testid="vendor-tabs"
      >
        {TABS.map((key) => {
          const Icon =
            key === 'overview'
              ? Info
              : key === 'contracts'
                ? FileText
                : key === 'assessments'
                  ? ClipboardCheck
                  : AlertTriangle;
          const active = tab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium transition-colors ${
                active
                  ? 'border-b-2 border-sky-500 text-sky-700 dark:text-sky-300'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t(
                `vendors.tabs.${key}`,
                key === 'overview'
                  ? 'نظرة عامة'
                  : key === 'contracts'
                    ? 'العقود'
                    : key === 'assessments'
                      ? 'التقييمات'
                      : 'المخاطر'
              )}
            </button>
          );
        })}
      </div>

      {/* Tab panels */}
      {tab === 'overview' && (
        <PageCard title={t('vendors.tabs.overview', 'نظرة عامة')}>
          <dl className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label={t('vendors.fields.legalName', 'Legal Name')} value={vendor.legal_name} />
            <Field label={t('vendors.fields.country', 'Country')} value={vendor.country} />
            <Field
              label={t('vendors.fields.contactName', 'Primary Contact')}
              value={vendor.primary_contact_name}
            />
            <Field
              label={t('vendors.fields.contactEmail', 'Contact Email')}
              value={vendor.primary_contact_email}
            />
            <Field
              label={t('vendors.fields.inherentRisk', 'Inherent Risk')}
              value={vendor.inherent_risk_score}
            />
            <Field
              label={t('vendors.fields.residualRisk', 'Residual Risk')}
              value={vendor.residual_risk_score}
            />
            <Field
              label={t('vendors.fields.onboarding', 'Onboarded')}
              value={vendor.onboarding_date}
            />
            <Field
              label={t('vendors.fields.nextReview', 'Next Review')}
              value={vendor.next_review_date}
            />
          </dl>
        </PageCard>
      )}

      {tab === 'contracts' && (
        <PageCard
          title={t('vendors.tabs.contracts', 'العقود')}
          action={
            <Button size="sm" onClick={handleAddContract}>
              <Plus className="h-4 w-4 me-1" />
              {t('vendors.contracts.add', 'إضافة عقد')}
            </Button>
          }
        >
          {vendor.contracts?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                    <th className="px-3 py-2 text-start">
                      {t('vendors.contracts.number', 'الرقم')}
                    </th>
                    <th className="px-3 py-2 text-start">
                      {t('vendors.contracts.title', 'العنوان')}
                    </th>
                    <th className="px-3 py-2 text-start">
                      {t('vendors.contracts.start', 'تاريخ البداية')}
                    </th>
                    <th className="px-3 py-2 text-start">
                      {t('vendors.contracts.end', 'تاريخ الانتهاء')}
                    </th>
                    <th className="px-3 py-2 text-start">
                      {t('vendors.contracts.value', 'القيمة السنوية')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {vendor.contracts.map((c) => (
                    <tr key={c.id} className="border-b border-slate-100 dark:border-slate-800">
                      <td className="px-3 py-2 font-medium">{c.contract_number}</td>
                      <td className="px-3 py-2">{c.title || '—'}</td>
                      <td className="px-3 py-2">{c.start_date}</td>
                      <td className="px-3 py-2">{c.end_date || '—'}</td>
                      <td className="px-3 py-2">
                        {c.annual_value
                          ? `${Number(c.annual_value).toLocaleString()} ${c.currency}`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">
              {t('vendors.contracts.empty', 'لا توجد عقود مسجلة')}
            </p>
          )}
        </PageCard>
      )}

      {tab === 'assessments' && (
        <PageCard
          title={t('vendors.tabs.assessments', 'التقييمات')}
          action={
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => navigate(`/vendor-findings?vendor=${id}`)}
              >
                <AlertTriangle className="h-4 w-4 me-1" />
                {t('vendors.assessments.manageFindings', 'Manage Findings')}
              </Button>
              <Button size="sm" onClick={handleAddAssessment}>
                <Plus className="h-4 w-4 me-1" />
                {t('vendors.assessments.add', 'إضافة تقييم')}
              </Button>
            </div>
          }
        >
          {vendor.assessments?.length ? (
            <div className="space-y-4">
              {vendor.assessments.map((a) => (
                <div
                  key={a.id}
                  className="rounded-lg border border-slate-200 p-4 dark:border-slate-700"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {a.assessment_type_display || a.assessment_type}
                      </div>
                      <div className="text-xs text-slate-500">
                        {t(`vendors.assessmentStatus.${a.status}`, a.status_display || a.status)} ·{' '}
                        {a.created_at?.slice(0, 10)}
                      </div>
                    </div>
                    <div className="flex gap-4 text-xs text-slate-600 dark:text-slate-300">
                      <span>
                        {t('vendors.fields.inherentRisk', 'Inherent')}:{' '}
                        <strong>{a.inherent_risk_score ?? '—'}</strong>
                      </span>
                      <span>
                        {t('vendors.fields.residualRisk', 'Residual')}:{' '}
                        <strong>{a.residual_risk_score ?? '—'}</strong>
                      </span>
                      <span>
                        {t('vendors.fields.findings', 'Findings')}:{' '}
                        <strong>{a.findings_count ?? 0}</strong>
                      </span>
                    </div>
                  </div>
                  {a.findings_summary && (
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {a.findings_summary}
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-sm text-slate-500">
              {t('vendors.assessments.empty', 'لا توجد تقييمات')}
            </p>
          )}
        </PageCard>
      )}

      {tab === 'risks' && <RelatedRisks vendorId={id} t={t} />}

      <VendorFormModal
        open={editOpen}
        vendor={vendor}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />
    </div>
  );
}

function RelatedRisks({ vendorId, t }) {
  const [risks, setRisks] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    import('../../services/riskAPI').then(({ riskAPI }) => {
      riskAPI
        .getRisks({ vendor: vendorId })
        .then((data) => {
          setRisks(Array.isArray(data) ? data : data.results || []);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    });
  }, [vendorId]);

  const LEVEL_COLORS = {
    Critical: 'text-red-600 dark:text-red-400',
    High: 'text-orange-600 dark:text-orange-400',
    Medium: 'text-amber-600 dark:text-amber-400',
    Low: 'text-emerald-600 dark:text-emerald-400',
  };

  return (
    <PageCard title={t('vendors.tabs.risks', 'Related Risks')} subtitle={`${risks.length}`}>
      {loading ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {t('common.loading', 'Loading...')}
        </p>
      ) : risks.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          {t('vendors.risks.empty', 'No risks linked to this vendor')}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-700 dark:text-slate-400">
                <th className="px-3 py-2 text-start">{t('findings.fields.title', 'Title')}</th>
                <th className="px-3 py-2 text-start">
                  {t('vendors.fields.inherentRisk', 'Inherent')}
                </th>
                <th className="px-3 py-2 text-start">
                  {t('vendors.fields.residualRisk', 'Residual')}
                </th>
                <th className="px-3 py-2 text-start">{t('vendors.fields.status', 'Status')}</th>
              </tr>
            </thead>
            <tbody>
              {risks.map((r) => (
                <tr
                  key={r.id}
                  className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50 cursor-pointer"
                  onClick={() => navigate(`/risks/register`)}
                >
                  <td className="px-3 py-2 font-medium text-slate-900 dark:text-slate-100">
                    {r.risk_title}
                  </td>
                  <td className={`px-3 py-2 font-semibold ${LEVEL_COLORS[r.inherent_level] || ''}`}>
                    {r.inherent_score ?? '—'}
                  </td>
                  <td className={`px-3 py-2 font-semibold ${LEVEL_COLORS[r.residual_level] || ''}`}>
                    {r.residual_score ?? '—'}
                  </td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-300">
                    {r.implementation_status || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageCard>
  );
}

function Field({ label, value }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 text-sm text-slate-900 dark:text-slate-100">{value || '—'}</dd>
    </div>
  );
}
