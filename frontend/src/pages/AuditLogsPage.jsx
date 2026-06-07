/* eslint-disable react-hooks/exhaustive-deps */
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Download, GitCompare, ChevronDown, ChevronUp } from 'lucide-react';
import { PageCard } from '../components/ui';
import { logsAPI } from '../services/systemAPI';
import { useUI } from '../context/useUI';
import Pagination from '../components/common/Pagination';
import VisualDiff from '../components/common/VisualDiff';

export default function AuditLogsPage() {
  const { t, lang } = useUI();
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalCount: 0,
    pageSize: 50,
  });
  const [filters, setFilters] = useState({
    action_type: '',
    object_type: '',
    user__full_name__icontains: '',
    search: '',
  });
  const [expandedLog, setExpandedLog] = useState(null);
  const [showChangesOnly, setShowChangesOnly] = useState(false);

  useEffect(() => {
    loadLogs(1);
  }, []);

  const loadLogs = async (page = 1) => {
    try {
      setLoading(true);
      setError(null);
      const params = { page, page_size: 50 };

      // Add filters if they have values
      if (filters.action_type) params.action_type = filters.action_type;
      if (filters.object_type) params.object_type = filters.object_type;
      if (filters.user__full_name__icontains)
        params.user__full_name__icontains = filters.user__full_name__icontains;
      if (filters.search) params.search = filters.search;

      const response = await logsAPI.getLogs(params);
      const data =
        response?.results !== undefined
          ? response
          : { results: Array.isArray(response) ? response : [], count: 0 };
      setLogs(data.results);
      setPagination({
        currentPage: data.current_page ?? page,
        totalPages: data.total_pages ?? 1,
        totalCount: data.count ?? data.results.length,
        pageSize: 50,
      });
    } catch (err) {
      console.error('Error loading logs:', err);
      setError(t('audit.loadError'));
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (field, value) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const clearFilters = () => {
    setFilters({
      action_type: '',
      object_type: '',
      user__full_name__icontains: '',
      search: '',
    });
  };

  const handleExportExcel = useCallback(async () => {
    try {
      // xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
      const { utils, writeFile } = await import('xlsx');
      const data = logs.map((log) => ({
        [t('audit.dateTime')]: log.timestamp
          ? new Date(log.timestamp).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')
          : '',
        [t('audit.user')]: log.user_name || t('audit.system'),
        [t('audit.action')]: log.action_display || log.action_type || '',
        [t('audit.objectTypeLabel')]: log.object_type || '',
        [t('audit.description')]: log.description || '',
        [t('audit.ipAddress')]: log.ip_address || '',
      }));
      const ws = utils.json_to_sheet(data);
      const wb = utils.book_new();
      utils.book_append_sheet(wb, ws, 'Audit Trail');
      ws['!cols'] = [{ wch: 22 }, { wch: 20 }, { wch: 15 }, { wch: 18 }, { wch: 40 }, { wch: 16 }];
      writeFile(wb, `audit-trail-${new Date().toISOString().split('T')[0]}.xlsx`);
    } catch (err) {
      console.error('Export failed:', err);
    }
  }, [logs, t, lang]);

  const getActionColor = (actionType) => {
    const colors = {
      login: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
      logout: 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-300',
      create: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
      update: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
      delete: 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
      approve: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300',
      reject: 'bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-300',
      export: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
      import: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
      view: 'bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300',
      status_change: 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    };
    return colors[actionType] || 'bg-gray-100 text-gray-800 dark:bg-gray-700/30 dark:text-gray-300';
  };

  const getObjectTypeLabel = (objectType) => t(`audit.objects.${objectType}`, objectType);

  const displayedLogs = useMemo(() => {
    if (!showChangesOnly) return logs;
    return logs.filter((l) => l.old_values || l.new_values);
  }, [logs, showChangesOnly]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        <span className="mr-3 text-gray-600">{t('audit.loading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <div className="text-red-600 text-center">
          <h3 className="text-lg font-semibold">{t('audit.loadErrorTitle')}</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{t('audit.title')}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{t('audit.subtitle')}</p>
        </div>
        <button
          onClick={handleExportExcel}
          className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          aria-label="تصدير Excel"
        >
          <Download className="h-4 w-4" />
          <span>تصدير Excel</span>
        </button>
      </div>

      {/* Filters */}
      <PageCard title={t('audit.filters')} subtitle="">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('audit.actionType')}
            </label>
            <select
              value={filters.action_type}
              onChange={(e) => handleFilterChange('action_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('audit.all')}</option>
              <option value="login">{t('audit.actions.login')}</option>
              <option value="logout">{t('audit.actions.logout')}</option>
              <option value="create">{t('audit.actions.create')}</option>
              <option value="update">{t('audit.actions.update')}</option>
              <option value="delete">{t('audit.actions.delete')}</option>
              <option value="approve">{t('audit.actions.approve')}</option>
              <option value="reject">{t('audit.actions.reject')}</option>
              <option value="export">{t('audit.actions.export')}</option>
              <option value="import">{t('audit.actions.import')}</option>
              <option value="status_change">{t('audit.actions.statusChange')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('audit.objectTypeLabel')}
            </label>
            <select
              value={filters.object_type}
              onChange={(e) => handleFilterChange('object_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="">{t('audit.all')}</option>
              <option value="user">{t('audit.objects.user')}</option>
              <option value="risk">{t('audit.objects.risk')}</option>
              <option value="asset">{t('audit.objects.asset')}</option>
              <option value="policy">{t('audit.objects.policy')}</option>
              <option value="compliance">{t('audit.objects.compliance')}</option>
              <option value="evidence">{t('audit.objects.evidence')}</option>
              <option value="exception">{t('audit.objects.exception')}</option>
              <option value="audit">{t('audit.objects.audit')}</option>
              <option value="system">{t('audit.objects.system')}</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('audit.user')}
            </label>
            <input
              type="text"
              value={filters.user__full_name__icontains}
              onChange={(e) => handleFilterChange('user__full_name__icontains', e.target.value)}
              placeholder={t('audit.userPlaceholder')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              {t('audit.searchLabel')}
            </label>
            <input
              type="text"
              value={filters.search}
              onChange={(e) => handleFilterChange('search', e.target.value)}
              placeholder={t('audit.searchDescPlaceholder')}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            onClick={() => loadLogs(1)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
          >
            {t('audit.searchBtn')}
          </button>
          <button
            onClick={clearFilters}
            className="px-4 py-2 bg-gray-300 text-gray-700 rounded-md hover:bg-gray-400"
          >
            {t('audit.clearFilters')}
          </button>
          <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer select-none ms-2">
            <input
              type="checkbox"
              checked={showChangesOnly}
              onChange={(e) => setShowChangesOnly(e.target.checked)}
              className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
            />
            <GitCompare className="h-3.5 w-3.5 text-violet-500" />
            {t('diff.showChangesOnly')}
          </label>
        </div>
      </PageCard>

      <PageCard
        title={t('audit.events')}
        subtitle={`${t('audit.totalRecords')} ${pagination.totalCount} ${t('audit.records')}`}
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-right">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
                <th className="px-4 py-3">{t('audit.dateTime')}</th>
                <th className="px-4 py-3">{t('audit.action')}</th>
                <th className="px-4 py-3">{t('audit.objectTypeLabel')}</th>
                <th className="px-4 py-3">{t('audit.user')}</th>
                <th className="px-4 py-3">{t('audit.description')}</th>
                <th className="px-4 py-3">{t('diff.changes')}</th>
                <th className="px-4 py-3">{t('audit.ipAddress')}</th>
              </tr>
            </thead>
            <tbody>
              {displayedLogs.map((log) => {
                const hasChanges = !!(log.old_values || log.new_values);
                const isExpanded = expandedLog === log.id;
                return (
                  <>
                    <tr
                      key={log.id}
                      onClick={() => hasChanges && setExpandedLog(isExpanded ? null : log.id)}
                      className={`border-b border-slate-100 text-sm text-slate-700 transition-colors dark:border-slate-800 dark:text-slate-200 ${hasChanges ? 'cursor-pointer hover:bg-violet-50 dark:hover:bg-violet-900/10' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}`}
                    >
                      <td
                        className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300"
                        dir="ltr"
                      >
                        {log.timestamp
                          ? new Date(log.timestamp).toLocaleString(
                              lang === 'ar' ? 'ar-SA' : 'en-US',
                              {
                                year: 'numeric',
                                month: '2-digit',
                                day: '2-digit',
                                hour: '2-digit',
                                minute: '2-digit',
                                second: '2-digit',
                                hour12: false,
                              }
                            )
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getActionColor(log.action_type)}`}
                        >
                          {log.action_display || log.action_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <span>{getObjectTypeLabel(log.object_type)}</span>
                        {log.object_name && (
                          <span
                            className="block text-slate-400 dark:text-slate-500 truncate max-w-[180px]"
                            title={log.object_name}
                          >
                            {log.object_name}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs font-mono text-slate-700 dark:text-slate-200">
                        {log.user_name || t('audit.system')}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-700 dark:text-slate-200">
                        {log.description}
                      </td>
                      <td className="px-4 py-3">
                        {hasChanges ? (
                          <div className="flex items-center gap-1">
                            <VisualDiff
                              oldValues={log.old_values}
                              newValues={log.new_values}
                              compact
                            />
                            {isExpanded ? (
                              <ChevronUp className="h-3 w-3 text-slate-400 shrink-0" />
                            ) : (
                              <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300 dark:text-slate-600">—</span>
                        )}
                      </td>
                      <td
                        className="px-4 py-3 text-xs text-slate-600 dark:text-slate-300"
                        dir="ltr"
                      >
                        {log.ip_address || 'N/A'}
                      </td>
                    </tr>
                    {isExpanded && hasChanges && (
                      <tr key={`${log.id}-diff`} className="bg-slate-50 dark:bg-slate-800/60">
                        <td colSpan={7} className="px-6 py-4">
                          <div className="rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-4">
                            <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300">
                              <GitCompare className="h-4 w-4 text-violet-500" />
                              {t('diff.changes')}
                            </h4>
                            <VisualDiff oldValues={log.old_values} newValues={log.new_values} />
                          </div>
                        </td>
                      </tr>
                    )}
                  </>
                );
              })}
              {displayedLogs.length === 0 && (
                <tr>
                  <td colSpan="7" className="px-6 py-12 text-center text-sm text-gray-500">
                    <div className="text-4xl mb-2">📋</div>
                    <p>{t('audit.noRecords')}</p>
                    <p className="text-xs">{t('audit.noRecordsSubtitle')}</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <Pagination
          currentPage={pagination.currentPage}
          totalPages={pagination.totalPages}
          totalCount={pagination.totalCount}
          pageSize={pagination.pageSize}
          onPageChange={loadLogs}
          loading={loading}
        />
      </PageCard>
    </div>
  );
}
