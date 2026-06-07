import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

// Risk scoring and color mapping
const RISK_COLORS = {
  1: 'bg-green-500', // Very Low (1-3)
  2: 'bg-green-500',
  3: 'bg-green-500',
  4: 'bg-lime-500', // Low (4-9)
  5: 'bg-lime-500',
  6: 'bg-lime-500',
  7: 'bg-lime-500',
  8: 'bg-lime-500',
  9: 'bg-lime-500',
  10: 'bg-yellow-500', // Moderate (10-15)
  11: 'bg-yellow-500',
  12: 'bg-yellow-500',
  13: 'bg-yellow-500',
  14: 'bg-yellow-500',
  15: 'bg-yellow-500',
  16: 'bg-orange-500', // High (16-20)
  17: 'bg-orange-500',
  18: 'bg-orange-500',
  19: 'bg-orange-500',
  20: 'bg-orange-500',
  21: 'bg-red-500', // Critical (21-25)
  22: 'bg-red-500',
  23: 'bg-red-500',
  24: 'bg-red-500',
  25: 'bg-red-500',
};

const IMPACT_LABELS = ['Very Low', 'Low', 'Medium', 'High', 'Critical'];
const LIKELIHOOD_LABELS = ['Very Rare', 'Rare', 'Possible', 'Likely', 'Almost Certain'];

