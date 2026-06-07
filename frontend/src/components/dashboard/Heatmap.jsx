import { useMemo } from 'react';
import { bandForScore, RISK_LEVELS } from '../../utils/riskConstants';
import { useUI } from '../../context/useUI';
import { CheckCircle, TrendingDown, AlertCircle, AlertTriangle, XCircle } from 'lucide-react';

/**
 * Heatmap.jsx — Cybersecurity Risk Assessment Matrix
 * NCA NFCRM-1:2025 · Clean Professional Design
 */

// ── Zone palette (static properties only — labels added inside component) ────
const ZONE_STYLES = {
  [RISK_LEVELS.VERY_LOW]: {
    bg: '#22c55e',
    text: '#14532d',
    isLight: true,
    Icon: CheckCircle,
    range: '1–3',
    legendBg: '#dcfce7',
    legendBorder: '#22c55e',
    legendNum: '#15803d',
  },
  [RISK_LEVELS.LOW]: {
    bg: '#84cc16',
    text: '#365314',
    isLight: true,
    Icon: TrendingDown,
    range: '4–9',
    legendBg: '#ecfccb',
    legendBorder: '#84cc16',
    legendNum: '#4d7c0f',
  },
  [RISK_LEVELS.MODERATE]: {
    bg: '#eab308',
    text: '#713f12',
    isLight: true,
    Icon: AlertCircle,
    range: '10–15',
    legendBg: '#fef9c3',
    legendBorder: '#eab308',
    legendNum: '#a16207',
  },
  [RISK_LEVELS.HIGH]: {
    bg: '#f97316',
    text: '#ffffff',
    isLight: false,
    Icon: AlertTriangle,
    range: '16–20',
    legendBg: '#ffedd5',
    legendBorder: '#f97316',
    legendNum: '#c2410c',
  },
  [RISK_LEVELS.CATASTROPHIC]: {
    bg: '#ef4444',
    text: '#ffffff',
    isLight: false,
    Icon: XCircle,
    range: '21–25',
    legendBg: '#fee2e2',
    legendBorder: '#ef4444',
    legendNum: '#991b1b',
  },
};

