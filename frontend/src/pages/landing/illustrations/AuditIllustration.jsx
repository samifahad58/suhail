import React from 'react';

const STEPS = [
  { color: '#22C55E', done: true },
  { color: '#22C55E', done: true },
  { color: '#2E75B6', done: false, active: true },
  { color: '#94a3b8', done: false },
];

export default function AuditIllustration({ className = '' }) {
  const cx = (i) => 24 + i * 44;
  const cy = 50;

  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`w-full max-w-[180px] mx-auto ${className}`}
    >
      {/* Card bg */}
      <rect width="180" height="120" rx="12" fill="#f8fafc" className="dark:hidden" />
      <rect width="180" height="120" rx="12" fill="#0f172a" className="hidden dark:block" />

      {/* Connector lines between steps */}
      {STEPS.slice(0, -1).map((step, i) => (
        <line
          key={i}
          x1={cx(i) + 12}
          y1={cy}
          x2={cx(i + 1) - 12}
          y2={cy}
          stroke={step.done ? '#22C55E' : '#cbd5e1'}
          strokeWidth="2"
          strokeDasharray={step.done ? 'none' : '4 3'}
          opacity={step.done ? 0.8 : 0.5}
        />
      ))}

      {/* Step circles */}
      {STEPS.map((step, i) => (
        <g key={i}>
          {/* Outer ring for active */}
          {step.active && <circle cx={cx(i)} cy={cy} r="15" fill="#2E75B6" opacity="0.12" />}
          <circle
            cx={cx(i)}
            cy={cy}
            r="11"
            fill={step.color}
            opacity={step.done || step.active ? 0.9 : 0.25}
          />
          {/* Check mark for done */}
          {step.done && (
            <path
              d={`M${cx(i) - 5} ${cy} l3 3 l6 -6`}
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}
          {/* Dot for active */}
          {step.active && <circle cx={cx(i)} cy={cy} r="4" fill="white" opacity="0.9" />}
          {/* Label placeholder */}
          <rect
            x={cx(i) - 16}
            y={cy + 16}
            width="32"
            height="6"
            rx="3"
            fill={step.color}
            opacity={step.done || step.active ? 0.5 : 0.2}
          />
          <rect
            x={cx(i) - 10}
            y={cy + 26}
            width="20"
            height="4"
            rx="2"
            fill="#94a3b8"
            opacity="0.3"
          />
        </g>
      ))}

      {/* Progress label */}
      <rect x="12" y="96" width="60" height="6" rx="3" fill="#2E75B6" opacity="0.2" />
      <rect x="78" y="96" width="40" height="6" rx="3" fill="#22C55E" opacity="0.3" />
      <rect x="124" y="96" width="44" height="6" rx="3" fill="#94a3b8" opacity="0.15" />
    </svg>
  );
}
