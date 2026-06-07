import React, { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import { complianceAPI, gapAnalysisAPI } from '../../services/complianceAPI';

/**
 * Compliance maturity per ECC domain.
 *
 * Originally read `controls` from AppContext — but that array is hardcoded
 * to [] in AppContext.fetchInitialData (a known stub: `setControls([])`),
 * leaving this chart blank on every page load. Self-fetch instead, using
 * the gap-analysis endpoint which already returns per-domain compliance
 * rates aggregated server-side. Falls back to the prop only if a caller
 * pre-shaped data the old way.
 */
export function ComplianceByFamilyChart({ controls = [] }) {
  const [domains, setDomains] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const frameworks = await complianceAPI.getFrameworks();
        const list = Array.isArray(frameworks) ? frameworks : (frameworks?.results ?? []);
        const ecc = list.find((f) => f.framework_type === 'NCA_ECC') || list[0];
        if (!ecc) {
          if (!cancelled) setDomains([]);
          return;
        }
        const result = await gapAnalysisAPI.getByFramework(ecc.id);
        const fwData = Array.isArray(result?.frameworks) ? result.frameworks[0] : result;
        if (!cancelled) setDomains(fwData?.domains ?? []);
      } catch (err) {
        if (!cancelled) setError(err?.message || 'failed');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const data = useMemo(() => {
    // Prefer server-side domain aggregation
    if (domains && domains.length) {
      return domains.map((d) => ({
        family: d.name_ar || d.name || d.code || 'Other',
        maturity: Math.round(d.compliance_rate ?? 0),
      }));
    }
    // Legacy fallback — if a caller still passes a controls list
    if (!controls.length) return [];
    const groups = {};
    controls.forEach((c) => {
      const key = c.domain || 'Other';
      if (!groups[key]) groups[key] = { family: key, maturity: 0, count: 0 };
      groups[key].maturity += c.maturity ?? 0;
      groups[key].count += 1;
    });
    return Object.values(groups).map((g) => ({
      family: g.family,
      maturity: Math.round(g.maturity / (g.count || 1)),
    }));
  }, [domains, controls]);

  if (loading) {
    return (
      <div className="flex h-72 w-full items-center justify-center text-slate-400">
        <Loader2 className="me-2 h-5 w-5 animate-spin" />
        Loading…
      </div>
    );
  }
  if (error || data.length === 0) {
    return (
      <div className="flex h-72 w-full items-center justify-center text-sm text-slate-400">
        لا توجد بيانات لعرضها
      </div>
    );
  }

  return (
    <div className="h-72 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1e293b33" vertical={false} />
          <XAxis dataKey="family" stroke="#64748b" tickLine={false} style={{ fontSize: 11 }} />
          <YAxis
            stroke="#64748b"
            tickLine={false}
            style={{ fontSize: 11 }}
            domain={[0, 100]}
            tickFormatter={(v) => `${v}%`}
          />
          <Tooltip
            contentStyle={{
              background: '#020617',
              borderRadius: 12,
              border: '1px solid #1f2937',
            }}
            labelStyle={{ color: '#9ca3af' }}
            formatter={(value) => [`${value}%`, 'متوسط النضج']}
          />
          <Bar
            dataKey="maturity"
            name="متوسط النضج"
            radius={[8, 8, 0, 0]}
            fill="url(#complianceGradient)"
          />
          <defs>
            <linearGradient id="complianceGradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#22c55e" />
              <stop offset="50%" stopColor="#0ea5e9" />
              <stop offset="100%" stopColor="#6366f1" />
            </linearGradient>
          </defs>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default ComplianceByFamilyChart;
