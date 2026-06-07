import { useState, useEffect, useRef } from 'react';
import { riskAPI } from '../services/api';
import { bandForScore } from '../utils/riskConstants';

/**
 * useRiskCalculator — delegates risk score calculation to the backend engine.
 *
 * Returns a provisional result immediately (via local band lookup) so the UI
 * never shows a loading flash, then confirms/corrects it with the authoritative
 * backend response after a 300 ms debounce.
 *
 * @param {{ likelihood: number, impact: number, control_effectiveness?: number }} params
 * @returns {{ result: { score, level, color, severity, action }, loading: boolean }}
 */
export function useRiskCalculator({ likelihood, impact, control_effectiveness } = {}) {
  const getProvisional = (L, I) => {
    const l = Math.max(1, Math.min(5, Number(L) || 1));
    const i = Math.max(1, Math.min(5, Number(I) || 1));
    const score = l * i;
    const band = bandForScore(score);
    return {
      score,
      level: band.level,
      color: band.color,
      severity: band.severity,
      action: band.action,
    };
  };

  const [result, setResult] = useState(() => getProvisional(likelihood, impact));
  const [loading, setLoading] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    // Update provisional result immediately for instant feedback
    setResult(getProvisional(likelihood, impact));

    // Debounce the backend call to avoid flooding the API while user types
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await riskAPI.calculateScore({ likelihood, impact, control_effectiveness });
        setResult(data);
      } catch {
        // Keep provisional result on error — do not disrupt the user
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [likelihood, impact, control_effectiveness]);

  return { result, loading };
}
