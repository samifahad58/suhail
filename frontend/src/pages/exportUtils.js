/**
 * exportUtils.js — barrel re-export
 *
 * All implementation lives in ./export-utils/:
 *   common.js      — bilingual TX dictionary and label/format helpers
 *   charts.js      — canvas chart renderers (pie, bar, grouped-bar, line, monthly)
 *   exportExcel.js — three-sheet ExcelJS workbook (exportToExcel)
 *
 * PDF export for Risk Exceptions now lives inline in pages/ExceptionsPage.jsx
 * as a React composition over services/pdfReport's ReportShell — see the
 * RiskExceptionsReportShell component there.
 *
 * Every existing import path (`import { X } from '../exportUtils'`) continues
 * to work unchanged through these re-exports.
 */

export {
  TX,
  tx,
  hexToRgb,
  fmtDate,
  fmtDateTime,
  fmtDateLong,
  riskLevelLabel,
  riskLevelKey,
  analystDecision,
  statusLabel,
  effectiveStatus,
  stripB64,
} from './export-utils/common.js';

export {
  drawPieCanvas,
  drawBarCanvas,
  drawGroupedBarCanvas,
  drawLineCanvas,
  buildMonthlyData,
} from './export-utils/charts.js';

export { exportToExcel } from './export-utils/exportExcel.js';
