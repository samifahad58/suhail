/**
 * reportPDF.js — PDF generation for risk assessment reports.
 * @module utils/risk-report/reportPDF
 */

import jsPDF from 'jspdf';
import { SEV, IMPACT_LABEL, DECISION_TEXT, TYPE_LABEL, trunc, todayStr } from './reportHelpers';

export function generatePDF(reportData, risksList) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Layout constants
  const ML = 18;
  const MR = 18;
  const MT = 24;
  const PW = 210;
  const PH = 297;
  const CW = PW - ML - MR;

  let y = MT;

  const drawFooter = () => {
    const pageNum = doc.getNumberOfPages();
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.25);
    doc.line(ML, PH - 12, PW - MR, PH - 12);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(140, 140, 140);
    doc.text('Suhail — Risk Assessment Report  |  Confidential', ML, PH - 8);
    doc.text(`Page ${pageNum}`, PW - MR, PH - 8, { align: 'right' });
  };

  const needSpace = (h) => {
    if (y + h > PH - 20) {
      drawFooter();
      doc.addPage();
      drawPageHeader();
      y = MT;
    }
  };

  const drawPageHeader = () => {
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, PW, 18, 'F');
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('Suhail', ML, 9);
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text('Cybersecurity Risk Management System', ML, 14);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('Risk Assessment Report', PW - MR, 9, { align: 'right' });
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(148, 163, 184);
    doc.text(`Date: ${reportData.assessmentDate || todayStr()}`, PW - MR, 14, { align: 'right' });
  };

  drawPageHeader();

  const sectionHead = (text) => {
    needSpace(12);
    doc.setFillColor(30, 58, 138);
    doc.rect(ML, y, CW, 7.5, 'F');
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(text, ML + 3, y + 5);
    y += 10;
  };

  const subHead = (text, bgRGB = [239, 246, 255]) => {
    needSpace(8);
    doc.setFillColor(...bgRGB);
    doc.rect(ML, y, CW, 6, 'F');
    doc.setDrawColor(210, 220, 240);
    doc.setLineWidth(0.2);
    doc.rect(ML, y, CW, 6, 'S');
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 50, 100);
    doc.text(text, ML + 3, y + 4.2);
    y += 6;
  };

  const bodyText = (text) => {
    const lines = doc.splitTextToSize(String(text || ''), CW);
    needSpace(lines.length * 5 + 3);
    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(50, 60, 70);
    doc.text(lines, ML, y);
    y += lines.length * 5 + 2;
  };

  const kvRow = (label, value, shaded = false, minH = 7) => {
    const col1 = 68;
    const col2 = CW - col1;
    const valStr = String(value ?? '—');
    const valLines = doc.splitTextToSize(valStr, col2 - 5);
    const h = Math.max(minH, valLines.length * 4.5 + 4);

    needSpace(h + 0.5);

    if (shaded) {
      doc.setFillColor(248, 250, 252);
      doc.rect(ML, y, CW, h, 'F');
    }
    doc.setDrawColor(215, 220, 225);
    doc.setLineWidth(0.2);
    doc.rect(ML, y, col1, h, 'S');
    doc.rect(ML + col1, y, col2, h, 'S');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(70, 80, 90);
    doc.text(label, ML + 3, y + h / 2, { baseline: 'middle' });

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(30, 35, 40);
    doc.text(valLines, ML + col1 + 3, y + 3.5);
    y += h;
  };

  const tHead = (headers, colWidths) => {
    needSpace(9);
    let cx = ML;
    doc.setFillColor(30, 58, 138);
    doc.rect(ML, y, CW, 8, 'F');
    headers.forEach((h, i) => {
      doc.setDrawColor(60, 80, 140);
      doc.setLineWidth(0.2);
      doc.rect(cx, y, colWidths[i], 8, 'S');
      doc.setFontSize(8);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text(String(h), cx + 2.5, y + 4.5, { baseline: 'middle' });
      cx += colWidths[i];
    });
    y += 8;
  };

  const tRow = (cells, colWidths, shaded = false, cellBgs = null) => {
    let maxLines = 1;
    cells.forEach((cell, i) => {
      const lines = doc.splitTextToSize(String(cell ?? '—'), colWidths[i] - 5);
      if (lines.length > maxLines) maxLines = lines.length;
    });
    const h = Math.max(7, maxLines * 4.5 + 4);

    needSpace(h + 0.5);

    let cx = ML;
    cells.forEach((cell, i) => {
      const bg = cellBgs?.[i];
      if (bg) {
        doc.setFillColor(...bg);
        doc.rect(cx, y, colWidths[i], h, 'F');
      } else if (shaded) {
        doc.setFillColor(248, 250, 252);
        doc.rect(cx, y, colWidths[i], h, 'F');
      }
      doc.setDrawColor(215, 220, 225);
      doc.setLineWidth(0.2);
      doc.rect(cx, y, colWidths[i], h, 'S');

      const lines = doc.splitTextToSize(String(cell ?? '—'), colWidths[i] - 5);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 35, 40);
      doc.text(lines, cx + 2.5, y + 3.5);
      cx += colWidths[i];
    });
    y += h;
  };

  // ── 1. Document Information ────────────────────────────────────────────────
  sectionHead('1. Document Information');
  [
    ['Document Name', `${TYPE_LABEL(reportData.assessmentType)} Risk Assessment Report`],
    ['Version No.', '1.0'],
    ['Creation Date', reportData.assessmentDate || todayStr()],
    ['Type of Risk Assessment', TYPE_LABEL(reportData.assessmentType)],
    ['Cyber Member Name', reportData.cyberMemberName || '—'],
    ['Application/Process Owner', reportData.assetOwner || '—'],
    ['Date', reportData.assessmentDate || todayStr()],
  ].forEach(([k, v], i) => kvRow(k, v, i % 2 === 0));

  y += 3;
  subHead('General Information', [243, 244, 246]);
  [
    ['Asset Owner Name', reportData.assetOwner || '—'],
    ['Asset Owner Email', '—'],
    ['Asset Department Name', reportData.assetDepartmentName || '—'],
    [
      'Description',
      `${TYPE_LABEL(reportData.assessmentType)} risk assessment conducted on ` +
        `${reportData.assessmentDate || todayStr()} by ${reportData.cyberMemberName || 'N/A'}. ` +
        `Covering assets under ${reportData.assetDepartmentName || 'the relevant department'}.`,
    ],
  ].forEach(([k, v], i) => kvRow(k, v, i % 2 === 0));

  y += 3;
  subHead('Approvals', [243, 244, 246]);
  const aw = [CW / 5, CW / 5, CW / 5, CW / 5, CW / 5];
  tHead(['Version', 'Created By', 'Reviewed By', 'Approved By', 'Approval Date'], aw);
  tRow(['1.0', reportData.cyberMemberName || '—', '', '', ''], aw);
  y += 6;

  // ── 2. Purpose ─────────────────────────────────────────────────────────────
  sectionHead('2. Purpose');
  bodyText(
    'The purpose of this document is to detail the risk assessment conducted for ' +
      `${reportData.assetOwner || 'the target asset/system'} to identify, evaluate, and respond ` +
      'to cybersecurity risks in accordance with NCA requirements.'
  );
  y += 2;

  // ── 3. Scope ───────────────────────────────────────────────────────────────
  sectionHead('3. Scope');
  bodyText(
    `This risk assessment covers the ${TYPE_LABEL(reportData.assessmentType).toLowerCase()} ` +
      `risks associated with assets under the responsibility of ` +
      `${reportData.assetDepartmentName || 'the relevant department'}. ` +
      'The assessment identifies threats, vulnerabilities, and evaluates both inherent ' +
      'and residual risk levels following NCA methodology.'
  );
  y += 2;

  // ── 4. Risk Summary ────────────────────────────────────────────────────────
  sectionHead('4. Overview — Risk Summary');
  const sw = [12, 82, 38, CW - 12 - 82 - 38];
  tHead(['#', 'Risk Name', 'Severity', 'Decision'], sw);
  risksList.forEach((r, i) => {
    const iScore = (Number(r.inherentImpact) || 3) * (Number(r.inherentLikelihood) || 3);
    const sev = SEV(iScore);
    tRow(
      [
        String(i + 1),
        trunc(r.riskScenario, 90),
        `(${iScore}) ${sev.label}`,
        DECISION_TEXT(r.riskDecision),
      ],
      sw,
      i % 2 === 0,
      [null, null, sev.pdfRgb, null]
    );
  });
  y += 5;

  // ── 5. Risk Identification ─────────────────────────────────────────────────
  sectionHead('5. Risk Identification');
  bodyText(
    'Risks were identified through structured workshops and interviews with process owners, ' +
      'review of existing controls, threat intelligence, and vulnerability assessments. ' +
      'Each risk is documented with its associated threat source and vulnerability.'
  );
  y += 2;

  // ── 6. Risk Evaluation & Response ─────────────────────────────────────────
  sectionHead('6. Risk Evaluation and Response');
  risksList.forEach((r, i) => {
    const iScore = (Number(r.inherentImpact) || 3) * (Number(r.inherentLikelihood) || 3);
    const rScore = (Number(r.residualImpact) || 2) * (Number(r.residualLikelihood) || 2);
    const iSev = SEV(iScore);
    const rSev = SEV(rScore);
    const hw = [CW / 2, CW / 2];

    needSpace(12);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(15, 23, 42);
    doc.text(`Risk ${i + 1} — ${trunc(r.riskScenario, 75)}`, ML, y);
    y += 6;

    kvRow('Risk Scenario', r.riskScenario, false, 8);
    kvRow('Vulnerability', r.vulnerability, true);
    kvRow('Threat', r.threat, false);

    subHead('Inherent Risk', [239, 246, 255]);
    tRow(
      [
        `Impact: (${r.inherentImpact}) ${IMPACT_LABEL(r.inherentImpact)}`,
        `Likelihood: (${r.inherentLikelihood}) ${IMPACT_LABEL(r.inherentLikelihood)}`,
      ],
      hw,
      true
    );
    kvRow('Risk Severity', `(${iScore}) ${iSev.label}`, false);
    kvRow('Current Controls', r.currentControls || 'No controls documented.', true, 8);

    subHead('Residual Risk', [240, 253, 244]);
    tRow(
      [
        `Impact: (${r.residualImpact}) ${IMPACT_LABEL(r.residualImpact)}`,
        `Likelihood: (${r.residualLikelihood}) ${IMPACT_LABEL(r.residualLikelihood)}`,
      ],
      hw,
      true
    );
    kvRow('Risk Severity', `(${rScore}) ${rSev.label}`, false);
    kvRow('Suggested Controls', r.suggestedControls || 'No controls suggested.', true, 8);
    kvRow(
      'Decision & Target Date',
      `${DECISION_TEXT(r.riskDecision)}. Target Date: ${r.targetDate || 'Not set'}.`,
      false
    );
    y += 5;
  });

  // ── 7. Supporting References ───────────────────────────────────────────────
  sectionHead('7. Supporting References');
  const rw = [50, 65, CW - 50 - 65];
  tHead(['Framework / Standard', 'Focus Area', 'Official Link'], rw);
  [
    ['NCA ECC', 'Cybersecurity controls and compliance', 'nca.gov.sa/ecc-en.pdf'],
    [
      'NIST SP 800-63B',
      'Authentication and access management',
      'pages.nist.gov/800-63-4/sp800-63b.html',
    ],
    ['ISO/IEC 27001:2022', 'Information security management', 'ISO standard'],
  ].forEach(([fw, fa, link], i) => tRow([fw, fa, link], rw, i % 2 === 0));

  drawFooter();
  doc.save(`Risk-Assessment-Report-${reportData.assessmentDate || todayStr()}.pdf`);
}
