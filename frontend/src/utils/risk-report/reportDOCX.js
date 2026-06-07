/**
 * reportDOCX.js — DOCX generation for risk assessment reports.
 * @module utils/risk-report/reportDOCX
 */

import {
  AlignmentType,
  BorderStyle,
  convertMillimetersToTwip,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import {
  SEV,
  IMPACT_LABEL,
  DECISION_TEXT,
  TYPE_LABEL,
  trunc,
  todayStr,
  downloadBlob,
} from './reportHelpers';

export async function generateDOCX(reportData, risksList) {
  const FULL_W = convertMillimetersToTwip(160);
  const COL1_W = convertMillimetersToTwip(55);
  const COL2_W = FULL_W - COL1_W;
  const HALF_W = FULL_W / 2;

  const CELL_BORDER = {
    top: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    bottom: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    left: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
    right: { style: BorderStyle.SINGLE, size: 4, color: 'CBD5E1' },
  };

  const cell = (
    text,
    {
      bold = false,
      bg = null,
      span = 1,
      width = null,
      size = 18,
      align = AlignmentType.LEFT,
      color = '1E293B',
    } = {}
  ) =>
    new TableCell({
      columnSpan: span,
      width: width ? { size: width, type: WidthType.DXA } : undefined,
      shading: bg ? { fill: bg, type: ShadingType.CLEAR, color: 'auto' } : undefined,
      borders: CELL_BORDER,
      margins: { top: 80, bottom: 80, left: 120, right: 120 },
      children: [
        new Paragraph({
          alignment: align,
          spacing: { after: 0 },
          children: [
            new TextRun({ text: String(text ?? '—'), bold, size, font: 'Calibri', color }),
          ],
        }),
      ],
    });

  const hdrCell = (text, spanVal = 1) =>
    cell(text, { bold: true, bg: '1E3A8A', color: 'FFFFFF', span: spanVal, size: 18 });

  const subCell = (text, spanVal = 2, bgHex = 'DBEAFE') =>
    cell(text, { bold: true, bg: bgHex, span: spanVal, size: 18, color: '1E3A8A' });

  const infoTable = (rows) =>
    new Table({
      width: { size: FULL_W, type: WidthType.DXA },
      rows: rows.map(
        ([label, value, shade], i) =>
          new TableRow({
            children: [
              cell(label, {
                bold: true,
                bg: shade ?? (i % 2 === 0 ? 'F8FAFC' : null),
                width: COL1_W,
              }),
              cell(value, { bg: shade ?? (i % 2 === 0 ? 'F8FAFC' : null), width: COL2_W }),
            ],
          })
      ),
    });

  const riskTable = (rows) => new Table({ width: { size: FULL_W, type: WidthType.DXA }, rows });

  const h1 = (text) =>
    new Paragraph({ text, heading: HeadingLevel.HEADING_1, spacing: { before: 320, after: 120 } });

  const h2 = (text) =>
    new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 80 } });

  const para = (text) =>
    new Paragraph({
      spacing: { after: 120 },
      children: [
        new TextRun({ text: String(text || ''), size: 18, font: 'Calibri', color: '374151' }),
      ],
    });

  const spacer = () => new Paragraph({ spacing: { after: 80 } });

  const children = [];

  // Title
  children.push(
    new Paragraph({
      children: [
        new TextRun({
          text: `${TYPE_LABEL(reportData.assessmentType)} Risk Assessment Report`,
          bold: true,
          size: 36,
          font: 'Calibri',
          color: '0F172A',
        }),
      ],
      spacing: { after: 80 },
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Prepared by: ${reportData.cyberMemberName || '—'}  |  Date: ${reportData.assessmentDate || todayStr()}  |  Suhail Platform`,
          size: 16,
          font: 'Calibri',
          color: '64748B',
        }),
      ],
      spacing: { after: 200 },
    })
  );

  // ── 1. Document Information ────────────────────────────────────────────────
  children.push(h1('1. Document Information'));
  children.push(
    infoTable([
      ['Document Name', `${TYPE_LABEL(reportData.assessmentType)} Risk Assessment Report`],
      ['Version No.', '1.0'],
      ['Creation Date', reportData.assessmentDate || todayStr()],
      ['Type of Risk Assessment', TYPE_LABEL(reportData.assessmentType)],
      ['Cyber Member Name', reportData.cyberMemberName || '—'],
      ['Application/Process Owner', reportData.assetOwner || '—'],
      ['Date', reportData.assessmentDate || todayStr()],
    ])
  );

  children.push(spacer());
  children.push(h2('General Information'));
  children.push(
    infoTable([
      ['Asset Owner Name', reportData.assetOwner || '—'],
      ['Asset Owner Email', '—'],
      ['Asset Department Name', reportData.assetDepartmentName || '—'],
      [
        'Description',
        `${TYPE_LABEL(reportData.assessmentType)} risk assessment conducted on ` +
          `${reportData.assessmentDate || todayStr()} by ${reportData.cyberMemberName || 'N/A'}. ` +
          `Covering assets under ${reportData.assetDepartmentName || 'the relevant department'}.`,
      ],
    ])
  );

  children.push(spacer());
  children.push(h2('Approvals'));
  children.push(
    new Table({
      width: { size: FULL_W, type: WidthType.DXA },
      rows: [
        new TableRow({
          children: ['Version', 'Created By', 'Reviewed By', 'Approved By', 'Approval Date'].map(
            (h) => hdrCell(h)
          ),
        }),
        new TableRow({
          children: ['1.0', reportData.cyberMemberName || '—', '', '', ''].map((v) => cell(v)),
        }),
      ],
    })
  );
  children.push(spacer());

  // ── 2. Purpose ─────────────────────────────────────────────────────────────
  children.push(h1('2. Purpose'));
  children.push(
    para(
      'The purpose of this document is to detail the risk assessment conducted for ' +
        `${reportData.assetOwner || 'the target asset/system'} to identify, evaluate, and respond ` +
        'to cybersecurity risks in accordance with NCA requirements.'
    )
  );

  // ── 3. Scope ───────────────────────────────────────────────────────────────
  children.push(h1('3. Scope'));
  children.push(
    para(
      `This risk assessment covers the ${TYPE_LABEL(reportData.assessmentType).toLowerCase()} risks ` +
        `associated with assets under ${reportData.assetDepartmentName || 'the relevant department'}. ` +
        'The assessment identifies threats, vulnerabilities, and evaluates both inherent and residual ' +
        'risk levels following NCA methodology.'
    )
  );

  // ── 4. Risk Summary ────────────────────────────────────────────────────────
  children.push(h1('4. Overview — Risk Summary'));
  children.push(
    new Table({
      width: { size: FULL_W, type: WidthType.DXA },
      rows: [
        new TableRow({
          children: ['#', 'Risk Name', 'Severity', 'Decision'].map((h) => hdrCell(h)),
        }),
        ...risksList.map((r, i) => {
          const iScore = (Number(r.inherentImpact) || 3) * (Number(r.inherentLikelihood) || 3);
          const sev = SEV(iScore);
          return new TableRow({
            children: [
              cell(String(i + 1), { bg: i % 2 === 0 ? 'F8FAFC' : null }),
              cell(trunc(r.riskScenario, 100), { bg: i % 2 === 0 ? 'F8FAFC' : null }),
              cell(`(${iScore}) ${sev.label}`, { bg: sev.hex }),
              cell(DECISION_TEXT(r.riskDecision), { bg: i % 2 === 0 ? 'F8FAFC' : null }),
            ],
          });
        }),
      ],
    })
  );
  children.push(spacer());

  // ── 5. Risk Identification ─────────────────────────────────────────────────
  children.push(h1('5. Risk Identification'));
  children.push(
    para(
      'Risks were identified through structured workshops and interviews with process owners, ' +
        'review of existing controls, threat intelligence, and vulnerability assessments. ' +
        'Each risk is documented with its associated threat source and vulnerability.'
    )
  );

  // ── 6. Risk Evaluation & Response ─────────────────────────────────────────
  children.push(h1('6. Risk Evaluation and Response'));
  risksList.forEach((r, i) => {
    const iScore = (Number(r.inherentImpact) || 3) * (Number(r.inherentLikelihood) || 3);
    const rScore = (Number(r.residualImpact) || 2) * (Number(r.residualLikelihood) || 2);
    const iSev = SEV(iScore);
    const rSev = SEV(rScore);

    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: `Risk ${i + 1} — ${trunc(r.riskScenario, 80)}`,
            bold: true,
            size: 20,
            font: 'Calibri',
            color: '0F172A',
          }),
        ],
        spacing: { before: 200, after: 80 },
      })
    );

    children.push(
      riskTable([
        new TableRow({
          children: [
            cell('Risk Scenario:', { bold: true, width: COL1_W, bg: 'F1F5F9' }),
            cell(r.riskScenario, { width: COL2_W }),
          ],
        }),
        new TableRow({
          children: [
            cell('Vulnerability:', { bold: true, width: COL1_W, bg: 'F8FAFC' }),
            cell(r.vulnerability, { width: COL2_W, bg: 'F8FAFC' }),
          ],
        }),
        new TableRow({
          children: [
            cell('Threat:', { bold: true, width: COL1_W }),
            cell(r.threat, { width: COL2_W }),
          ],
        }),
        new TableRow({ children: [subCell('Inherent Risk', 2, 'DBEAFE')] }),
        new TableRow({
          children: [
            cell(`Impact: (${r.inherentImpact}) ${IMPACT_LABEL(r.inherentImpact)}`, {
              bg: 'F8FAFC',
            }),
            cell(`Likelihood: (${r.inherentLikelihood}) ${IMPACT_LABEL(r.inherentLikelihood)}`, {
              bg: 'F8FAFC',
            }),
          ],
        }),
        new TableRow({
          children: [
            cell('Risk Severity:', { bold: true, width: COL1_W }),
            cell(`(${iScore}) ${iSev.label}`, { bg: iSev.hex, width: COL2_W }),
          ],
        }),
        new TableRow({ children: [subCell('Current Controls', 2, 'F1F5F9')] }),
        new TableRow({
          children: [cell(r.currentControls || 'No controls documented.', { span: 2 })],
        }),
        new TableRow({ children: [subCell('Residual Risk', 2, 'DCFCE7')] }),
        new TableRow({
          children: [
            cell(`Impact: (${r.residualImpact}) ${IMPACT_LABEL(r.residualImpact)}`, {
              bg: 'F8FAFC',
            }),
            cell(`Likelihood: (${r.residualLikelihood}) ${IMPACT_LABEL(r.residualLikelihood)}`, {
              bg: 'F8FAFC',
            }),
          ],
        }),
        new TableRow({
          children: [
            cell('Risk Severity:', { bold: true, width: COL1_W }),
            cell(`(${rScore}) ${rSev.label}`, { bg: rSev.hex, width: COL2_W }),
          ],
        }),
        new TableRow({ children: [subCell('Suggested Controls', 2, 'F1F5F9')] }),
        new TableRow({
          children: [cell(r.suggestedControls || 'No controls suggested.', { span: 2 })],
        }),
        new TableRow({ children: [subCell('Risk Decision and Target Date', 2, 'FFF7ED')] }),
        new TableRow({
          children: [
            cell(`${DECISION_TEXT(r.riskDecision)}. Target Date: ${r.targetDate || 'Not set'}.`, {
              span: 2,
            }),
          ],
        }),
      ])
    );
    children.push(spacer());
  });

  // ── 7. Supporting References ───────────────────────────────────────────────
  children.push(h1('7. Supporting References'));
  children.push(
    new Table({
      width: { size: FULL_W, type: WidthType.DXA },
      rows: [
        new TableRow({
          children: ['Framework / Standard', 'Focus Area', 'Official Link'].map((h) => hdrCell(h)),
        }),
        ...[
          ['NCA ECC', 'Cybersecurity controls and compliance', 'nca.gov.sa/ecc-en.pdf'],
          [
            'NIST SP 800-63B',
            'Authentication and access management',
            'pages.nist.gov/800-63-4/sp800-63b.html',
          ],
          ['ISO/IEC 27001:2022', 'Information security management', 'ISO standard'],
        ].map(
          ([fw, fa, link], i) =>
            new TableRow({
              children: [fw, fa, link].map((v) => cell(v, { bg: i % 2 === 0 ? 'F8FAFC' : null })),
            })
        ),
      ],
    })
  );

  // HALF_W is used to calculate cell widths in some callers — keep the reference alive
  void HALF_W;

  const document = new Document({
    styles: {
      paragraphStyles: [
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 24, bold: true, color: '0F172A', font: 'Calibri' },
          paragraph: { spacing: { before: 320, after: 120 } },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 20, bold: true, color: '1E3A8A', font: 'Calibri' },
          paragraph: { spacing: { before: 200, after: 80 } },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertMillimetersToTwip(20),
              bottom: convertMillimetersToTwip(20),
              left: convertMillimetersToTwip(25),
              right: convertMillimetersToTwip(25),
            },
            size: {
              width: convertMillimetersToTwip(210),
              height: convertMillimetersToTwip(297),
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(document);
  downloadBlob(blob, `Risk-Assessment-Report-${reportData.assessmentDate || todayStr()}.docx`);
}
