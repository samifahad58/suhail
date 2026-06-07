import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';

// Mocked burndown data – number of open risks over time
const MOCK_BURNDOWN = [
  { period: 'Aug', open: 42 },
  { period: 'Sep', open: 38 },
  { period: 'Oct', open: 34 },
  { period: 'Nov', open: 29 },
  { period: 'Dec', open: 24 },
  { period: 'Jan', open: 19 },
];

export function RiskBurndownChart({ data = MOCK_BURNDOWN }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 24, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="burndownArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.6} />
              <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b33" vertical={false} />
          <XAxis dataKey="period" stroke="#64748b" tickLine={false} style={{ fontSize: 12 }} />
          <YAxis stroke="#64748b" tickLine={false} style={{ fontSize: 12 }} allowDecimals={false} />
          <Tooltip
            contentStyle={{
              background: '#020617',
              borderRadius: 12,
              border: '1px solid #1f2937',
            }}
            labelStyle={{ color: '#9ca3af' }}
            formatter={(value) => [value, 'المخاطر المفتوحة']}
          />
          <Area
            type="monotone"
            dataKey="open"
            stroke="#0ea5e9"
            strokeWidth={2}
            fill="url(#burndownArea)"
            name="المخاطر المفتوحة"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export default RiskBurndownChart;