// ── Component ─────────────────────────────────────────────────────────────────
export default function Heatmap({ risks = [], className = '', onCellSelect, selectedCell }) {
  const { theme, t } = useUI();
  const isDark = theme === 'dark';

  // ── Translated zone labels (merged with static styles) ──────────────────
  const ZONES = useMemo(
    () => ({
      [RISK_LEVELS.VERY_LOW]: {
        ...ZONE_STYLES[RISK_LEVELS.VERY_LOW],
        label: t('heatmap.zones.veryLow'),
      },
      [RISK_LEVELS.LOW]: { ...ZONE_STYLES[RISK_LEVELS.LOW], label: t('heatmap.zones.low') },
      [RISK_LEVELS.MODERATE]: {
        ...ZONE_STYLES[RISK_LEVELS.MODERATE],
        label: t('heatmap.zones.moderate'),
      },
      [RISK_LEVELS.HIGH]: { ...ZONE_STYLES[RISK_LEVELS.HIGH], label: t('heatmap.zones.high') },
      [RISK_LEVELS.CATASTROPHIC]: {
        ...ZONE_STYLES[RISK_LEVELS.CATASTROPHIC],
        label: t('heatmap.zones.catastrophic'),
      },
    }),
    [t]
  );

  // ── Translated axis labels ──────────────────────────────────────────────
  const IMPACT_LABELS = useMemo(
    () => [
      { ar: t('heatmap.impact.negligible'), n: 1 },
      { ar: t('heatmap.impact.low'), n: 2 },
      { ar: t('heatmap.impact.moderate'), n: 3 },
      { ar: t('heatmap.impact.high'), n: 4 },
      { ar: t('heatmap.impact.catastrophic'), n: 5 },
    ],
    [t]
  );

  // Index 0 = L=1 (bottom), Index 4 = L=5 (top)
  const LIKELIHOOD_LABELS = useMemo(
    () => [
      { ar: t('heatmap.likelihood.veryRare'), n: 1 },
      { ar: t('heatmap.likelihood.rare'), n: 2 },
      { ar: t('heatmap.likelihood.unlikely'), n: 3 },
      { ar: t('heatmap.likelihood.likely'), n: 4 },
      { ar: t('heatmap.likelihood.almostCertain'), n: 5 },
    ],
    [t]
  );

  // Build 5x5 grid — row 0 = L=5 (top), row 4 = L=1 (bottom)
  const grid = useMemo(() => {
    const g = Array.from({ length: 5 }, (_, ri) =>
      Array.from({ length: 5 }, (_, ci) => {
        const L = 5 - ri,
          I = ci + 1;
        const score = L * I;
        const level = bandForScore(score).level;
        return { L, I, score, level, count: 0 };
      })
    );
    risks.forEach((r) => {
      const L = Math.max(1, Math.min(5, Number(r.likelihood) || 1));
      const I = Math.max(1, Math.min(5, Number(r.impact) || 1));
      g[5 - L][I - 1].count++;
    });
    return g;
  }, [risks]);

  const levelCounts = useMemo(
    () =>
      Object.values(RISK_LEVELS).reduce((acc, lv) => {
        acc[lv] = grid
          .flat()
          .filter((c) => c.level === lv)
          .reduce((s, c) => s + c.count, 0);
        return acc;
      }, {}),
    [grid]
  );

  const totalRisks = Object.values(levelCounts).reduce((a, b) => a + b, 0);

  // Theme tokens
  const surface = isDark ? '#0f172a' : '#ffffff';
  const surfaceHd = isDark ? '#1e293b' : '#f8fafc';
  const borderC = isDark ? '#1e293b' : '#e8edf2';
  const axisC = isDark ? '#64748b' : '#9ca3af';
  const labelC = isDark ? '#94a3b8' : '#4b5563';
  const headC = isDark ? '#f8fafc' : '#111827';
  const subC = isDark ? '#64748b' : '#6b7280';
  const divider = isDark ? '#1e293b' : '#f3f4f6';

  return (
    <div className={className} dir="ltr">
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background: surface,
          border: `1px solid ${borderC}`,
          boxShadow: isDark
            ? 'none'
            : '0 1px 2px rgba(0,0,0,.03), 0 4px 8px rgba(0,0,0,.04), 0 12px 32px rgba(0,0,0,.06)',
        }}
      >
        {/* ══ HEADER ═══════════════════════════════════════════════════════ */}
        <div
          className="px-6 py-5 flex items-start justify-between gap-4 flex-wrap"
          style={{ borderBottom: `1px solid ${borderC}`, background: surfaceHd }}
        >
          <div>
            <h3
              className="text-[15px] font-extrabold leading-snug"
              style={{ color: headC, letterSpacing: '-0.01em' }}
            >
              {t('heatmap.title')}
            </h3>
            <p className="text-[11px] mt-1" style={{ color: subC }}>
              {t('heatmap.subtitle')}
            </p>
          </div>

          {/* Formula chip */}
          <div
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold shrink-0"
            style={{
              background: isDark ? '#1e293b' : '#f1f5f9',
              border: `1.5px solid ${borderC}`,
              color: labelC,
            }}
          >
            <span style={{ color: headC }}>{t('heatmap.riskLevel')}</span>
            <span style={{ color: axisC, fontWeight: 400 }}>=</span>
            <span style={{ color: headC }}>{t('heatmap.formula')}</span>
          </div>
        </div>

        {/* ══ MATRIX ═══════════════════════════════════════════════════════ */}
        <div className="px-6 pt-6 pb-5">
          <div className="max-w-[88%] mx-auto">
            {/* Impact axis label */}
            <div className="mb-3 text-center" style={{ paddingLeft: '88px' }}>
              <span
                className="text-[10px] font-black tracking-[0.3em] uppercase"
                style={{ color: axisC }}
              >
                {t('heatmap.impactAxis')}
              </span>
            </div>

            <div className="flex gap-3">
              {/* Likelihood axis label — rotated */}
              <div className="flex items-center justify-center w-4 shrink-0">
                <span
                  className="text-[10px] font-black tracking-[0.2em] uppercase whitespace-nowrap"
                  style={{
                    color: axisC,
                    writingMode: 'vertical-rl',
                    transform: 'rotate(180deg)',
                  }}
                >
                  {t('heatmap.likelihoodAxis')}
                </span>
              </div>

              {/* Grid area */}
              <div className="flex-1 min-w-0">
                {/* Column headers */}
                <div className="grid grid-cols-5 gap-1.5 mb-2" style={{ paddingLeft: '84px' }}>
                  {IMPACT_LABELS.map((lbl) => (
                    <div key={lbl.n} className="text-center">
                      <div className="text-xs font-extrabold" style={{ color: headC }}>
                        {lbl.n}
                      </div>
                      <div className="text-[9px] mt-0.5 leading-tight" style={{ color: axisC }}>
                        {lbl.ar}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Matrix rows */}
                <div className="space-y-1.5">
                  {grid.map((row, ri) => {
                    const L = 5 - ri;
                    const lbl = LIKELIHOOD_LABELS[L - 1];

                    return (
                      <div key={ri} className="flex items-center gap-1.5">
                        {/* Row label */}
                        <div className="w-[80px] shrink-0 text-right pr-2.5">
                          <div className="text-xs font-extrabold" style={{ color: headC }}>
                            {lbl.n}
                          </div>
                          <div className="text-[9px] leading-tight" style={{ color: axisC }}>
                            {lbl.ar}
                          </div>
                        </div>

                        {/* Cells */}
                        <div className="grid grid-cols-5 gap-1.5 flex-1">
                          {row.map((cell) => {
                            const z = ZONES[cell.level];
                            const has = cell.count > 0;
                            const sel =
                              selectedCell?.likelihood === cell.L &&
                              selectedCell?.impact === cell.I;

                            return (
                              <button
                                key={`${cell.L}-${cell.I}`}
                                onClick={() => onCellSelect?.(cell)}
                                title={`${z.label} (${z.range}) — ${t('heatmap.score')} ${cell.score}${has ? ` · ${cell.count} ${t('heatmap.risks')}` : ''}`}
                                className={`
                                aspect-square rounded-xl flex flex-col items-center
                                justify-center relative cursor-pointer select-none
                                transition-all duration-150 ease-out
                                hover:scale-[1.08] hover:brightness-105 hover:z-10
                                focus:outline-none
                                ${sel ? 'scale-[1.1] z-10' : ''}
                              `}
                                style={{
                                  background: z.bg,
                                  boxShadow: sel
                                    ? `0 0 0 2.5px #3b82f6, 0 4px 16px ${z.bg}66`
                                    : has
                                      ? `0 3px 10px ${z.bg}66`
                                      : `0 1px 3px rgba(0,0,0,.08)`,
                                  minHeight: '46px',
                                }}
                              >
                                {has ? (
                                  /* Cell WITH risks */
                                  <>
                                    <span
                                      className="text-base font-extrabold leading-none"
                                      style={{
                                        color: z.text,
                                        textShadow: z.isLight
                                          ? 'none'
                                          : '0 1px 3px rgba(0,0,0,.25)',
                                      }}
                                    >
                                      {cell.count}
                                    </span>
                                    <span
                                      className="text-[9px] font-semibold mt-0.5"
                                      style={{ color: z.text, opacity: 0.55 }}
                                    >
                                      {cell.score}
                                    </span>
                                  </>
                                ) : (
                                  /* Empty cell — show score as reference */
                                  <span
                                    className="text-xs font-bold"
                                    style={{ color: z.text, opacity: 0.65 }}
                                  >
                                    {cell.score}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ══ STATS ROW (visible only when risks exist) ════════════════════ */}
        {totalRisks > 0 && (
          <div
            className="px-6 pb-4"
            style={{ borderTop: `1px solid ${divider}`, paddingTop: '16px' }}
          >
            <div className="grid grid-cols-5 gap-2">
              {Object.values(RISK_LEVELS)
                .filter((lv) => ZONES[lv])
                .map((lv) => {
                  const z = ZONES[lv];
                  const count = levelCounts[lv];
                  return (
                    <div
                      key={lv}
                      className="rounded-xl px-2 py-2.5 text-center"
                      style={{
                        background: isDark ? '#1e293b' : z.legendBg,
                        border: `1.5px solid ${isDark ? '#334155' : z.legendBorder + '66'}`,
                      }}
                    >
                      <div className="flex justify-center mb-1">
                        <z.Icon size={13} style={{ color: z.legendNum }} strokeWidth={2.5} />
                      </div>
                      <div
                        className="text-lg font-extrabold tabular-nums leading-none"
                        style={{ color: isDark ? z.bg : z.legendNum }}
                      >
                        {count}
                      </div>
                      <div
                        className="text-[9px] font-semibold mt-1 leading-tight"
                        style={{ color: labelC }}
                      >
                        {z.label}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ══ LEGEND BAR ════════════════════════════════════════════════════ */}
        <div className="px-6 pb-6" style={{ paddingTop: totalRisks > 0 ? '0' : '4px' }}>
          <div
            className="text-[10px] font-bold uppercase tracking-widest mb-2 text-center"
            style={{ color: axisC }}
          >
            {t('heatmap.levelsLabel')}
          </div>

          {/* Colored bar */}
          <div
            className="grid grid-cols-5 rounded-xl overflow-hidden"
            style={{ border: `1px solid ${borderC}` }}
          >
            {Object.values(RISK_LEVELS)
              .filter((lv) => ZONES[lv])
              .map((lv) => {
                const z = ZONES[lv];
                return (
                  <div
                    key={lv}
                    className="flex flex-col items-center justify-center py-3 px-1 text-center"
                    style={{ background: z.bg }}
                  >
                    <span
                      className="text-[11px] font-extrabold leading-tight"
                      style={{
                        color: z.text,
                        textShadow: z.isLight ? 'none' : '0 1px 2px rgba(0,0,0,.2)',
                      }}
                    >
                      {z.label}
                    </span>
                    <span
                      className="text-[9px] font-semibold mt-0.5"
                      style={{ color: z.text, opacity: 0.75 }}
                    >
                      {z.range}
                    </span>
                  </div>
                );
              })}
          </div>

          {/* Footer note */}
          <p className="text-center text-[10px] mt-3" style={{ color: axisC }}>
            {t('heatmap.footerNote')}
          </p>
        </div>
      </div>
    </div>
  );
}
