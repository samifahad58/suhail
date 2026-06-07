import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  AlertTriangle,
  Shield,
  Plus,
  Search,
  AlertOctagon,
  ExternalLink,
} from 'lucide-react';
import { PageCard, StatCard } from '../../components/ui';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';
import { vendorAPI } from '../../services/vendorAPI';
import VendorFormModal from './VendorFormModal';

const CRITICALITY_COLORS = {
  critical:
    'bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-300 dark:border-red-800/50',
  high: 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-900/30 dark:text-orange-300 dark:border-orange-800/50',
  medium:
    'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-900/30 dark:text-amber-300 dark:border-amber-800/50',
  low: 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-300 dark:border-emerald-800/50',
};

const STATUS_COLORS = {
  active: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  prospective: 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300',
  suspended: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  terminated: 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

export default function VendorsPage() {
  const { t } = useUI();
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterCriticality, setFilterCriticality] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [modalOpen, setModalOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vendorData, statsData] = await Promise.all([
        vendorAPI.getVendors(),
        vendorAPI.getVendorStats(),
      ]);
      const list = Array.isArray(vendorData) ? vendorData : vendorData.results || [];
      setVendors(list);
      setStats(statsData);
    } catch (err) {
      setError(
        err?.response?.data?.detail || t('vendors.errors.loadFailed', 'Failed to load vendors')
      );
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (filterType && v.vendor_type !== filterType) return false;
      if (filterCriticality && v.criticality !== filterCriticality) return false;
      if (filterStatus && v.status !== filterStatus) return false;
      if (q) {
        const hay = `${v.name || ''} ${v.name_ar || ''} ${v.legal_name || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [vendors, search, filterType, filterCriticality, filterStatus]);

  const handleCreate = async (data) => {
    await vendorAPI.createVendor(data);
    await load();
  };

  const isOverdue = (dateStr) => {
    if (!dateStr) return false;
    return new Date(dateStr) < new Date();
  };

  const selectClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
            {t('vendors.title', 'الجهات الخارجية')}
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {t('vendors.subtitle', 'إدارة الجهات الخارجية وتقييم مخاطرها (TPRM)')}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} data-testid="vendors-add-button">
          <Plus className="h-4 w-4 me-1" />
          {t('vendors.addVendor', 'إضافة جهة')}
        </Button>
      </div>

      {/* Stats cards */}
      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
        data-testid="vendors-stats"
      >
        <StatCard
          label={t('vendors.stats.total', 'إجمالي الجهات')}
          value={stats?.total_vendors ?? '—'}
          icon={Building2}
          variant="primary"
        />
        <StatCard
          label={t('vendors.stats.critical', 'جهات حرجة')}
          value={stats?.critical_vendors ?? '—'}
          icon={AlertOctagon}
          variant="danger"
        />
        <StatCard
          label={t('vendors.stats.overdueReviews', 'مراجعات متأخرة')}
          value={stats?.overdue_reviews ?? '—'}
          icon={AlertTriangle}
          variant={stats?.overdue_reviews > 0 ? 'warning' : 'default'}
        />
        <StatCard
          label={t('vendors.stats.openFindings', 'ملاحظات مفتوحة')}
          value={stats?.open_findings ?? '—'}
          icon={Shield}
          variant={stats?.open_findings > 0 ? 'warning' : 'default'}
        />
      </div>

      {/* Filters + table */}
      <PageCard
        title={t('vendors.listTitle', 'قائمة الجهات الخارجية')}
        subtitle={`${filtered.length} / ${vendors.length}`}
      >
        <div className="mb-4 flex flex-wrap gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute inset-y-0 start-3 my-auto h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder={t('vendors.searchPlaceholder', 'ابحث بالاسم...')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${selectClass} w-full ps-9`}
            />
          </div>
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className={selectClass}
            aria-label={t('vendors.fields.type', 'Type')}
          >
            <option value="">{t('vendors.filter.allTypes', 'جميع الأنواع')}</option>
            <option value="technology">{t('vendors.type.technology', 'تقنية')}</option>
            <option value="hosting">{t('vendors.type.hosting', 'استضافة')}</option>
            <option value="consulting">{t('vendors.type.consulting', 'استشارات')}</option>
            <option value="legal">{t('vendors.type.legal', 'قانوني')}</option>
            <option value="financial">{t('vendors.type.financial', 'مالي')}</option>
            <option value="hardware">{t('vendors.type.hardware', 'أجهزة')}</option>
            <option value="outsourcing">{t('vendors.type.outsourcing', 'إسناد')}</option>
            <option value="other">{t('vendors.type.other', 'أخرى')}</option>
          </select>
          <select
            value={filterCriticality}
            onChange={(e) => setFilterCriticality(e.target.value)}
            className={selectClass}
            aria-label={t('vendors.fields.criticality', 'Criticality')}
          >
            <option value="">{t('vendors.filter.allCriticality', 'كل الخطورات')}</option>
            <option value="critical">{t('vendors.criticality.critical', 'حرج')}</option>
            <option value="high">{t('vendors.criticality.high', 'عالٍ')}</option>
            <option value="medium">{t('vendors.criticality.medium', 'متوسط')}</option>
            <option value="low">{t('vendors.criticality.low', 'منخفض')}</option>
          </select>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className={selectClass}
            aria-label={t('vendors.fields.status', 'Status')}
          >
            <option value="">{t('vendors.filter.allStatuses', 'كل الحالات')}</option>
            <option value="active">{t('vendors.status.active', 'نشط')}</option>
            <option value="prospective">{t('vendors.status.prospective', 'مرشح')}</option>
            <option value="suspended">{t('vendors.status.suspended', 'موقوف')}</option>
            <option value="terminated">{t('vendors.status.terminated', 'منتهٍ')}</option>
          </select>
        </div>

        {error && (
          <div className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
            {error}
          </div>
        )}

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {t('common.loading', 'جاري التحميل...')}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            {t('vendors.empty', 'لا توجد جهات خارجية مطابقة')}
          </div>
        ) : (
          <div className="overflow-x-auto" data-testid="vendors-table">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  <th className="py-3 px-3 text-start">{t('vendors.fields.name', 'الاسم')}</th>
                  <th className="py-3 px-3 text-start">{t('vendors.fields.type', 'النوع')}</th>
                  <th className="py-3 px-3 text-start">
                    {t('vendors.fields.criticality', 'الخطورة')}
                  </th>
                  <th className="py-3 px-3 text-start">{t('vendors.fields.status', 'الحالة')}</th>
                  <th className="py-3 px-3 text-start">
                    {t('vendors.fields.nextReview', 'موعد المراجعة')}
                  </th>
                  <th className="py-3 px-3 text-start">
                    {t('vendors.fields.openFindings', 'ملاحظات')}
                  </th>
                  <th className="py-3 px-3"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((v) => {
                  const overdue = isOverdue(v.next_review_date);
                  return (
                    <tr
                      key={v.id}
                      className="border-b border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                    >
                      <td className="px-3 py-3">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {v.name}
                        </div>
                        {v.name_ar && <div className="text-xs text-slate-500">{v.name_ar}</div>}
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {v.vendor_type_display || v.vendor_type}
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-medium ${
                            CRITICALITY_COLORS[v.criticality] || ''
                          }`}
                        >
                          {t(`vendors.criticality.${v.criticality}`, v.criticality)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
                            STATUS_COLORS[v.status] || ''
                          }`}
                        >
                          {t(`vendors.status.${v.status}`, v.status)}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={
                            overdue
                              ? 'font-semibold text-red-600 dark:text-red-400'
                              : 'text-slate-600 dark:text-slate-300'
                          }
                        >
                          {v.next_review_date || '—'}
                          {overdue && (
                            <AlertTriangle className="ms-1 inline h-4 w-4 align-text-bottom" />
                          )}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-slate-600 dark:text-slate-300">
                        {v.open_findings_count ?? 0}
                      </td>
                      <td className="px-3 py-3 text-end">
                        <button
                          type="button"
                          onClick={() => navigate(`/vendors/${v.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-xs text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                          aria-label={t('common.view', 'View')}
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          {t('common.view', 'عرض')}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      <VendorFormModal
        open={modalOpen}
        vendor={null}
        onClose={() => setModalOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
}
