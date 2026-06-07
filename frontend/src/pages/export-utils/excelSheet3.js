/**
 * export-utils/excelSheet3.js
 * Builds the "Workflow Details" sheet (Sheet 3) in the Excel workbook.
 * Called by exportExcel.js after Sheet 1 and Sheet 2 are constructed.
 */

import { tx, fmtDate, analystDecision, effectiveStatus } from './common.js';

/**
 * @param {object} wb      - ExcelJS Workbook instance
 * @param {Array}  data    - exceptions array
 * @param {string} orgName - organisation name
 * @param {Date}   now     - current Date for the subtitle
 * @param {string} lang    - 'ar' | 'en'
 * @param {object} styles  - { NAVY, NAVY2, GOLD, WHITE, hair, navyHeader }
 */
export function buildWorkflowSheet(wb, data, orgName, now, lang, styles) {
  const t = tx(lang);
  const isRtl = lang === 'ar';
  const { NAVY, NAVY2, GOLD, WHITE, hair, navyHeader, fmtDateTime } = styles;

  const ws3 = wb.addWorksheet(t.sheet3, {
    views: [{ state: 'frozen', ySplit: 4, rightToLeft: isRtl }],
    properties: { tabColor: { argb: 'FF7C3AED' } },
  });

  ws3.mergeCells('A1:H1');
  const ws3title = ws3.getCell('A1');
  ws3title.value = t.workflowStepDetails;
  ws3title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  ws3title.font = { bold: true, color: { argb: WHITE }, size: 14, name: 'Calibri' };
  ws3title.alignment = {
    horizontal: 'center',
    vertical: 'middle',
    readingOrder: isRtl ? 'rightToLeft' : 'leftToRight',
  };
  ws3.getRow(1).height = 32;

  ws3.mergeCells('A2:H2');
  const ws3sub = ws3.getCell('A2');
  ws3sub.value = `${orgName}  |  ${t.generated}: ${fmtDateTime(now, lang)}  |  ${data.length} ${data.length === 1 ? t.exceptionWord : t.exceptionsWord}`;
  ws3sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY2 } };
  ws3sub.font = { italic: true, color: { argb: 'FFCBD5E1' }, size: 9, name: 'Calibri' };
  ws3sub.alignment = { horizontal: 'center', vertical: 'middle' };
  ws3.getRow(2).height = 16;

  ws3.mergeCells('A3:H3');
  ws3.getCell('A3').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } };
  ws3.getRow(3).height = 5;

  const WF_COLS = [
    { header: t.exceptionId, key: 'exc_id', width: 14 },
    { header: t.exceptionTitle, key: 'exc_title', width: 34 },
    { header: t.step, key: 'step', width: 18 },
    { header: t.actionBy, key: 'actor', width: 24 },
    { header: t.role, key: 'role', width: 20 },
    { header: t.actionTaken, key: 'action', width: 18 },
    { header: t.commentNotes, key: 'notes', width: 42 },
    { header: t.date, key: 'date', width: 16 },
  ];
  ws3.columns = WF_COLS.map((c) => ({ key: c.key, width: c.width }));
  const hRowWF = ws3.getRow(4);
  WF_COLS.forEach((col, i) => navyHeader(hRowWF.getCell(i + 1), col.header));
  hRowWF.height = 22;

  const STEP_STYLE = {
    submission: { bg: 'FFDBEAFE', fg: 'FF1E40AF' },
    analyst: { bg: 'FFFEF3C7', fg: 'FF92400E' },
    manager_approved: { bg: 'FFD1FAE5', fg: 'FF065F46' },
    manager_rejected: { bg: 'FFFEE2E2', fg: 'FF991B1B' },
    expired: { bg: 'FFFDE8D0', fg: 'FFC2410C' },
  };

  data.forEach((exc) => {
    const st = effectiveStatus(exc);
    const steps = [
      {
        step: t.submission,
        actor: exc.submitted_by_name,
        role: t.riskOwner,
        action: t.submittedAction,
        notes: exc.justification || '—',
        date: fmtDate(exc.submitted_at, lang),
        styleKey: 'submission',
      },
      ...(exc.analyst_reviewed_by_name
        ? [
            {
              step: t.analystReview,
              actor: exc.analyst_reviewed_by_name,
              role: t.riskAnalyst,
              action: analystDecision(exc, lang),
              notes: exc.analyst_notes || '—',
              date: fmtDate(exc.analyst_reviewed_at, lang),
              styleKey: 'analyst',
            },
          ]
        : []),
      ...(exc.manager_decision_by_name
        ? [
            {
              step: t.managerDecision,
              actor: exc.manager_decision_by_name,
              role: t.grcManagerRole,
              action: st === 'approved' ? t.approved : st === 'rejected' ? t.rejected : t.decided,
              notes: exc.manager_notes || '—',
              date: fmtDate(exc.manager_decision_at, lang),
              styleKey: st === 'approved' ? 'manager_approved' : 'manager_rejected',
            },
          ]
        : []),
      ...(st === 'expired'
        ? [
            {
              step: t.expiry,
              actor: t.system,
              role: t.automatic,
              action: t.expired,
              notes: `${t.periodLapsed} ${exc.expiry_date || '—'}`,
              date: exc.expiry_date || '—',
              styleKey: 'expired',
            },
          ]
        : []),
    ];
    steps.forEach((s) => {
      const row = ws3.addRow({
        exc_id: exc.exception_id || '—',
        exc_title: exc.title || '—',
        step: s.step,
        actor: s.actor,
        role: s.role,
        action: s.action,
        notes: s.notes,
        date: s.date,
      });
      row.height = 18;
      const sty = STEP_STYLE[s.styleKey];
      row.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: sty.bg } };
        cell.font = { size: 9, name: 'Calibri' };
        cell.alignment = { vertical: 'middle', wrapText: false };
        hair(cell);
      });
      [3, 6].forEach((col) => {
        row.getCell(col).font = { bold: true, color: { argb: sty.fg }, size: 9, name: 'Calibri' };
      });
    });
  });
}
