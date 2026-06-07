import React from 'react';
import Heatmap from '../dashboard/Heatmap';
import { RISK_LEVELS, bandForScore } from '../../utils/riskConstants';

/**
 * Reports – CRMS Reports view (NFCRM)
 * Heatmap summary and high-level risk distribution.
 */

// Single source of truth for level order; mirrors HeatmapPage. Inline
// thresholds previously referenced RISK_LEVELS.SEVERE / .MEDIUM — keys that
// don't exist — producing an "undefined: NaN" row in the distribution card.
const LEVEL_ORDER = [
  RISK_LEVELS.VERY_LOW,
  RISK_LEVELS.LOW,
  RISK_LEVELS.MODERATE,
  RISK_LEVELS.HIGH,
  RISK_LEVELS.CATASTROPHIC,
  RISK_LEVELS.NOT_ASSESSED,
];

function Reports({ risks = [] }) {
  const byLevel = React.useMemo(() => {
    const counts = Object.fromEntries(LEVEL_ORDER.map((l) => [l, 0]));
    risks.forEach((r) => {
      const level = bandForScore(r?.score).level;
      const bucket = level in counts ? level : RISK_LEVELS.NOT_ASSESSED;
      counts[bucket] += 1;
    });
    return counts;
  }, [risks]);

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-lg font-semibold text-slate-100">التقارير – مصفوفة المخاطر والملخص</h2>
      <Heatmap risks={risks} />
      <div className="rounded-xl border border-slate-700/50 bg-slate-900/50 p-5">
        <h4 className="mb-3 text-sm font-semibold text-slate-200">توزيع المستويات (NFCRM)</h4>
        <div className="flex flex-wrap gap-4">
          {Object.entries(byLevel).map(([level, count]) => {
            if (!level || level === 'undefined') return null;
            const safeCount = Number.isFinite(count) ? count : 0;
            return (
              <div key={level} className="rounded-lg bg-slate-800/50 px-4 py-2">
                <span className="text-slate-400">{level}: </span>
                <span className="font-semibold text-slate-100">{safeCount}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default Reports;
