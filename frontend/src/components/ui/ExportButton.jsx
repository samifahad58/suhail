import React, { useState } from 'react';
import { Download, FileText, Loader2, AlertCircle } from 'lucide-react';
import { ProtectedButton } from '../ui/ProtectedComponents';
import {
  generateRiskRegisterPDF,
  generateDashboardPDF,
  downloadPDF,
} from '../../utils/pdfGenerator';
import { useUI } from '../../context/useUI';

/**
 * Export Button Component for PDF Generation
 * ==========================================
 */

const ExportButton = ({
  type = 'risk-register',
  data,
  options = {},
  className = '',
  disabled = false,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);
  const { t } = useUI();

  const handleExport = async () => {
    try {
      setIsExporting(true);
      setError(null);

      let pdfBlob;
      let filename;

      if (type === 'risk-register') {
        filename = `risk-register-${new Date().toISOString().split('T')[0]}`;
        pdfBlob = await generateRiskRegisterPDF(data, {
          filename,
          ...options,
        });
      } else if (type === 'dashboard') {
        filename = `dashboard-summary-${new Date().toISOString().split('T')[0]}`;
        pdfBlob = await generateDashboardPDF(data, {
          filename,
          ...options,
        });
      } else {
        throw new Error('Invalid export type');
      }

      // Download the PDF
      downloadPDF(pdfBlob, filename);
    } catch (error) {
      console.error('Export failed:', String(error));
      setError(error.message || 'Failed to generate PDF');
    } finally {
      setIsExporting(false);
    }
  };

  const getExportIcon = () => {
    if (isExporting) return <Loader2 className="h-4 w-4 animate-spin" />;
    if (error) return <AlertCircle className="h-4 w-4" />;
    return <Download className="h-4 w-4" />;
  };

  const getButtonText = () => {
    if (isExporting) return t('exportButton.exporting');
    if (type === 'risk-register') return t('exportButton.exportRiskRegister');
    if (type === 'dashboard') return t('exportButton.exportDashboard');
    return t('exportButton.exportPdf');
  };

  const getButtonVariant = () => {
    if (error) return 'bg-red-600 hover:bg-red-700 text-white';
    if (type === 'risk-register') return 'bg-blue-600 hover:bg-blue-700 text-white';
    return 'bg-green-600 hover:bg-green-700 text-white';
  };

  return (
    <div className="relative">
      <ProtectedButton
        permission="reports.export"
        onClick={handleExport}
        disabled={disabled || isExporting}
        className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${getButtonVariant()} ${className}`}
        title={error ? error : t('exportButton.tooltip')}
      >
        {getExportIcon()}
        <span>{getButtonText()}</span>
      </ProtectedButton>

      {error && (
        <div className="absolute top-full mt-2 right-0 bg-red-50 border border-red-200 rounded-lg p-2 text-xs text-red-700 max-w-xs z-10">
          {error}
        </div>
      )}
    </div>
  );
};

export default ExportButton;
export { ExportButton };
