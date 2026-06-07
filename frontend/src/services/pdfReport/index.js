/**
 * Unified PDF report service — public surface.
 *
 * Recommended usage:
 *
 *   import {
 *     ReportShell,
 *     useReportPDFExport,
 *     SectionHeader, KpiGrid, DataTable, BadgeRow, TextBlock,
 *   } from '@/services/pdfReport';
 *
 * See useReportPDFExport docstring for the hook + offscreen-render
 * pattern, and theme.js for available colour / typography tokens.
 */
export { default as ReportShell } from './ReportShell';
export { default as ReportLogo } from './ReportLogo';
export { useReportPDFExport } from './useReportPDFExport';
export { byNaturalCode, sortByCode } from './utils';
export * from './sections';
export * as theme from './theme';
