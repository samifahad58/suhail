import React from 'react';
import RiskMatrix from '../components/dashboard/RiskMatrix';
import { useApp } from '../context/useApp';
import { PageCard } from '../components/ui';

export default function RiskMatrixPage() {
  const { risks } = useApp();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Risk Matrix</h1>
        <p className="mt-1 text-sm text-slate-500">
          Visual risk assessment matrix showing the distribution of risks across impact and
          likelihood levels
        </p>
      </div>

      {/* Risk Matrix Component */}
      <RiskMatrix risks={risks} />

      {/* Additional Information */}
      <PageCard title="Understanding the Risk Matrix" subtitle="How to interpret and use this tool">
        <div className="space-y-4 text-sm text-slate-600">
          <div>
            <h4 className="font-semibold text-slate-900 mb-2">What is the Risk Matrix?</h4>
            <p>
              The Risk Matrix is a 5×5 grid that helps visualize and assess risks based on their
              potential impact and likelihood. Each cell represents a unique combination of these
              two factors.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-2">How Risk Levels are Calculated</h4>
            <p>Risk Score = Impact × Likelihood. The resulting score determines the risk level:</p>
            <ul className="mt-2 space-y-1 ml-4">
              <li>
                • <span className="text-green-600 font-medium">1-3:</span> Very Low Risk (Green)
              </li>
              <li>
                • <span className="text-lime-600 font-medium">4-9:</span> Low Risk (Lime)
              </li>
              <li>
                • <span className="text-yellow-600 font-medium">10-15:</span> Moderate Risk (Yellow)
              </li>
              <li>
                • <span className="text-orange-600 font-medium">16-20:</span> High Risk (Orange)
              </li>
              <li>
                • <span className="text-red-600 font-medium">21-25:</span> Critical Risk (Red)
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-2">How to Use This Tool</h4>
            <ol className="mt-2 space-y-1 ml-4 list-decimal">
              <li>
                Click on any cell in the matrix to view all risks with that specific Impact and
                Likelihood combination
              </li>
              <li>The number in each cell shows how many risks fall into that category</li>
              <li>Cells with risks are slightly larger to indicate activity</li>
              <li>
                The statistics below the matrix show the distribution of risks across all levels
              </li>
            </ol>
          </div>

          <div>
            <h4 className="font-semibold text-slate-900 mb-2">Risk Assessment Guidelines</h4>
            <div className="grid md:grid-cols-2 gap-4 mt-2">
              <div>
                <h5 className="font-medium text-slate-800">Impact Levels:</h5>
                <ul className="space-y-1 text-xs">
                  <li>
                    <span className="font-medium">1 - Very Low:</span> Minimal impact
                  </li>
                  <li>
                    <span className="font-medium">2 - Low:</span> Minor impact
                  </li>
                  <li>
                    <span className="font-medium">3 - Medium:</span> Moderate impact
                  </li>
                  <li>
                    <span className="font-medium">4 - High:</span> Significant impact
                  </li>
                  <li>
                    <span className="font-medium">5 - Critical:</span> Severe impact
                  </li>
                </ul>
              </div>
              <div>
                <h5 className="font-medium text-slate-800">Likelihood Levels:</h5>
                <ul className="space-y-1 text-xs">
                  <li>
                    <span className="font-medium">1 - Very Rare:</span> Unlikely to occur
                  </li>
                  <li>
                    <span className="font-medium">2 - Rare:</span> Possible but unlikely
                  </li>
                  <li>
                    <span className="font-medium">3 - Possible:</span> Might occur
                  </li>
                  <li>
                    <span className="font-medium">4 - Likely:</span> Probably will occur
                  </li>
                  <li>
                    <span className="font-medium">5 - Almost Certain:</span> Expected to occur
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </PageCard>
    </div>
  );
}
