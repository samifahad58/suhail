import React from 'react';

const FRAMEWORKS = [
  { label: 'NCA', pct: 82, color: '#2E75B6' },
  { label: 'SAMA', pct: 67, color: '#22C55E' },
  { label: 'ISO', pct: 74, color: '#8B5CF6' },
  { label: 'NIST', pct: 59, color: '#D4A843' },
];

export default function ComplianceIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 180 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full max-w-[180px] mx-auto ${className}`}
    >
      {/* Card bg */}
      <rect width="180" height="160" rx="12" fill="#f8fafc" className="dark:hidden" />
      <rect width="180" height="160" rx="12" fill="#0f172a" className="hidden dark:block" />

      {/* Donut chart */}
      <circle cx="90" cy="60" r="38" stroke="#e2e8f0" strokeWidth="10" fill="none" />
      {/* 78% arc — circumference = 2π×38 ≈ 238.76 */}
      <circle
        cx="90"
        cy="60"
        r="38"
        stroke="#2E75B6"
        strokeWidth="10"
        fill="none"
        strokeDasharray="186.2 238.76"
        strokeLinecap="round"
        transform="rotate(-90 90 60)"
      />
      {/* Center label placeholder */}
      <rect x="72" y="53" width="36" height="10" rx="4" fill="#2E75B6" opacity="0.15" />
      <rect x="76" y="55" width="28" height="6" rx="3" fill="#2E75B6" opacity="0.6" />

      {/* Framework dots */}
      {FRAMEWORKS.map(({ color }, i) => {
        const angle = (i / FRAMEWORKS.length) * 2 * Math.PI - Math.PI / 2;
        const cx = 90 + Math.cos(angle) * 52;
        const cy = 60 + Math.sin(angle) * 52;
        return <circle key={i} cx={cx} cy={cy} r="5" fill={color} opacity="0.85" />;
      })}

      {/* Bars section */}
      {FRAMEWORKS.map(({ pct, color }, i) => (
        <g key={i}>
          {/* Label placeholder */}
          <rect x="12" y={108 + i * 14} width="22" height="6" rx="3" fill="#94a3b8" opacity="0.5" />
          {/* Track */}
          <rect
            x="40"
            y={108 + i * 14}
            width="118"
            height="6"
            rx="3"
            fill="#e2e8f0"
            opacity="0.5"
            className="dark:opacity-20"
          />
          {/* Fill */}
          <rect
            x="40"
            y={108 + i * 14}
            width={Math.round((118 * pct) / 100)}
            height="6"
            rx="3"
            fill={color}
            opacity="0.75"
          />
        </g>
      ))}
    </svg>
  );
}
