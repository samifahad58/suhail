import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  Shield,
  Activity,
  Users,
  Target,
  BarChart3,
  PieChart,
} from 'lucide-react';
import { useApp } from '../context/useApp';
import { useUI } from '../context/useUI';
import { bandForScore, getRiskBadgeClass, RISK_LEVELS } from '../utils/riskConstants';
import SmartAlertsWidget from '../components/dashboard/SmartAlertsWidget';

export default function ExecutiveRiskDashboard() {
  const { isRtl } = useUI();
  const { risks, assets, loading, error } = useApp();
  const [timeRange, setTimeRange] = useState('30d');
  const [selectedDepartment, setSelectedDepartment] = useState('all');

  // Calculate KPIs
  const kpis = useMemo(() => {
    if (!Array.isArray(risks))
      return {
        totalRisks: 0,
        highRisks: 0,
        criticalRisks: 0,
        overdueRisks: 0,
        riskTrend: 0,
        treatmentEffectiveness: 0,
        assetCoverage: 0,
      };

    const totalRisks = risks.length;
    const highRisks = risks.filter((r) => {
      const score = r.residualScore || r.inherentScore || 0;
      return score >= 15;
    }).length;

    const criticalRisks = risks.filter((r) => {
      const score = r.residualScore || r.inherentScore || 0;
      return score >= 20;
    }).length;

    const overdueRisks = risks.filter((r) => {
      if (!r.dueDate) return false;
      return new Date(r.dueDate) < new Date();
    }).length;

    // Risk trend (mock calculation)
    const riskTrend = Math.floor(Math.random() * 20) - 10; // -10 to +10

    // Treatment effectiveness
    const treatedRisks = risks.filter((r) => r.status === 'Completed').length;
    const treatmentEffectiveness =
      totalRisks > 0 ? Math.round((treatedRisks / totalRisks) * 100) : 0;

    // Asset coverage
    const assetsWithRisks = new Set(risks.map((r) => r.assetId).filter(Boolean));
    const assetCoverage =
      assets.length > 0 ? Math.round((assetsWithRisks.size / assets.length) * 100) : 0;

    return {
      totalRisks,
      highRisks,
      criticalRisks,
      overdueRisks,
      riskTrend,
      treatmentEffectiveness,
      assetCoverage,
    };
  }, [risks, assets]);

  // Risk by level distribution
  const riskByLevel = useMemo(() => {
    const distribution = {
      'Not Assessed': 0,
      'Very Low': 0,
      Low: 0,
      Medium: 0,
      High: 0,
      'Very High': 0,
      Critical: 0,
    };

    risks.forEach((risk) => {
      const score = risk.residualScore || risk.inherentScore || 0;
      const band = bandForScore(score);
      const level = band.level;
      distribution[level] = (distribution[level] || 0) + 1;
    });

    return distribution;
  }, [risks]);

  // Risk by department
  const riskByDepartment = useMemo(() => {
    const deptRisks = {};
    risks.forEach((risk) => {
      const dept = risk.assetDepartment || 'Unknown';
      deptRisks[dept] = (deptRisks[dept] || 0) + 1;
    });
    return deptRisks;
  }, [risks]);

  // Recent risks
  const recentRisks = useMemo(() => {
    return risks
      .filter((r) => r.createdAt)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 10);
  }, [risks]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-slate-600 dark:text-slate-400">Loading Executive Dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <p className="text-red-600 dark:text-red-400">Error loading dashboard data</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen bg-slate-50 dark:bg-slate-900 ${isRtl ? 'rtl' : 'ltr'}`}>
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Executive Risk Dashboard
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                Real-time risk overview and insights
              </p>
            </div>
            <div className="flex items-center gap-4">
              <select
                value={timeRange}
                onChange={(e) => setTimeRange(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last year</option>
              </select>
              <select
                value={selectedDepartment}
                onChange={(e) => setSelectedDepartment(e.target.value)}
                className="px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-700 dark:text-white"
              >
                <option value="all">All Departments</option>
                <option value="IT">IT</option>
                <option value="Finance">Finance</option>
                <option value="Operations">Operations</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Total Risks
                </p>
                {kpis.totalRisks === 0 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <svg
                      className="h-6 w-6 flex-shrink-0 text-green-500 dark:text-green-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      Clean slate — no risks!
                    </span>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-slate-900 dark:text-white">
                    {kpis.totalRisks}
                  </p>
                )}
              </div>
              <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex-shrink-0">
                <Shield className="h-6 w-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  High/Critical Risks
                </p>
                {kpis.highRisks + kpis.criticalRisks === 0 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <svg
                      className="h-6 w-6 flex-shrink-0 text-green-500 dark:text-green-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      Your environment is secure!
                    </span>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-red-600 dark:text-red-400">
                    {kpis.highRisks + kpis.criticalRisks}
                  </p>
                )}
              </div>
              <div className="p-3 bg-red-100 dark:bg-red-900/20 rounded-lg flex-shrink-0">
                <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Overdue Tasks
                </p>
                {kpis.overdueRisks === 0 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <svg
                      className="h-6 w-6 flex-shrink-0 text-green-500 dark:text-green-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <polyline points="9 12 11 14 15 10" />
                    </svg>
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      All tasks on track!
                    </span>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {kpis.overdueRisks}
                  </p>
                )}
              </div>
              <div className="p-3 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex-shrink-0">
                <Activity className="h-6 w-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <div className="flex items-center justify-between">
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  Treatment Effectiveness
                </p>
                {kpis.totalRisks === 0 ? (
                  <div className="mt-2 flex items-center gap-2">
                    <svg
                      className="h-6 w-6 flex-shrink-0 text-green-500 dark:text-green-400"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                    </svg>
                    <span className="text-sm font-semibold text-green-600 dark:text-green-400">
                      Nothing to treat yet!
                    </span>
                  </div>
                ) : (
                  <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                    {kpis.treatmentEffectiveness}%
                  </p>
                )}
              </div>
              <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg flex-shrink-0">
                <Target className="h-6 w-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>
        </div>

        {/* Smart Alerts Widget */}
        <div className="mb-8">
          <SmartAlertsWidget />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Risk Level Distribution */}
          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Risk Level Distribution
            </h3>
            <div className="space-y-3">
              {Object.entries(riskByLevel).map(([level, count]) => {
                const percentage =
                  kpis.totalRisks > 0 ? Math.round((count / kpis.totalRisks) * 100) : 0;
                const badgeClass = getRiskBadgeClass(level);
                return (
                  <div key={level} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-semibold ${badgeClass}`}>
                        {level}
                      </span>
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {count} risks
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className={`h-2 rounded-full ${
                            level === 'Critical'
                              ? 'bg-red-500'
                              : level === 'Very High'
                                ? 'bg-orange-500'
                                : level === 'High'
                                  ? 'bg-yellow-500'
                                  : level === 'Medium'
                                    ? 'bg-blue-500'
                                    : 'bg-green-500'
                          }`}
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {percentage}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Department Risk Distribution */}
          <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-4">
              Risks by Department
            </h3>
            <div className="space-y-3">
              {Object.entries(riskByDepartment).map(([dept, count]) => {
                const percentage =
                  kpis.totalRisks > 0 ? Math.round((count / kpis.totalRisks) * 100) : 0;
                return (
                  <div key={dept} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-slate-600 dark:text-slate-400" />
                      <span className="text-sm text-slate-600 dark:text-slate-400">{dept}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-24 bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                        <div
                          className="h-2 rounded-full bg-blue-500"
                          style={{ width: `${percentage}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-slate-600 dark:text-slate-400">
                        {count} ({percentage}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Risks Table */}
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              Recent Risk Activities
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 dark:bg-slate-900">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    Risk ID
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    Title
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    Level
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-slate-500 dark:text-slate-400 uppercase">
                    Created
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700">
                {recentRisks.map((risk) => (
                  <tr key={risk.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                    <td className="px-4 py-3 text-sm font-mono text-slate-900 dark:text-white">
                      {risk.riskId || '-'}
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-900 dark:text-white">
                      <div className="max-w-xs">
                        <div className="font-medium">{risk.title}</div>
                        <div className="text-xs text-slate-600 dark:text-slate-400 truncate">
                          {risk.asset}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${getRiskBadgeClass(risk.inherentLevel || RISK_LEVELS.NOT_ASSESSED)}`}
                      >
                        {risk.inherentLevel || RISK_LEVELS.NOT_ASSESSED}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-semibold ${
                          risk.status === 'Completed'
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-300'
                            : risk.status === 'In Progress'
                              ? 'bg-blue-100 text-blue-800 dark:bg-blue-900/20 dark:text-blue-300'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/20 dark:text-gray-300'
                        }`}
                      >
                        {risk.status || 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-slate-600 dark:text-slate-400">
                      {risk.createdAt ? new Date(risk.createdAt).toLocaleDateString() : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
