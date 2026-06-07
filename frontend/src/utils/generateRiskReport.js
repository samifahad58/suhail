/**
 * generateRiskReport.js — Barrel re-export for risk report generators.
 *
 * Exported functions:
 *   generatePDF(reportData, risksList)  — builds & downloads PDF immediately
 *   generateDOCX(reportData, risksList) — builds & downloads DOCX immediately
 *
 * @module utils/generateRiskReport
 */

export { generatePDF } from './risk-report/reportPDF';
export { generateDOCX } from './risk-report/reportDOCX';
