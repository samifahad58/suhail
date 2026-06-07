import React from 'react';

const COLORS = [
  ['#22C55E', '#4ADE80', '#86EFAC', '#FDE047', '#FBBF24'],
  ['#4ADE80', '#86EFAC', '#FDE047', '#FBBF24', '#FB923C'],
  ['#86EFAC', '#FDE047', '#FBBF24', '#FB923C', '#F87171'],
  ['#FDE047', '#FBBF24', '#FB923C', '#F87171', '#EF4444'],
  ['#FBBF24', '#FB923C', '#F87171', '#EF4444', '#DC2626'],
];

// Risk dots at specific cells
const DOTS = [
  [0, 4],
  [1, 3],
  [2, 2],
  [3, 1],
  [4, 0],
  [3, 3],
  [2, 4],
];

export default function RiskIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full max-w-[180px] mx-auto ${className}`}
    >
      {/* Background */}
      <rect width="180" height="180" rx="12" fill="#f8fafc" className="dark:hidden" />
      <rect width="180" height="180" rx="12" fill="#0f172a" className="hidden dark:block" />

      {/* Y-axis label line */}
      <line x1="28" y1="20" x2="28" y2="148" stroke="#94a3b8" strokeWidth="1" opacity="0.5" />
      {/* X-axis label line */}
      <line x1="28" y1="148" x2="168" y2="148" stroke="#94a3b8" strokeWidth="1" opacity="0.5" />

      {/* Grid cells */}
      {COLORS.map((row, r) =>
        row.map((color, c) => (
          <rect
            key={`${r}-${c}`}
            x={32 + c * 27}
            y={20 + r * 25}
            width="23"
            height="21"
            rx="4"
            fill={color}
            opacity="0.55"
          />
        ))
      )}

      {/* Risk dots */}
      {DOTS.map(([r, c], i) => (
        <circle
          key={i}
          cx={32 + c * 27 + 11.5}
          cy={20 + r * 25 + 10.5}
          r="4"
          fill="#0F2440"
          opacity="0.8"
        />
      ))}

      {/* Axis text placeholders */}
      <rect x="4" y="70" width="18" height="5" rx="2.5" fill="#94a3b8" opacity="0.4" />
      <rect x="55" y="156" width="18" height="5" rx="2.5" fill="#94a3b8" opacity="0.4" />
      <rect x="100" y="156" width="18" height="5" rx="2.5" fill="#94a3b8" opacity="0.4" />
      <rect x="145" y="156" width="18" height="5" rx="2.5" fill="#94a3b8" opacity="0.4" />

      {/* Legend: Low → High */}
      <rect x="32" y="168" width="12" height="6" rx="2" fill="#22C55E" opacity="0.7" />
      <rect x="50" y="168" width="12" height="6" rx="2" fill="#FBBF24" opacity="0.7" />
      <rect x="68" y="168" width="12" height="6" rx="2" fill="#EF4444" opacity="0.7" />
      <rect x="86" y="168" width="30" height="6" rx="3" fill="#94a3b8" opacity="0.3" />
    </svg>
  );
}
