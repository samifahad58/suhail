import React, { useState } from 'react';
import {
  ListChecks,
  Plus,
  Loader2,
  ChevronDown,
  ChevronUp,
  Trash2,
  Download,
  FileText,
} from 'lucide-react';
import { PageCard } from '../../components/ui';
import Button from '../../components/ui/Button';
import { assessmentListAPI } from '../../services/api';
import { generatePDF, generateDOCX } from '../../utils/generateRiskReport';

const TYPE_LABEL_KEYS = {
  cyber: 'assessment.types.cyber',
  physical: 'assessment.types.physical',
  operational: 'assessment.types.operational',
  compliance: 'assessment.types.compliance',
  thirdParty: 'assessment.types.thirdParty',
};

// Reverse mapping: treatment_strategy → riskDecision key
const STRATEGY_TO_DECISION = {
  Mitigate: 'reduce',
  Avoid: 'avoid',
  Transfer: 'transfer',
  Accept: 'accept',
};

export function AssessmentListPanel({ assessments, isLoading, onCreateNew, onDelete, t }) {
  const [expandedBatch, setExpandedBatch] = useState(null);
  const [downloadingBatch, setDownloadingBatch] = useState({ batchId: null, format: null });
  const [confirmDelete, setConfirmDelete] = useState(null); // batch object to delete
  const [isDeleting, setIsDeleting] = useState(false);

  const toggleBatch = (batch) => setExpandedBatch((prev) => (prev === batch ? null : batch));

  /** Reconstruct reportData + risksList from a batch object and call the generator */
  const handleBatchDownload = async (batch, format) => {
    setDownloadingBatch({ batchId: batch.batch, format });
    try {
      // Reconstruct reportData from batch metadata
      const reportData = {
        assessmentType: batch.assessment_type || 'cyber',
        assessmentDate: (batch.date || '').split('T')[0] || '',
        cyberMemberName: batch.assessor || '',
        assetOwner: batch.risks?.[0]?.asset_owner || '',
        assetDepartmentName: batch.risks?.[0]?.department || '',
      };
      // Reconstruct risksList from full risk fields returned by API
      const risksList = (batch.risks || []).map((r) => ({
        riskScenario: r.risk_scenario || r.risk_title || '',
        vulnerability: r.associated_vulnerability || '',
        threat: r.associated_threats || '',
        inherentImpact: r.inherent_impact || 3,
        inherentLikelihood: r.inherent_likelihood || 3,
        currentControls: r.current_control_description || '',
        residualImpact: r.residual_impact || 2,
        residualLikelihood: r.residual_likelihood || 2,
        suggestedControls: r.action_plan || '',
        riskDecision: STRATEGY_TO_DECISION[r.treatment_strategy] || 'reduce',
        targetDate: r.due_date || '',
      }));

      if (format === 'pdf') {
        generatePDF(reportData, risksList);
      } else {
        await generateDOCX(reportData, risksList);
      }
    } catch (e) {
      console.error('[AssessmentListPanel] Download failed:', e);
    } finally {
      setDownloadingBatch({ batchId: null, format: null });
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setIsDeleting(true);
    try {
      await assessmentListAPI.deleteBatch(confirmDelete.batch);
      onDelete(confirmDelete.batch);
      setConfirmDelete(null);
    } catch (e) {
      console.error('[AssessmentListPanel] Delete failed:', e);
    } finally {
      setIsDeleting(false);
    }
  };

  const fmtDate = (iso) => {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return iso;
    }
  };

  const scoreColor = (s) =>
    s >= 15
      ? 'text-red-600'
      : s >= 9
        ? 'text-amber-500'
        : s >= 4
          ? 'text-yellow-500'
          : 'text-green-600';

  return (
    <div className="max-w-5xl mx-auto">
      <PageCard>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              {t('assessment.listTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              {t('assessment.pageSubtitle')}
            </p>
          </div>
          <Button variant="primary" onClick={onCreateNew}>
            <Plus className="h-4 w-4 me-1.5" />
            {t('assessment.createNew')}
          </Button>
        </div>

        {/* Loading */}
        {isLoading && (
          <div className="flex items-center justify-center py-16 text-slate-400">
            <Loader2 className="h-6 w-6 animate-spin me-2" />
            {t('assessment.loadingList')}
          </div>
        )}

        {/* Empty */}
        {!isLoading && assessments.length === 0 && (
          <div className="text-center py-16 text-slate-400 dark:text-slate-500">
            <ListChecks className="h-12 w-12 mx-auto mb-3 opacity-30" />
            <p>{t('assessment.emptyList')}</p>
          </div>
        )}

        {/* Table */}
        {!isLoading && assessments.length > 0 && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 dark:bg-slate-800/60">
                <tr>
                  {[
                    t('assessment.colDate'),
                    t('assessment.colType'),
                    t('assessment.colAssessor'),
                    t('assessment.colRisks'),
                    '',
                  ].map((h, i) => (
                    <th
                      key={i}
                      className="px-4 py-3 text-start font-semibold text-slate-600 dark:text-slate-300"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/60">
                {assessments.map((batch) => (
                  <React.Fragment key={batch.batch}>
                    {/* Batch row */}
                    <tr className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {fmtDate(batch.date)}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium
                          bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                        >
                          {t(TYPE_LABEL_KEYS[batch.assessment_type]) || batch.assessment_type}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {batch.assessor || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800 dark:text-slate-200">
                          <ListChecks className="h-3.5 w-3.5 text-blue-500" />
                          {batch.risk_count}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end">
                        <div className="inline-flex items-center gap-2">
                          {/* PDF download */}
                          <button
                            onClick={() => handleBatchDownload(batch, 'pdf')}
                            disabled={downloadingBatch.batchId === batch.batch}
                            title={t('assessment.success.downloadPDF')}
                            className="inline-flex items-center gap-0.5 text-red-600 dark:text-red-400
                              hover:text-red-700 dark:hover:text-red-300 text-xs font-medium
                              disabled:opacity-40"
                          >
                            {downloadingBatch.batchId === batch.batch &&
                            downloadingBatch.format === 'pdf' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Download className="h-3.5 w-3.5" />
                            )}
                            PDF
                          </button>
                          {/* DOCX download */}
                          <button
                            onClick={() => handleBatchDownload(batch, 'docx')}
                            disabled={downloadingBatch.batchId === batch.batch}
                            title={t('assessment.success.downloadDOCX')}
                            className="inline-flex items-center gap-0.5 text-blue-600 dark:text-blue-400
                              hover:text-blue-700 dark:hover:text-blue-300 text-xs font-medium
                              disabled:opacity-40"
                          >
                            {downloadingBatch.batchId === batch.batch &&
                            downloadingBatch.format === 'docx' ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <FileText className="h-3.5 w-3.5" />
                            )}
                            Word
                          </button>
                          {/* Expand toggle */}
                          <button
                            onClick={() => toggleBatch(batch.batch)}
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400
                              hover:underline text-xs font-medium"
                          >
                            {expandedBatch === batch.batch ? (
                              <>
                                <ChevronUp className="h-3.5 w-3.5" />
                                {t('assessment.hideRisks')}
                              </>
                            ) : (
                              <>
                                <ChevronDown className="h-3.5 w-3.5" />
                                {t('assessment.viewRisks')}
                              </>
                            )}
                          </button>
                          {/* Delete batch */}
                          <button
                            onClick={() => setConfirmDelete(batch)}
                            title={t('assessment.deleteAssessment')}
                            className="inline-flex items-center text-slate-400 hover:text-red-600
                              dark:text-slate-500 dark:hover:text-red-400 transition-colors"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded risks */}
                    {expandedBatch === batch.batch &&
                      batch.risks.map((risk) => (
                        <tr key={risk.id} className="bg-slate-50/40 dark:bg-slate-800/20 text-xs">
                          <td className="ps-8 pe-4 py-2 text-slate-500 dark:text-slate-400 col-span-1">
                            #{risk.id}
                          </td>
                          <td
                            className="px-4 py-2 text-slate-700 dark:text-slate-300 col-span-2"
                            colSpan={2}
                          >
                            {risk.risk_title}
                          </td>
                          <td className="px-4 py-2">
                            {risk.inherent_score != null ? (
                              <span className={`font-bold ${scoreColor(risk.inherent_score)}`}>
                                {risk.inherent_score}
                              </span>
                            ) : (
                              <span className="text-slate-400">—</span>
                            )}
                            {risk.residual_score != null && (
                              <span className="text-slate-400 ms-1">→ {risk.residual_score}</span>
                            )}
                          </td>
                          <td className="px-4 py-2 text-slate-500">
                            {risk.treatment_strategy || '—'}
                          </td>
                        </tr>
                      ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </PageCard>

      {/* ── Delete Confirmation Modal ───────────────────────────────────────── */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4
          bg-black/40 dark:bg-black/60 backdrop-blur-sm"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-700
            bg-white dark:bg-slate-800 shadow-2xl p-6 space-y-4"
          >
            {/* Icon */}
            <div
              className="flex h-12 w-12 items-center justify-center rounded-full
              bg-red-100 dark:bg-red-900/30 mx-auto"
            >
              <Trash2 className="h-6 w-6 text-red-600 dark:text-red-400" />
            </div>
            {/* Title */}
            <h3 className="text-lg font-bold text-center text-slate-900 dark:text-white">
              {t('assessment.confirmDelete')}
            </h3>
            {/* Description */}
            <p className="text-sm text-center text-slate-500 dark:text-slate-400">
              {t('assessment.confirmDeleteDesc')}
            </p>
            {/* Buttons */}
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => setConfirmDelete(null)}
                disabled={isDeleting}
                className="flex-1 rounded-lg border border-slate-300 dark:border-slate-600
                  px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300
                  hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors"
              >
                {t('assessment.cancel')}
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2
                  text-sm font-medium text-white disabled:opacity-50 transition-colors
                  flex items-center justify-center gap-2"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {t('assessment.generating') || '...'}
                  </>
                ) : (
                  t('assessment.confirm')
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
