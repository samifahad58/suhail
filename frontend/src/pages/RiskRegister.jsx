import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Filter,
  AlertTriangle,
  Shield,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageCard, SeverityBadge } from '../components/ui';
import { ProtectedButton } from '../components/ui/ProtectedComponents';
import ExportButton from '../components/ui/ExportButton';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import { useRBAC } from '../hooks/useRBAC';

const MOCK_RISKS = [
  {
    id: 'R-001',
    title: 'Ransomware Attack on Core Banking Database',
    category: 'Security',
    inherentRisk: 'High',
    residualRisk: 'Medium',
    status: 'In Progress',
    owner: 'Security Team',
    lastUpdated: '2024-01-15',
    likelihood: 4,
    impact: 5,
  },
  {
    id: 'R-002',
    title: 'DDoS Attacks on E-Services Portal',
    category: 'Availability',
    inherentRisk: 'Medium',
    residualRisk: 'Low',
    status: 'Mitigated',
    owner: 'Infrastructure Team',
    lastUpdated: '2024-01-14',
    likelihood: 3,
    impact: 3,
  },
  {
    id: 'R-003',
    title: 'Phishing Attacks on Email Systems',
    category: 'Security',
    inherentRisk: 'High',
    residualRisk: 'Medium',
    status: 'In Progress',
    owner: 'Security Team',
    lastUpdated: '2024-01-16',
    likelihood: 4,
    impact: 4,
  },
  {
    id: 'R-004',
    title: 'Privileged Account Compromise in IAM',
    category: 'Access Control',
    inherentRisk: 'Critical',
    residualRisk: 'High',
    status: 'Open',
    owner: 'Identity Team',
    lastUpdated: '2024-01-16',
    likelihood: 5,
    impact: 5,
  },
  {
    id: 'R-005',
    title: 'Insider Threat on Internal Network',
    category: 'Operational',
    inherentRisk: 'Medium',
    residualRisk: 'Medium',
    status: 'Accepted',
    owner: 'Risk Management',
    lastUpdated: '2024-01-13',
    likelihood: 2,
    impact: 3,
  },
  {
    id: 'R-006',
    title: 'Data Loss Prevention Failure',
    category: 'Compliance',
    inherentRisk: 'High',
    residualRisk: 'Low',
    status: 'Mitigated',
    owner: 'Compliance Team',
    lastUpdated: '2024-01-12',
    likelihood: 3,
    impact: 4,
  },
  {
    id: 'R-007',
    title: 'Third-Party Vendor Risk',
    category: 'Strategic',
    inherentRisk: 'Medium',
    residualRisk: 'Medium',
    status: 'In Progress',
    owner: 'Procurement',
    lastUpdated: '2024-01-15',
    likelihood: 3,
    impact: 3,
  },
  {
    id: 'R-008',
    title: 'Cloud Misconfiguration',
    category: 'Technical',
    inherentRisk: 'High',
    residualRisk: 'Low',
    status: 'Mitigated',
    owner: 'Cloud Team',
    lastUpdated: '2024-01-11',
    likelihood: 2,
    impact: 4,
  },
];

const STATUS_ICONS = {
  Open: <AlertCircle className="h-4 w-4 text-amber-500" />,
  'In Progress': <Clock className="h-4 w-4 text-blue-500" />,
  Mitigated: <CheckCircle className="h-4 w-4 text-green-500" />,
  Accepted: <Shield className="h-4 w-4 text-slate-500" />,
};

