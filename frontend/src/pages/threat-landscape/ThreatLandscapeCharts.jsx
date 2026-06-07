// Pie + Radar chart panels for ThreatLandscapeVisualization
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  RadarChart,
  Radar,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Legend,
} from 'recharts';
import { Minus } from 'lucide-react';
import { PageCard } from '../../components/ui/PageCard';
import { PieTooltip, RadarTooltip } from './ThreatLandscapeWidgets';

// ── Pie Chart Panel ───────────────────────────────────────────────────────────
export function ThreatPieChart({ pieData, activePieIndex, onPieClick, t }) {
  return (
    <PageCard
      title={t('threatLandscape.chart.pieTitle')}
      subtitle={t('threatLandscape.chart.pieSubtitle')}
    >
      {pieData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
          <Minus className="h-8 w-8 opacity-30 mb-2" />
          <p className="text-sm">{t('threatLandscape.chart.noData')}</p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                innerRadius={62}
                outerRadius={105}
                paddingAngle={3}
                dataKey="value"
                onClick={onPieClick}
                cursor="pointer"
              >
                {pieData.map((entry, idx) => (
                  <Cell
                    key={`cell-${idx}`}
                    fill={entry.color}
                    opacity={activePieIndex === null || activePieIndex === idx ? 1 : 0.35}
                    stroke={activePieIndex === idx ? '#1e293b' : 'none'}
                    strokeWidth={activePieIndex === idx ? 2.5 : 0}
                  />
                ))}
              </Pie>
              <Tooltip content={<PieTooltip t={t} />} />
            </PieChart>
          </ResponsiveContainer>

          {/* Clickable legend pills */}
          <div className="flex flex-wrap justify-center gap-2">
            {pieData.map((item, idx) => (
              <button
                key={item.name}
                onClick={() => onPieClick(item, idx)}
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium border transition-all ${
                  activePieIndex === idx
                    ? 'text-white border-transparent shadow-md'
                    : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-slate-400'
                }`}
                style={
                  activePieIndex === idx
                    ? { backgroundColor: item.color, borderColor: item.color }
                    : {}
                }
              >
                <span
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />
                {item.name}
                <span className="font-bold ms-0.5">({item.value})</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </PageCard>
  );
}

// ── Radar Chart Panel ─────────────────────────────────────────────────────────
export function ThreatRadarChart({ radarData, t }) {
  return (
    <PageCard
      title={t('threatLandscape.chart.radarTitle')}
      subtitle={t('threatLandscape.chart.radarSubtitle')}
    >
      {radarData.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-slate-400 dark:text-slate-500">
          <Minus className="h-8 w-8 opacity-30 mb-2" />
          <p className="text-sm">{t('threatLandscape.chart.noData')}</p>
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={300}>
          <RadarChart data={radarData} cx="50%" cy="48%" outerRadius="65%">
            <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="subject"
              tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fill: '#94a3b8', fontSize: 9 }}
              tickCount={4}
              tickFormatter={(v) => `${v}%`}
            />
            <Radar
              name={t('threatLandscape.radar.inherent')}
              dataKey="inherent"
              stroke="#ef4444"
              fill="#ef4444"
              fillOpacity={0.12}
              strokeWidth={2}
            />
            <Radar
              name={t('threatLandscape.radar.residual')}
              dataKey="residual"
              stroke="#3b82f6"
              fill="#3b82f6"
              fillOpacity={0.18}
              strokeWidth={2}
            />
            <Tooltip content={<RadarTooltip />} />
            <Legend
              iconType="circle"
              iconSize={8}
              formatter={(v) => (
                <span className="text-xs text-slate-600 dark:text-slate-300">{v}</span>
              )}
            />
          </RadarChart>
        </ResponsiveContainer>
      )}
    </PageCard>
  );
}
