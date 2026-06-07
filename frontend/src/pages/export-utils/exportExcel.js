/**
 * export-utils/exportExcel.js
 * Three-sheet ExcelJS workbook export for Risk Exceptions.
 * Sheets: Exceptions Register | Statistics & Analysis | Workflow Details
 */

import {
  tx,
  fmtDate,
  fmtDateTime,
  riskLevelLabel,
  riskLevelKey,
  analystDecision,
  statusLabel,
  effectiveStatus,
  stripB64,
} from './common.js';
import {
  drawPieCanvas,
  drawBarCanvas,
  drawGroupedBarCanvas,
  drawLineCanvas,
  buildMonthlyData,
} from './charts.js';
import { buildWorkflowSheet } from './excelSheet3.js';

export async function exportToExcel(
  data,
  stats,
  orgName,
  userName = '',
  scopeLabel = 'All Exceptions',
  lang = 'en'
) {
  const t = tx(lang);
  const ExcelJS = (await import('exceljs')).default;
  const now = new Date();
  const ts = now.toISOString().slice(0, 10);
  const wb = new ExcelJS.Workbook();
  wb.creator = orgName || 'سهيل';
  wb.created = now;
  wb.modified = now;

  const NAVY = 'FF1E3A5F';
  const NAVY2 = 'FF243B55';
  const NAVY3 = 'FF1A3251';
  const GOLD = 'FFCA8A04';
  const WHITE = 'FFFFFFFF';
  const LIGHT = 'FFF8FAFC';
  const isRtl = lang === 'ar';

  const STATUS_STYLE = {
    approved: { bg: 'FFD1FAE5', fg: 'FF065F46' },
    rejected: { bg: 'FFFEE2E2', fg: 'FF991B1B' },
    pending_analyst: { bg: 'FFFEF3C7', fg: 'FF92400E' },
    pending_manager: { bg: 'FFDBEAFE', fg: 'FF1E40AF' },
    resolved: { bg: 'FFF1F5F9', fg: 'FF475569' },
    expired: { bg: 'FFFDE8D0', fg: 'FFC2410C' },
  };
  const LEVEL_STYLE = {
    Critical: { bg: 'FFFEE2E2', fg: 'FF991B1B' },
    High: { bg: 'FFFEF3C7', fg: 'FF92400E' },
    Medium: { bg: 'FFECFCCB', fg: 'FF3F6212' },
    Low: { bg: 'FFF0FDF4', fg: 'FF166534' },
  };

  function hair(cell) {
    cell.border = {
      top: { style: 'hair' },
      left: { style: 'hair' },
      bottom: { style: 'hair' },
      right: { style: 'hair' },
    };
  }
  function thin(cell) {
    cell.border = {
      top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
    };
  }
  function navyHeader(cell, text) {
    cell.value = text;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: WHITE }, size: 10, name: 'Calibri' };
    cell.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
    thin(cell);
  }
  function sectionTitle(cell, text) {
    cell.value = text;
    cell.font = { bold: true, size: 12, color: { argb: NAVY }, name: 'Calibri' };
    cell.alignment = { vertical: 'middle' };
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SHEET 1
  // ══════════════════════════════════════════════════════════════════════════
  const ws1 = wb.addWorksheet(t.sheet1, {
    views: [{ state: 'frozen', ySplit: 5, rightToLeft: isRtl }],
    properties: { tabColor: { argb: NAVY } },
  });

  const NUM_COLS = 16;

  ws1.mergeCells(1, 1, 1, NUM_COLS);
  const r1 = ws1.getCell('A1');
  r1.value = t.registerTitle;
  r1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  r1.font = { bold: true, color: { argb: WHITE }, size: 16, name: 'Calibri' };
  r1.alignment = {
    horizontal: 'center',
    vertical: 'middle',
    readingOrder: isRtl ? 'rightToLeft' : 'leftToRight',
  };
  ws1.getRow(1).height = 38;

  ws1.mergeCells(2, 1, 2, NUM_COLS);
  const r2 = ws1.getCell('A2');
  r2.value = orgName || 'سهيل';
  r2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY3 } };
  r2.font = { color: { argb: WHITE }, size: 11, name: 'Calibri' };
  r2.alignment = { horizontal: 'center', vertical: 'middle' };
  ws1.getRow(2).height = 22;

  ws1.mergeCells(3, 1, 3, NUM_COLS);
  const r3 = ws1.getCell('A3');
  r3.value = `${t.generated}: ${fmtDateTime(now, lang)}  |  ${t.by}: ${userName || '—'}  |  ${t.records}: ${data.length}  |  ${t.scope}: ${scopeLabel}`;
  r3.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY2 } };
  r3.font = { italic: true, color: { argb: 'FFCBD5E1' }, size: 9, name: 'Calibri' };
  r3.alignment = { horizontal: 'center', vertical: 'middle' };
  ws1.getRow(3).height = 17;

  ws1.mergeCells(4, 1, 4, NUM_COLS);
  ws1.getCell('A4').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: GOLD } };
  ws1.getRow(4).height = 5;

  const COL_DEFS = [
    { header: t.exceptionId, key: 'exc_id', width: 14 },
    { header: t.riskId, key: 'risk_id', width: 14 },
    { header: t.riskTitle, key: 'risk_title', width: 36 },
    { header: t.riskLevel, key: 'risk_level', width: 13 },
    { header: t.exceptionTitle, key: 'title', width: 36 },
    { header: t.priority, key: 'priority', width: 13 },
    { header: t.status, key: 'status', width: 19 },
    { header: t.requestedBy, key: 'submitted_by', width: 22 },
    { header: t.requestDate, key: 'submitted_at', width: 16 },
    { header: t.analystName, key: 'analyst_name', width: 22 },
    { header: t.analystDecisionCol, key: 'analyst_dec', width: 18 },
    { header: t.analystDate, key: 'analyst_date', width: 16 },
    { header: t.grcManager, key: 'manager_name', width: 22 },
    { header: t.grcDecision, key: 'manager_dec', width: 16 },
    { header: t.grcDate, key: 'manager_date', width: 16 },
    { header: t.expiryDate, key: 'expiry', width: 14 },
  ];
  ws1.columns = COL_DEFS.map((c) => ({ key: c.key, width: c.width }));

  const hRow = ws1.getRow(5);
  COL_DEFS.forEach((col, i) => navyHeader(hRow.getCell(i + 1), col.header));
  hRow.height = 24;

  data.forEach((exc, i) => {
    const st = effectiveStatus(exc);
    const lvl = riskLevelLabel(exc, lang);
    const lvlKey = riskLevelKey(exc);
    const row = ws1.addRow({
      exc_id: exc.exception_id || '—',
      risk_id: exc.risk_unique_id || '—',
      risk_title: exc.risk_title || '—',
      risk_level: lvl,
      title: exc.title || '—',
      priority: lvl,
      status: statusLabel(st, lang),
      submitted_by: exc.submitted_by_name || '—',
      submitted_at: fmtDate(exc.submitted_at, lang),
      analyst_name: exc.analyst_reviewed_by_name || '—',
      analyst_dec: analystDecision(exc, lang),
      analyst_date: fmtDate(exc.analyst_reviewed_at, lang),
      manager_name: exc.manager_decision_by_name || '—',
      manager_dec: st === 'approved' ? t.approved : st === 'rejected' ? t.rejected : '—',
      manager_date: fmtDate(exc.manager_decision_at, lang),
      expiry: exc.expiry_date || '—',
    });
    row.height = 17;
    const stSty = STATUS_STYLE[st];
    const lvlSty = LEVEL_STYLE[lvlKey];
    row.eachCell((cell, col) => {
      if (col === 7 && stSty) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: stSty.bg } };
        cell.font = { bold: true, color: { argb: stSty.fg }, size: 9, name: 'Calibri' };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else if ((col === 4 || col === 6) && lvlSty) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: lvlSty.bg } };
        cell.font = { bold: true, color: { argb: lvlSty.fg }, size: 9, name: 'Calibri' };
        cell.alignment = { horizontal: 'center', vertical: 'middle' };
      } else {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: i % 2 === 0 ? 'FFFFFFFF' : LIGHT },
        };
        cell.font = { size: 9, name: 'Calibri' };
        cell.alignment = { vertical: 'middle' };
      }
      hair(cell);
    });
  });

  // ══════════════════════════════════════════════════════════════════════════
  // SHEET 2
  // ══════════════════════════════════════════════════════════════════════════
  const ws2 = wb.addWorksheet(t.sheet2, {
    properties: { tabColor: { argb: GOLD } },
    views: [{ rightToLeft: isRtl }],
  });

  ws2.getColumn(1).width = 2;
  ws2.getColumn(2).width = 28;
  ws2.getColumn(3).width = 14;
  ws2.getColumn(4).width = 30;
  ws2.getColumn(5).width = 2;
  for (let c = 7; c <= 22; c++) ws2.getColumn(c).width = 11;

  function ws2ColHdr(cell, text) {
    cell.value = text;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
    cell.font = { bold: true, color: { argb: WHITE }, size: 9, name: 'Calibri' };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    thin(cell);
  }
  function ws2DataCell(cell, value, isBold, bgArgb) {
    cell.value = value;
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
    cell.font = { bold: isBold, size: 9, name: 'Calibri' };
    cell.alignment = { vertical: 'middle' };
    hair(cell);
  }

  ws2.mergeCells('A1:D1');
  const ws2title = ws2.getCell('A1');
  ws2title.value = `${orgName} — ${t.statsReportTitle}`;
  ws2title.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } };
  ws2title.font = { bold: true, color: { argb: WHITE }, size: 14, name: 'Calibri' };
  ws2title.alignment = {
    horizontal: 'center',
    vertical: 'middle',
    readingOrder: isRtl ? 'rightToLeft' : 'leftToRight',
  };
  ws2.getRow(1).height = 34;

  ws2.mergeCells('A2:D2');
  const ws2sub = ws2.getCell('A2');
  ws2sub.value = `${t.generated}: ${fmtDateTime(now, lang)} — ${data.length} ${t.records.toLowerCase()} — ${t.scope}: ${scopeLabel}`;
  ws2sub.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY2 } };
  ws2sub.font = { italic: true, color: { argb: 'FFCBD5E1' }, size: 8, name: 'Calibri' };
  ws2sub.alignment = { horizontal: 'center', vertical: 'middle' };
  ws2.getRow(2).height = 15;

  ws2.getRow(4).height = 20;
  ws2.mergeCells('B4:D4');
  sectionTitle(ws2.getCell('B4'), t.kpiSectionTitle);

  ws2.getRow(5).height = 19;
  [t.metric, t.value, t.description].forEach((h, i) =>
    ws2ColHdr(ws2.getCell(`${['B', 'C', 'D'][i]}5`), h)
  );

  const approved = data.filter((e) => e.status === 'approved' && !e.is_expired).length;
  const rejected = data.filter((e) => e.status === 'rejected').length;
  const pending = data.filter((e) =>
    ['pending_analyst', 'pending_manager'].includes(e.status)
  ).length;
  const expired = data.filter((e) => e.status === 'expired' || e.is_expired).length;
  const resolved = data.filter((e) => e.status === 'resolved').length;
  const decided = approved + rejected;
  const approvalRate = decided > 0 ? Math.round((approved / decided) * 100) : 0;

  const kpis = [
    [t.totalExceptions, data.length, t.descAllRecords],
    [t.approvedActive, approved, t.descApproved],
    [t.rejectedKpi, rejected, t.descRejected],
    [t.pendingReview, pending, t.descPending],
    [t.resolvedByAnalyst, resolved, t.descResolved],
    [t.expiredKpi, expired, t.descExpired],
    [t.approvalRate, `${approvalRate}%`, t.descApprovalRate],
    [
      t.avgResolution,
      stats?.avg_resolution_days != null
        ? `${Number(stats.avg_resolution_days).toFixed(1)} ${t.days}`
        : '—',
      t.descAvgRes,
    ],
    [t.expiringSoon, stats?.expiring_soon_count ?? '—', t.descExpiringSoon],
  ];
  kpis.forEach(([metric, value, desc], i) => {
    const rn = 6 + i;
    const bg = i % 2 === 0 ? 'FFF8FAFC' : 'FFFFFFFF';
    ws2.getRow(rn).height = 17;
    ws2DataCell(ws2.getCell(`B${rn}`), metric, true, bg);
    const vCell = ws2.getCell(`C${rn}`);
    vCell.value = value;
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
    vCell.font = { bold: true, size: 11, color: { argb: NAVY }, name: 'Calibri' };
    vCell.alignment = { horizontal: 'center', vertical: 'middle' };
    hair(vCell);
    ws2DataCell(ws2.getCell(`D${rn}`), desc, false, bg);
  });

  ws2.getRow(17).height = 20;
  ws2.mergeCells('B17:D17');
  sectionTitle(ws2.getCell('B17'), t.statusDistribution);
  ws2.getRow(18).height = 19;
  [t.status, t.count, t.percentOfTotal].forEach((h, i) =>
    ws2ColHdr(ws2.getCell(`${['B', 'C', 'D'][i]}18`), h)
  );

  const statusDist = [
    { label: t.approved, statusKey: 'approved', val: approved, argb: 'FFD1FAE5' },
    { label: t.rejected, statusKey: 'rejected', val: rejected, argb: 'FFFEE2E2' },
    {
      label: t.pendingAnalyst,
      statusKey: 'pending_analyst',
      val: data.filter((e) => e.status === 'pending_analyst').length,
      argb: 'FFFEF3C7',
    },
    {
      label: t.pendingManager,
      statusKey: 'pending_manager',
      val: data.filter((e) => e.status === 'pending_manager').length,
      argb: 'FFDBEAFE',
    },
    { label: t.resolved, statusKey: 'resolved', val: resolved, argb: 'FFF1F5F9' },
    { label: t.expired, statusKey: 'expired', val: expired, argb: 'FFFDE8D0' },
  ];
  statusDist.forEach(({ label, val, argb }, i) => {
    const rn = 19 + i;
    ws2.getRow(rn).height = 17;
    const pct = data.length > 0 ? Math.round((val / data.length) * 100) : 0;
    ws2DataCell(ws2.getCell(`B${rn}`), label, false, argb);
    ['C', 'D'].forEach((col, ci) => {
      const cell = ws2.getCell(`${col}${rn}`);
      cell.value = ci === 0 ? val : `${pct}%`;
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
      cell.font = { bold: true, size: 9, name: 'Calibri' };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      hair(cell);
    });
  });

  const monthly = buildMonthlyData(data, lang);
  ws2.getRow(27).height = 20;
  ws2.mergeCells('B27:D27');
  sectionTitle(ws2.getCell('B27'), t.monthlyTrend);
  ws2.getRow(28).height = 19;
  [t.month, t.submitted, t.approved, t.rejected].forEach((h, i) =>
    ws2ColHdr(ws2.getCell(`${['B', 'C', 'D', 'E'][i]}28`), h)
  );
  ws2.getColumn(5).width = 14;

  monthly.forEach((m, i) => {
    const rn = 29 + i;
    ws2.getRow(rn).height = 17;
    const bg = i % 2 === 0 ? 'FFF8FAFC' : 'FFFFFFFF';
    ws2DataCell(ws2.getCell(`B${rn}`), m.label, false, bg);
    ['C', 'D', 'E'].forEach((col, ci) => {
      const cell = ws2.getCell(`${col}${rn}`);
      cell.value = [m.submitted, m.approved, m.rejected][ci];
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.font = { bold: true, size: 9, name: 'Calibri' };
      cell.alignment = { horizontal: 'center', vertical: 'middle' };
      hair(cell);
    });
  });

  const lvlStart = 29 + monthly.length + 2;
  ws2.getRow(lvlStart).height = 20;
  ws2.mergeCells(`B${lvlStart}:D${lvlStart}`);
  sectionTitle(ws2.getCell(`B${lvlStart}`), t.riskLevelDist);
  ws2.getRow(lvlStart + 1).height = 19;
  [t.riskLevel, t.count].forEach((h, i) =>
    ws2ColHdr(ws2.getCell(`${['B', 'C'][i]}${lvlStart + 1}`), h)
  );

  const lvlCfg = [
    {
      key: 'Critical',
      label: t.critical,
      argb: 'FFFEE2E2',
      flt: (e) => Number(e.risk_inherent_score || 0) >= 16,
    },
    {
      key: 'High',
      label: t.high,
      argb: 'FFFEF3C7',
      flt: (e) => {
        const s = Number(e.risk_inherent_score || 0);
        return s >= 10 && s < 16;
      },
    },
    {
      key: 'Medium',
      label: t.medium,
      argb: 'FFECFCCB',
      flt: (e) => {
        const s = Number(e.risk_inherent_score || 0);
        return s >= 5 && s < 10;
      },
    },
    {
      key: 'Low',
      label: t.low,
      argb: 'FFF0FDF4',
      flt: (e) => Number(e.risk_inherent_score || 0) > 0 && Number(e.risk_inherent_score || 0) < 5,
    },
  ];
  lvlCfg.forEach(({ label, argb, flt }, i) => {
    const rn = lvlStart + 2 + i;
    const cnt = data.filter(flt).length;
    ws2.getRow(rn).height = 17;
    ws2DataCell(ws2.getCell(`B${rn}`), label, false, argb);
    const vCell = ws2.getCell(`C${rn}`);
    vCell.value = cnt;
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb } };
    vCell.font = { bold: true, size: 9, name: 'Calibri' };
    vCell.alignment = { horizontal: 'center', vertical: 'middle' };
    hair(vCell);
  });

  // Ensure enough rows exist so images render in Excel
  const minRows = 80;
  for (let r = ws2.rowCount + 1; r <= minRows; r++) ws2.getRow(r).height = 15;

  // ── Embedded chart images (br mode) ──
  const pieSlices = statusDist
    .filter((s) => s.val > 0)
    .map((s) => ({
      value: s.val,
      color:
        {
          approved: '#22c55e',
          rejected: '#ef4444',
          pending_analyst: '#f59e0b',
          pending_manager: '#3b82f6',
          resolved: '#94a3b8',
          expired: '#dc2626',
        }[s.statusKey] || '#94a3b8',
    }));

  if (pieSlices.length > 0) {
    const pieId = wb.addImage({
      base64: stripB64(drawPieCanvas(pieSlices, 300, 300)),
      extension: 'png',
    });
    ws2.addImage(pieId, { tl: { col: 6, row: 3 }, br: { col: 12, row: 21 }, editAs: 'oneCell' });
  }

  const lvlLabels = lvlCfg.map((l) => l.label);
  const lvlValues = lvlCfg.map((l) => data.filter(l.flt).length);
  const lvlColors = ['#dc2626', '#f97316', '#eab308', '#22c55e'];
  if (lvlValues.some((v) => v > 0)) {
    const barId = wb.addImage({
      base64: stripB64(drawBarCanvas(lvlLabels, lvlValues, lvlColors, 360, 210)),
      extension: 'png',
    });
    ws2.addImage(barId, { tl: { col: 6, row: 23 }, br: { col: 14, row: 37 }, editAs: 'oneCell' });
  }

  if (monthly.length >= 2) {
    const grpId = wb.addImage({
      base64: stripB64(
        drawGroupedBarCanvas(
          monthly.map((m) => m.label),
          monthly.map((m) => m.approved),
          monthly.map((m) => m.rejected),
          '#22c55e',
          '#ef4444',
          lang,
          440,
          210
        )
      ),
      extension: 'png',
    });
    ws2.addImage(grpId, { tl: { col: 6, row: 39 }, br: { col: 16, row: 53 }, editAs: 'oneCell' });

    const lineId = wb.addImage({
      base64: stripB64(
        drawLineCanvas(
          monthly.map((m) => m.label),
          monthly.map((m) => m.submitted),
          460,
          210
        )
      ),
      extension: 'png',
    });
    ws2.addImage(lineId, { tl: { col: 6, row: 55 }, br: { col: 17, row: 69 }, editAs: 'oneCell' });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // SHEET 3 — delegated to excelSheet3.js
  // ══════════════════════════════════════════════════════════════════════════
  buildWorkflowSheet(wb, data, orgName, now, lang, {
    NAVY,
    NAVY2,
    GOLD,
    WHITE,
    hair,
    navyHeader,
    fmtDateTime,
  });

  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Risk_Exceptions_${ts}.xlsx`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