export default function RiskRegisterPage() {
  const { risks } = useApp();
  const { t } = useUI();
  useRBAC();
  const [searchParams] = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedInherentRisk, setSelectedInherentRisk] = useState('All');
  const [selectedResidualRisk, setSelectedResidualRisk] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [showFilters, setShowFilters] = useState(false);

  const CATEGORIES = useMemo(
    () => [
      { value: 'All', label: t('riskRegister.categories.all') },
      { value: 'Security', label: t('riskRegister.categories.security') },
      { value: 'Availability', label: t('riskRegister.categories.availability') },
      { value: 'Access Control', label: t('riskRegister.categories.accessControl') },
      { value: 'Operational', label: t('riskRegister.categories.operational') },
      { value: 'Compliance', label: t('riskRegister.categories.compliance') },
      { value: 'Strategic', label: t('riskRegister.categories.strategic') },
      { value: 'Technical', label: t('riskRegister.categories.technical') },
    ],
    [t]
  );

  const RISK_LEVELS = useMemo(
    () => [
      { value: 'All', label: t('riskRegister.levels.all') },
      { value: 'Critical', label: t('riskRegister.levels.critical') },
      { value: 'High', label: t('riskRegister.levels.high') },
      { value: 'Medium', label: t('riskRegister.levels.medium') },
      { value: 'Low', label: t('riskRegister.levels.low') },
    ],
    [t]
  );

  const STATUSES = useMemo(
    () => [
      { value: 'All', label: t('riskRegister.statuses.all') },
      { value: 'Open', label: t('riskRegister.statuses.open') },
      { value: 'In Progress', label: t('riskRegister.statuses.inProgress') },
      { value: 'Mitigated', label: t('riskRegister.statuses.mitigated') },
      { value: 'Accepted', label: t('riskRegister.statuses.accepted') },
    ],
    [t]
  );

  // Handle URL parameters from Risk Matrix
  useEffect(() => {
    const likelihood = searchParams.get('likelihood');
    const impact = searchParams.get('impact');
    const level = searchParams.get('level');

    if (likelihood && impact) {
      // Show notification about matrix filtering
      console.warn(
        `Filtered from Risk Matrix: Likelihood ${likelihood}, Impact ${impact}, Level ${level}`
      );
    }
  }, [searchParams]);

  // Use real risks data if available, otherwise use mock data
  const risksData =
    risks && risks.length > 0
      ? risks.map((risk) => ({
          id: risk.risk_unique_id || `R-${risk.id}`,
          title: risk.risk_title || risk.title || 'Untitled Risk',
          category: risk.category || 'Security',
          inherentRisk: risk.inherent_level || 'Medium',
          residualRisk: risk.residual_level || 'Low',
          status: risk.status || 'Open',
          owner: risk.risk_owner || 'Unassigned',
          lastUpdated: risk.updated_at || new Date().toISOString().split('T')[0],
          likelihood: risk.likelihood || Math.floor(Math.random() * 5) + 1,
          impact: risk.impact || Math.floor(Math.random() * 5) + 1,
        }))
      : MOCK_RISKS;

  const filteredRisks = useMemo(() => {
    return risksData.filter((risk) => {
      const matchesSearch =
        searchTerm === '' ||
        risk.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        risk.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        risk.owner.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesCategory = selectedCategory === 'All' || risk.category === selectedCategory;
      const matchesInherentRisk =
        selectedInherentRisk === 'All' || risk.inherentRisk === selectedInherentRisk;
      const matchesResidualRisk =
        selectedResidualRisk === 'All' || risk.residualRisk === selectedResidualRisk;
      const matchesStatus = selectedStatus === 'All' || risk.status === selectedStatus;

      // Handle Risk Matrix filtering from URL parameters
      const matrixLikelihood = searchParams.get('likelihood');
      const matrixImpact = searchParams.get('impact');
      const matchesMatrix =
        !matrixLikelihood ||
        !matrixImpact ||
        (risk.likelihood === parseInt(matrixLikelihood) && risk.impact === parseInt(matrixImpact));

      return (
        matchesSearch &&
        matchesCategory &&
        matchesInherentRisk &&
        matchesResidualRisk &&
        matchesStatus &&
        matchesMatrix
      );
    });
  }, [
    risksData,
    searchTerm,
    selectedCategory,
    selectedInherentRisk,
    selectedResidualRisk,
    selectedStatus,
    searchParams,
  ]);

  const clearFilters = () => {
    setSelectedCategory('All');
    setSelectedInherentRisk('All');
    setSelectedResidualRisk('All');
    setSelectedStatus('All');
    setSearchTerm('');
    // Clear URL parameters
    window.history.replaceState({}, '', '/dashboard/risks');
  };

  const activeFiltersCount = [
    selectedCategory !== 'All',
    selectedInherentRisk !== 'All',
    selectedResidualRisk !== 'All',
    selectedStatus !== 'All',
    searchTerm !== '',
    searchParams.get('likelihood') !== null,
    searchParams.get('impact') !== null,
  ].filter(Boolean).length;

  // Get matrix filter info for display
  const matrixFilter =
    searchParams.get('likelihood') && searchParams.get('impact')
      ? {
          likelihood: searchParams.get('likelihood'),
          impact: searchParams.get('impact'),
          level: searchParams.get('level'),
        }
      : null;
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t('riskRegister.title')}</h1>
          <p className="mt-1 text-sm text-slate-500">{t('riskRegister.subtitle')}</p>
          {matrixFilter && (
            <div className="mt-2 flex items-center gap-2 text-sm text-blue-600 bg-blue-50 px-3 py-1 rounded-lg">
              <Filter className="h-4 w-4" />
              {t('riskRegister.matrixFilterMsg')
                .replace('{impact}', matrixFilter.impact)
                .replace('{likelihood}', matrixFilter.likelihood)
                .replace('{level}', matrixFilter.level)}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <ExportButton
            type="risk-register"
            data={filteredRisks}
            options={{
              filters: {
                category: selectedCategory,
                inherentRisk: selectedInherentRisk,
                residualRisk: selectedResidualRisk,
                status: selectedStatus,
                search: searchTerm,
              },
              summary: {
                total: filteredRisks.length,
                open: filteredRisks.filter((r) => r.status === 'Open').length,
                inProgress: filteredRisks.filter((r) => r.status === 'In Progress').length,
                mitigated: filteredRisks.filter((r) => r.status === 'Mitigated').length,
              },
            }}
          />
          <div className="flex items-center gap-2 text-sm text-slate-600">
            <AlertTriangle className="h-4 w-4" />
            {t('riskRegister.totalRisks')} {filteredRisks.length}
          </div>
        </div>
      </div>

      {/* Search and Filters */}
      <PageCard>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder={t('riskRegister.searchPlaceholder')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          {/* Filter Toggle */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
            >
              <Filter className="h-4 w-4" />
              {t('riskRegister.filters')}
              {activeFiltersCount > 0 && (
                <span className="bg-blue-500 text-white text-xs rounded-full px-2 py-0.5">
                  {activeFiltersCount}
                </span>
              )}
            </button>
            {activeFiltersCount > 0 && (
              <button
                onClick={clearFilters}
                className="text-sm text-slate-500 hover:text-slate-700 transition-colors"
              >
                {t('riskRegister.clearAll')}
              </button>
            )}
          </div>
        </div>

        {/* Filter Options */}
        {showFilters && (
          <div className="border-t border-slate-200 pt-4 mt-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  {t('riskRegister.category')}
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  {t('riskRegister.inherentRisk')}
                </label>
                <select
                  value={selectedInherentRisk}
                  onChange={(e) => setSelectedInherentRisk(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {RISK_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  {t('riskRegister.residualRisk')}
                </label>
                <select
                  value={selectedResidualRisk}
                  onChange={(e) => setSelectedResidualRisk(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {RISK_LEVELS.map((level) => (
                    <option key={level.value} value={level.value}>
                      {level.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-2">
                  {t('riskRegister.status')}
                </label>
                <select
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {STATUSES.map((status) => (
                    <option key={status.value} value={status.value}>
                      {status.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        )}
      </PageCard>

      {/* Risk Table */}
      <PageCard>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-4 py-3 text-left">{t('riskRegister.table.id')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.title')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.category')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.inherentRisk')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.residualRisk')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.status')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.owner')}</th>
                <th className="px-4 py-3 text-left">{t('riskRegister.table.lastUpdated')}</th>
              </tr>
            </thead>
            <tbody>
              {filteredRisks.length === 0 ? (
                <tr>
                  <td colSpan="8" className="px-4 py-8 text-center text-slate-500">
                    <div className="flex flex-col items-center gap-2">
                      <Search className="h-8 w-8 text-slate-300" />
                      <p>{t('riskRegister.noRisksFound')}</p>
                      <button
                        onClick={clearFilters}
                        className="text-sm text-blue-500 hover:text-blue-600 transition-colors"
                      >
                        {t('riskRegister.clearFilters')}
                      </button>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredRisks.map((risk) => (
                  <tr
                    key={risk.id}
                    className="border-b border-slate-100 text-sm text-slate-700 transition-colors hover:bg-slate-50"
                  >
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs font-semibold text-blue-600">
                        {risk.id}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="max-w-xs">
                        <p className="font-medium text-slate-900 truncate">{risk.title}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {risk.category}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge value={risk.inherentRisk} />
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge value={risk.residualRisk} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        {STATUS_ICONS[risk.status]}
                        <span className="text-xs font-medium">{risk.status}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-600">{risk.owner}</span>
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs text-slate-500">{risk.lastUpdated}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Results Summary */}
        {filteredRisks.length > 0 && (
          <div className="border-t border-slate-200 px-4 py-3 mt-4">
            <p className="text-xs text-slate-500">
              {t('riskRegister.showingCount')
                .replace('{count}', filteredRisks.length)
                .replace('{total}', risksData.length)}
            </p>
          </div>
        )}
      </PageCard>
    </div>
  );
}
