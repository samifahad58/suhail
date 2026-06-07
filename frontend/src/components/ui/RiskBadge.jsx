import React from 'react';
import { getRiskBadgeClass, RISK_LEVELS } from '../../utils/riskConstants';

export function RiskBadge({ level, score, showScore = true }) {
  const isNotAssessed =
    !level || level === RISK_LEVELS.NOT_ASSESSED || (!score && score !== undefined);
  const displayLevel = isNotAssessed ? RISK_LEVELS.NOT_ASSESSED : level;
  const cls = getRiskBadgeClass(displayLevel);
  return (
    <span className={cls}>
      {displayLevel}
      {showScore && !isNotAssessed && score != null && score > 0 && ` (${score})`}
    </span>
  );
}
