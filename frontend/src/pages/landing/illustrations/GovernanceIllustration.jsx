import React from 'react';

const STAGES = [
  { color: '#94a3b8', label: 'مسودة' },
  { color: '#D4A843', label: 'مراجعة' },
  { color: '#22C55E', label: 'معتمد' },
  { color: '#2E75B6', label: 'منشور' },
];

export default function GovernanceIllustration({ className = '' }) {
  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full max-w-[180px] mx-auto ${className}`}
    >
      {/* Card bg */}
      <rect width="180" height="150" rx="12" fill="#f8fafc" className="dark:hidden" />
      <rect width="180" height="150" rx="12" fill="#0f172a" className="hidden dark:block" />

      {/* Main document */}
      <rect
        x="55"
        y="16"
        width="70"
        height="88"
        rx="8"
        fill="#e2e8f0"
        opacity="0.6"
        className="dark:opacity-20"
      />
      <rect
        x="55"
        y="16"
        width="70"
        height="88"
        rx="8"
        stroke="#2E75B6"
        strokeWidth="1.5"
        opacity="0.5"
      />
      {/* Dog-ear fold */}
      <path d="M108 16 L125 33 L108 33 Z" fill="#2E75B6" opacity="0.2" />
      <path d="M108 16 L125 33" stroke="#2E75B6" strokeWidth="1" opacity="0.4" />

      {/* Text line placeholders */}
      <rect x="63" y="42" width="54" height="5" rx="2.5" fill="#94a3b8" opacity="0.5" />
      <rect x="63" y="52" width="44" height="5" rx="2.5" fill="#94a3b8" opacity="0.35" />
      <rect x="63" y="62" width="50" height="5" rx="2.5" fill="#94a3b8" opacity="0.35" />
      <rect x="63" y="72" width="38" height="5" rx="2.5" fill="#94a3b8" opacity="0.25" />
      <rect x="63" y="82" width="46" height="5" rx="2.5" fill="#94a3b8" opacity="0.25" />

      {/* Version badge */}
      <rect x="64" y="91" width="28" height="10" rx="5" fill="#2E75B6" opacity="0.85" />
      <rect x="68" y="94" width="20" height="4" rx="2" fill="white" opacity="0.7" />

      {/* Stage badges below document */}
      {STAGES.map(({ color }, i) => {
        const x = 10 + i * 40;
        const isActive = i === 2;
        return (
          <g key={i}>
            {/* Arrow connector */}
            {i < STAGES.length - 1 && (
              <path
                d={`M${x + 32} 128 L${x + 38} 128`}
                stroke="#cbd5e1"
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0.6"
              />
            )}
            <rect
              x={x + 2}
              y="120"
              width="30"
              height="16"
              rx="8"
              fill={color}
              opacity={isActive ? 0.9 : 0.35}
            />
            {isActive && (
              <rect
                x={x + 2}
                y="120"
                width="30"
                height="16"
                rx="8"
                stroke={color}
                strokeWidth="1.5"
                fill="none"
                opacity="0.6"
              />
            )}
            <rect
              x={x + 8}
              y="126"
              width="18"
              height="4"
              rx="2"
              fill={isActive ? 'white' : color}
              opacity={isActive ? 0.85 : 0.6}
            />
          </g>
        );
      })}

      {/* Small secondary docs */}
      <rect
        x="14"
        y="30"
        width="36"
        height="48"
        rx="6"
        fill="#e2e8f0"
        opacity="0.35"
        className="dark:opacity-10"
      />
      <rect
        x="14"
        y="30"
        width="36"
        height="48"
        rx="6"
        stroke="#94a3b8"
        strokeWidth="1"
        opacity="0.3"
      />
      <rect x="20" y="42" width="24" height="4" rx="2" fill="#94a3b8" opacity="0.3" />
      <rect x="20" y="50" width="18" height="4" rx="2" fill="#94a3b8" opacity="0.2" />

      <rect
        x="130"
        y="30"
        width="36"
        height="48"
        rx="6"
        fill="#e2e8f0"
        opacity="0.35"
        className="dark:opacity-10"
      />
      <rect
        x="130"
        y="30"
        width="36"
        height="48"
        rx="6"
        stroke="#94a3b8"
        strokeWidth="1"
        opacity="0.3"
      />
      <rect x="136" y="42" width="24" height="4" rx="2" fill="#94a3b8" opacity="0.3" />
      <rect x="136" y="50" width="18" height="4" rx="2" fill="#94a3b8" opacity="0.2" />
    </svg>
  );
}
