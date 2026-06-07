import React, { useState } from 'react';
import { Check, AlertTriangle, Download, FileText, Loader2, ExternalLink } from 'lucide-react';
import Button from '../../components/ui/Button';
import { generatePDF, generateDOCX } from '../../utils/generateRiskReport';

export function SuccessScreen({ risksList, reportData, t, onReset, onViewRegister }) {
  const [genState, setGenState] = useState({ pdf: 'idle', docx: 'idle' });

  const handlePDF = async () => {
    setGenState((s) => ({ ...s, pdf: 'loading' }));
    try {
      generatePDF(reportData || {}, risksList);
    } catch (e) {
      console.error('[SuccessScreen] PDF generation failed:', e);
    } finally {
      setGenState((s) => ({ ...s, pdf: 'idle' }));
    }
  };

  const handleDOCX = async () => {
    setGenState((s) => ({ ...s, docx: 'loading' }));
    try {
      await generateDOCX(reportData || {}, risksList);
    } catch (e) {
      console.error('[SuccessScreen] DOCX generation failed:', e);
    } finally {
      setGenState((s) => ({ ...s, docx: 'idle' }));
    }
  };

  return (
    <div className="max-w-lg mx-auto text-center py-12 px-4">
      <div
        className="flex items-center justify-center h-16 w-16 rounded-full
        bg-green-100 dark:bg-green-900/30 mx-auto mb-5 ring-4 ring-green-50 dark:ring-green-900/10"
      >
        <Check className="h-8 w-8 text-green-600 dark:text-green-400" strokeWidth={2.5} />
      </div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-4">
        {t('assessment.success.title')}
      </h2>
      <p className="text-3xl font-black text-blue-600 dark:text-blue-400 mb-1">
        {risksList.length}
      </p>
      <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
        {t('assessment.success.risksAssessed')}
      </p>

      {/* Download buttons */}
      <div className="flex flex-col sm:flex-row gap-2 justify-center mb-4">
        <Button
          variant="outline"
          size="sm"
          onClick={handlePDF}
          disabled={genState.pdf === 'loading'}
          className="border-red-200 text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          {genState.pdf === 'loading' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
              {t('assessment.success.generating')}
            </>
          ) : (
            <>
              <Download className="h-3.5 w-3.5 me-1.5" />
              {t('assessment.success.downloadPDF')}
            </>
          )}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleDOCX}
          disabled={genState.docx === 'loading'}
          className="border-blue-200 text-blue-700 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-400 dark:hover:bg-blue-900/20"
        >
          {genState.docx === 'loading' ? (
            <>
              <Loader2 className="h-3.5 w-3.5 me-1.5 animate-spin" />
              {t('assessment.success.generating')}
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5 me-1.5" />
              {t('assessment.success.downloadDOCX')}
            </>
          )}
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 justify-center">
        <Button variant="primary" size="lg" onClick={onViewRegister}>
          <ExternalLink className="h-4 w-4 me-2" />
          {t('assessment.success.viewRegister')}
        </Button>
        <Button variant="outline" size="lg" onClick={onReset}>
          {t('assessment.success.newAssessment')}
        </Button>
      </div>
    </div>
  );
}

// ─── Progress dots ────────────────────────────────────────────────────────────
