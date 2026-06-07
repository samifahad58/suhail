import React from 'react';

export default function HeroIllustration({ className = '' }) {
  return (
    <div
      className={`w-full max-w-3xl mx-auto ${className}`}
      style={{ animation: 'heroFloat 6s ease-in-out infinite' }}
    >
      <svg
        viewBox="0 0 480 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full drop-shadow-2xl"
      >
        {/* Browser / App frame */}
        <rect
          x="0"
          y="0"
          width="480"
          height="300"
          rx="16"
          fill="#0a1929"
          stroke="#1e3a5f"
          strokeWidth="1.5"
        />
        {/* Title bar */}
        <rect x="0" y="0" width="480" height="36" rx="16" fill="#0F2440" />
        <rect x="0" y="20" width="480" height="16" fill="#0F2440" />
        {/* Traffic lights */}
        <circle cx="20" cy="18" r="5" fill="#EF4444" opacity="0.7" />
        <circle cx="36" cy="18" r="5" fill="#F59E0B" opacity="0.7" />
        <circle cx="52" cy="18" r="5" fill="#22C55E" opacity="0.7" />
        {/* URL bar */}
        <rect x="80" y="10" width="220" height="16" rx="8" fill="#1e3a5f" />
        <rect x="92" y="15" width="80" height="6" rx="3" fill="#2E75B6" opacity="0.5" />

        {/* Sidebar */}
        <rect x="0" y="36" width="56" height="264" fill="#0c1f35" />
        {/* Sidebar icons */}
        {[60, 88, 116, 144, 172].map((y, i) => (
          <rect
            key={i}
            x="16"
            y={y}
            width="24"
            height="20"
            rx="5"
            fill={i === 0 ? '#2E75B6' : '#1e3a5f'}
            opacity={i === 0 ? 1 : 0.6}
          />
        ))}

        {/* Main content area */}
        {/* Header row */}
        <rect x="68" y="44" width="404" height="28" rx="6" fill="#0d2137" />
        <rect x="76" y="52" width="60" height="12" rx="4" fill="#2E75B6" opacity="0.4" />
        <rect x="144" y="55" width="40" height="6" rx="3" fill="#334155" opacity="0.5" />
        {/* Avatar placeholder */}
        <circle cx="456" cy="58" r="10" fill="#1e3a5f" />
        <rect x="448" y="55" width="8" height="6" rx="2" fill="#2E75B6" opacity="0.4" />

        {/* KPI Cards row */}
        {[
          { x: 68, color: '#2E75B6' },
          { x: 175, color: '#D4A843' },
          { x: 282, color: '#22C55E' },
          { x: 389, color: '#8B5CF6' },
        ].map(({ x, color }, i) => (
          <g key={i}>
            <rect
              x={x}
              y="80"
              width="98"
              height="56"
              rx="8"
              fill="#0d2137"
              stroke="#1e3a5f"
              strokeWidth="1"
            />
            <rect x={x + 8} y="88" width="16" height="16" rx="4" fill={color} opacity="0.2" />
            <rect x={x + 10} y="92" width="12" height="8" rx="2" fill={color} opacity="0.6" />
            <rect x={x + 8} y="110" width="50" height="8" rx="3" fill={color} opacity="0.7" />
            <rect x={x + 8} y="122" width="35" height="5" rx="2.5" fill="#334155" opacity="0.5" />
          </g>
        ))}

        {/* Heat map section */}
        <rect
          x="68"
          y="146"
          width="210"
          height="140"
          rx="8"
          fill="#0d2137"
          stroke="#1e3a5f"
          strokeWidth="1"
        />
        <rect x="76" y="154" width="80" height="7" rx="3" fill="#334155" opacity="0.6" />
        {/* 5x5 grid */}
        {Array.from({ length: 5 }).map((_, row) =>
          Array.from({ length: 5 }).map((_, col) => {
            const heat = (row + col) / 8;
            const r = Math.round(34 + heat * 220);
            const g = Math.round(197 - heat * 170);
            const b = Math.round(94 - heat * 60);
            return (
              <rect
                key={`${row}-${col}`}
                x={76 + col * 36}
                y={168 + row * 22}
                width="30"
                height="16"
                rx="4"
                fill={`rgb(${r},${g},${b})`}
                opacity="0.75"
              />
            );
          })
        )}

        {/* Progress / Compliance bars */}
        <rect
          x="288"
          y="146"
          width="184"
          height="140"
          rx="8"
          fill="#0d2137"
          stroke="#1e3a5f"
          strokeWidth="1"
        />
        <rect x="296" y="154" width="80" height="7" rx="3" fill="#334155" opacity="0.6" />
        {[
          { label: 'NCA', pct: 0.82, color: '#2E75B6' },
          { label: 'SAMA', pct: 0.67, color: '#22C55E' },
          { label: 'ISO', pct: 0.74, color: '#8B5CF6' },
          { label: 'NIST', pct: 0.59, color: '#D4A843' },
        ].map(({ pct, color }, i) => (
          <g key={i}>
            <rect
              x="296"
              y={170 + i * 26}
              width="35"
              height="6"
              rx="3"
              fill="#334155"
              opacity="0.4"
            />
            <rect x="336" y={170 + i * 26} width="124" height="6" rx="3" fill="#1e3a5f" />
            <rect
              x="336"
              y={170 + i * 26}
              width={Math.round(124 * pct)}
              height="6"
              rx="3"
              fill={color}
              opacity="0.8"
            />
            <rect
              x="336"
              y={180 + i * 26}
              width="30"
              height="4"
              rx="2"
              fill="#334155"
              opacity="0.3"
            />
          </g>
        ))}
      </svg>
      <style>{`
        @keyframes heroFloat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}