function RiskMatrix({ risks = [], className = '', onCellFilter, selectedCell }) {
  const navigate = useNavigate();

  // Build 5×5 grid: cell[y][x] = { count, level, color }
  const grid = useMemo(() => {
    const g = Array(5)
      .fill(null)
      .map(() =>
        Array(5)
          .fill(null)
          .map(() => ({ count: 0, level: null, color: 'slate' }))
      );

    // Calculate risk levels for each cell
    for (let L = 1; L <= 5; L++) {
      for (let I = 1; I <= 5; I++) {
        const score = L * I;
        let level, color;

        if (score <= 3) {
          level = 'Very Low';
          color = 'bg-green-500';
        } else if (score <= 9) {
          level = 'Low';
          color = 'bg-lime-500';
        } else if (score <= 15) {
          level = 'Moderate';
          color = 'bg-yellow-500';
        } else if (score <= 20) {
          level = 'High';
          color = 'bg-orange-500';
        } else {
          level = 'Critical';
          color = 'bg-red-500';
        }

        g[5 - L][I - 1] = { count: 0, level, color, score };
      }
    }

    // Count actual risks in each cell
    risks.forEach((r) => {
      const likelihood = r.likelihood || r.likelihood || 1;
      const impact = r.impact || r.impact || 1;

      if (likelihood >= 1 && likelihood <= 5 && impact >= 1 && impact <= 5) {
        const row = 5 - likelihood;
        const col = impact - 1;
        if (g[row] && g[row][col]) {
          g[row][col].count++;
        }
      }
    });

    return g;
  }, [risks]);

  const handleCellClick = (likelihood, impact, cellData) => {
    // Navigate to Risk Register with filters
    const params = new URLSearchParams();
    params.set('likelihood', likelihood);
    params.set('impact', impact);
    params.set('level', cellData.level);

    navigate(`/dashboard/risks?${params.toString()}`);

    // Also call the onCellFilter callback if provided
    if (onCellFilter) {
      onCellFilter({ likelihood, impact, ...cellData });
    }
  };

  const getTextColor = (score) => {
    return score <= 9 ? 'text-slate-800' : 'text-white';
  };

  const getCellSize = (count) => {
    if (count === 0) return 'h-12 w-12';
    if (count <= 2) return 'h-14 w-14';
    if (count <= 5) return 'h-16 w-16';
    return 'h-18 w-18';
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Matrix Header */}
      <div className="text-center">
        <h3 className="text-lg font-semibold text-slate-900">Risk Matrix</h3>
        <p className="text-sm text-slate-500">
          Click on any cell to filter risks by Impact and Likelihood
        </p>
      </div>

      {/* Matrix */}
      <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
        <div className="grid grid-cols-6 gap-2 text-xs">
          {/* Header */}
          <div className="flex items-center justify-center">
            <span className="font-semibold text-slate-600">Likelihood ↓</span>
          </div>
          {IMPACT_LABELS.map((label, index) => (
            <div key={label} className="text-center">
              <div className="font-semibold text-slate-600 mb-1">{label}</div>
              <div className="text-xs text-slate-400">({index + 1})</div>
            </div>
          ))}

          {/* Y-axis labels and matrix rows */}
          {LIKELIHOOD_LABELS.map((label, rowIndex) => (
            <React.Fragment key={label}>
              <div className="flex items-center justify-center">
                <div className="text-right">
                  <div className="font-semibold text-slate-600">{label}</div>
                  <div className="text-xs text-slate-400">({5 - rowIndex})</div>
                </div>
              </div>
              {[1, 2, 3, 4, 5].map((col) => {
                const likelihood = 5 - rowIndex;
                const impact = col;
                const score = likelihood * impact;
                const cellData = grid[5 - (5 - rowIndex)][col - 1];
                const isSelected =
                  selectedCell?.likelihood === likelihood && selectedCell?.impact === impact;

                return (
                  <div
                    key={`${likelihood}-${impact}`}
                    onClick={() => handleCellClick(likelihood, impact, cellData)}
                    className={`
                      ${getCellSize(cellData.count)} 
                      rounded-lg flex flex-col items-center justify-center font-semibold text-sm
                      ${cellData.color} ${getTextColor(score)}
                      border border-slate-300 dark:border-slate-600
                      cursor-pointer transition-all duration-200
                      hover:scale-105 hover:z-10 hover:shadow-lg hover:ring-2 hover:ring-blue-300
                      ${isSelected ? 'ring-2 ring-blue-500 z-10 scale-105' : ''}
                      relative
                    `}
                    title={`${cellData.level || 'Unknown'} Risk (${cellData.count} risks)\nImpact: ${impact}, Likelihood: ${likelihood}`}
                  >
                    {cellData.count > 0 && (
                      <>
                        <div className="text-xs font-bold">{score}</div>
                        <div className="text-xs opacity-90 mt-1">{cellData.count}</div>
                        <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full flex items-center justify-center">
                          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                        </div>
                      </>
                    )}
                    {cellData.count === 0 && <div className="text-xs opacity-50">{score}</div>}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>

        {/* X-axis label */}
        <div className="col-span-6 flex justify-center mt-4">
          <span className="font-semibold text-slate-600">Impact →</span>
        </div>

        {/* Legend */}
        <div className="mt-6 border-t border-slate-200 pt-4">
          <h4 className="text-sm font-semibold text-slate-700 mb-3">Risk Levels:</h4>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 text-xs">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded"></div>
              <span className="text-slate-600">Very Low (1-3)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-lime-500 rounded"></div>
              <span className="text-slate-600">Low (4-9)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded"></div>
              <span className="text-slate-600">Moderate (10-15)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-500 rounded"></div>
              <span className="text-slate-600">High (16-20)</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded"></div>
              <span className="text-slate-600">Critical (21-25)</span>
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="flex items-start gap-2">
            <div className="w-4 h-4 text-blue-500 mt-0.5">ℹ️</div>
            <div className="text-xs text-blue-700">
              <strong>How to use:</strong> Click on any cell to view all risks with that specific
              Impact and Likelihood combination. The number in each cell shows how many risks fall
              into that category.
            </div>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-green-600">
            {grid
              .flat()
              .filter((cell) => cell.level === 'Very Low')
              .reduce((sum, cell) => sum + cell.count, 0)}
          </div>
          <div className="text-xs text-slate-500">Very Low Risks</div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-lime-600">
            {grid
              .flat()
              .filter((cell) => cell.level === 'Low')
              .reduce((sum, cell) => sum + cell.count, 0)}
          </div>
          <div className="text-xs text-slate-500">Low Risks</div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-yellow-600">
            {grid
              .flat()
              .filter((cell) => cell.level === 'Moderate')
              .reduce((sum, cell) => sum + cell.count, 0)}
          </div>
          <div className="text-xs text-slate-500">Moderate Risks</div>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4 text-center">
          <div className="text-2xl font-bold text-red-600">
            {grid
              .flat()
              .filter((cell) => cell.level === 'High' || cell.level === 'Critical')
              .reduce((sum, cell) => sum + cell.count, 0)}
          </div>
          <div className="text-xs text-slate-500">High/Critical Risks</div>
        </div>
      </div>
    </div>
  );
}

export default RiskMatrix;
