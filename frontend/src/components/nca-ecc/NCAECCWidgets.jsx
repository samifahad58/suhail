/* Progress widgets — light/dark aware. */

export function ProgressRing({ pct, size = 36, stroke = 3 }) {
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, pct)) / 100) * circ;
  // Stroke colour by performance band — same semantic palette as elsewhere.
  const color = pct >= 70 ? '#10b981' : pct >= 40 ? '#f59e0b' : '#ef4444';
  return (
    <svg width={size} height={size} className="shrink-0 -rotate-90">
      {/* Track — neutral, theme-agnostic via currentColor on a sized wrapper.
          We use a Tailwind class on a <g> wrapper to switch shades. */}
      <g className="text-slate-200 dark:text-white/10">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
        />
      </g>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={stroke}
        strokeDasharray={circ}
        strokeDashoffset={offset}
        strokeLinecap="round"
        className="transition-all duration-700 ease-out"
      />
      <text
        x={size / 2}
        y={size / 2}
        textAnchor="middle"
        dominantBaseline="central"
        className="rotate-90 fill-slate-800 font-semibold dark:fill-white"
        style={{
          fontSize: size < 40 ? '9px' : '11px',
          transformOrigin: `${size / 2}px ${size / 2}px`,
        }}
      >
        {Math.round(pct)}%
      </text>
    </svg>
  );
}

export function MiniProgressBar({ value }) {
  const col = value >= 70 ? 'bg-emerald-500' : value >= 40 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-200 dark:bg-white/10">
      <div
        className={`h-full rounded-full transition-all duration-500 ${col}`}
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
