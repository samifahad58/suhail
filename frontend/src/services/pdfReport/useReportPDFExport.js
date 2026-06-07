import { useCallback, useState } from 'react';

/**
 * Hook that turns an offscreen-rendered <ReportShell> into a multi-page
 * A4 PDF using html-to-image (Phase 0) + jsPDF.
 *
 * Usage in a page:
 *
 *   const reportRef = useRef(null);
 *   const { exportPDF, isExporting } = useReportPDFExport();
 *
 *   <button onClick={() => exportPDF(reportRef.current, { fileName })}>
 *   <div style={{ position: 'fixed', left: -9999, top: 0 }}>
 *     <ReportShell ref={reportRef} cover={...}>...</ReportShell>
 *   </div>
 *
 * Slicing approach:
 *   1. Snapshot the whole shell into one tall canvas via html-to-image
 *      (Phase-0 oklch-safe path).
 *   2. Before snapshotting, walk the shell DOM and record the Y offset of
 *      every block-level break point: anything tagged with
 *      `data-pdf-break` (section components do this by default) plus the
 *      bottom of the cover (`data-pdf-cover`). These are converted from
 *      DOM pixels to A4 mm.
 *   3. For each output page, take the LARGEST break point that falls
 *      within (drawnSoFar, drawnSoFar + usableHmm]. If none exists (e.g.
 *      a giant table runs longer than one page), fall back to a
 *      geometric cut. The last page always takes whatever remains, so
 *      content never spills past document end.
 *   4. Post-pass: stamp navy footer bar + "Page i / N" + timestamp on
 *      every page via jsPDF.text. jsPDF's bundled Helvetica cannot
 *      render Arabic, so any non-ASCII characters in `orgName` /
 *      `confidentialLabel` are replaced with a Latin fallback to avoid
 *      mojibake (the bitmap part of the page renders Arabic correctly
 *      via the browser; only the stamped footer is Latin-only).
 */

const LATIN_ORG_FALLBACK = 'Suhail';
const LATIN_CONFIDENTIAL_FALLBACK = 'CONFIDENTIAL';

/**
 * jsPDF's built-in Helvetica is WinAnsi only — anything outside U+0020..U+007E
 * (plus a few extended Latin code points) garbles to mojibake. Detect
 * non-ASCII strings and substitute a Latin fallback to keep the footer
 * legible. The bitmap pages above the footer keep their Arabic text since
 * they're rendered by the browser, not jsPDF.
 */
function toAsciiSafe(text, fallback) {
  if (typeof text !== 'string') return fallback;
  return /^[\x20-\x7E]*$/.test(text) ? text : fallback;
}

/**
 * Collect break points (Y offsets in source DOM pixels + kind tag) for
 * every preferred page-break boundary inside the shell. Includes:
 *   - the bottom of the cover (data-pdf-cover) — always force a break here
 *   - the top of every section component (data-pdf-break[="kind"])
 *
 * `kind` defaults to "block". SectionHeader uses kind="header" so the
 * slicer can snap back to avoid orphaning a heading at the bottom of a
 * page (see keep-with-next logic in the slicing loop below).
 *
 * Returns objects { y, kind } in ascending Y order, with a final
 * { y: rect.height, kind: 'end' } sentinel.
 */
function collectBreakPointsPx(element) {
  const rect = element.getBoundingClientRect();
  const raw = [];

  const cover = element.querySelector('[data-pdf-cover]');
  if (cover) {
    raw.push({
      y: cover.getBoundingClientRect().bottom - rect.top,
      kind: 'cover-end',
    });
  }

  for (const el of element.querySelectorAll('[data-pdf-break]')) {
    raw.push({
      // Break BEFORE the element (so it starts a new page if needed).
      y: el.getBoundingClientRect().top - rect.top,
      kind: el.getAttribute('data-pdf-break') || 'block',
    });
  }

  raw.sort((a, b) => a.y - b.y);

  // Dedupe close-together breaks. When two breaks land within 0.5 px of
  // each other we keep the more specific kind (header > block > end).
  const KIND_RANK = { header: 3, 'cover-end': 2, block: 1, end: 0 };
  const dedup = [];
  for (const b of raw) {
    if (dedup.length && Math.abs(dedup[dedup.length - 1].y - b.y) < 0.5) {
      const prev = dedup[dedup.length - 1];
      if ((KIND_RANK[b.kind] || 0) > (KIND_RANK[prev.kind] || 0)) {
        dedup[dedup.length - 1] = b;
      }
      continue;
    }
    dedup.push(b);
  }
  dedup.push({ y: rect.height, kind: 'end' });
  return dedup;
}

export function useReportPDFExport() {
  const [isExporting, setIsExporting] = useState(false);

  const exportPDF = useCallback(async (element, options = {}) => {
    if (!element) {
      throw new Error('useReportPDFExport: element ref is null');
    }
    const {
      fileName = `report-${new Date().toISOString().slice(0, 10)}.pdf`,
      orgName = 'Suhail',
      confidentialLabel = 'CONFIDENTIAL',
      pixelRatio = 2,
    } = options;

    setIsExporting(true);
    try {
      const [{ toCanvas }, { default: jsPDF }] = await Promise.all([
        import('html-to-image'),
        import('jspdf'),
      ]);

      // Read break points BEFORE rasterising — we need the live DOM.
      const sourceWidthPx = element.getBoundingClientRect().width;
      const breakPointsPx = collectBreakPointsPx(element);

      // Single tall canvas — html-to-image renders via SVG foreignObject
      // so Tailwind v4 oklch() colours rasterise cleanly (Phase 0 fix).
      const canvas = await toCanvas(element, {
        pixelRatio,
        cacheBust: true,
        backgroundColor: '#ffffff',
      });

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pageWmm = pdf.internal.pageSize.getWidth(); // 210
      const pageHmm = pdf.internal.pageSize.getHeight(); // 297
      const marginMm = 10;
      const usableWmm = pageWmm - marginMm * 2;
      const usableHmm = pageHmm - marginMm * 2 - 10; // reserve 10mm for footer

      const imgWmm = usableWmm;
      const imgHmm = (canvas.height * imgWmm) / canvas.width;

      // 1 source DOM pixel → this many mm in the output PDF.
      const pxToMm = imgWmm / sourceWidthPx;
      const breakMm = breakPointsPx.map((b) => ({ y: b.y * pxToMm, kind: b.kind }));

      let drawnMm = 0;
      let pageIdx = 0;

      while (drawnMm < imgHmm - 0.5) {
        if (pageIdx > 0) pdf.addPage();
        pageIdx += 1;

        const maxCutMm = drawnMm + usableHmm;
        let cutMm;

        if (imgHmm - drawnMm <= usableHmm + 0.5) {
          // Last page — take everything remaining. Never leaves a
          // forced-narrow tail page behind.
          cutMm = imgHmm;
        } else {
          // Look for the largest break within (drawnMm, maxCutMm] —
          // gives the most-packed page that still ends cleanly.
          const candidates = breakMm.filter((b) => b.y > drawnMm + 1 && b.y <= maxCutMm);
          let chosen =
            candidates.length > 0
              ? candidates[candidates.length - 1]
              : { y: maxCutMm, kind: 'forced' };

          // ── Keep-with-next ──────────────────────────────────────────
          // The "last section on this page" is the one starting at the
          // break IMMEDIATELY BEFORE the chosen cut. If that break is a
          // SectionHeader (kind="header"), the header would orphan at
          // the bottom of this page while its content slides to the
          // next — snap the cut back to the header's top so the header
          // travels with its content. Iterate to handle stacked
          // headers (rare, but possible if two land back-to-back).
          let guard = 8;
          while (guard-- > 0) {
            const before = breakMm.filter((b) => b.y > drawnMm + 1 && b.y < chosen.y);
            if (before.length === 0) break;
            const sectionStart = before[before.length - 1];
            if (sectionStart.kind !== 'header') break;
            chosen = sectionStart;
          }

          cutMm = chosen.y;
        }

        const sliceHmm = cutMm - drawnMm;
        const srcY = Math.round((drawnMm / imgHmm) * canvas.height);
        const srcH = Math.round((sliceHmm / imgHmm) * canvas.height);
        if (srcH < 1) break;

        const slice = document.createElement('canvas');
        slice.width = canvas.width;
        slice.height = srcH;
        slice
          .getContext('2d')
          .drawImage(canvas, 0, srcY, canvas.width, srcH, 0, 0, canvas.width, srcH);

        pdf.addImage(
          slice.toDataURL('image/jpeg', 0.92),
          'JPEG',
          marginMm,
          marginMm,
          imgWmm,
          sliceHmm
        );
        drawnMm = cutMm;
      }

      // ── Per-page footer stamp ──────────────────────────────────────
      // Latin only — jsPDF.text on the bundled Helvetica garbles non-ASCII
      // input ("سهيل" → "þÞþôþìþ³"). Sanitize both labels and fall back
      // to "Suhail" / "CONFIDENTIAL" when needed. Bitmap content above
      // the footer renders Arabic correctly because it's drawn by the
      // browser before snapshot.
      const safeOrgName = toAsciiSafe(orgName, LATIN_ORG_FALLBACK);
      const safeConfidential = toAsciiSafe(confidentialLabel, LATIN_CONFIDENTIAL_FALLBACK);
      const total = pdf.internal.getNumberOfPages();
      const now = new Date();
      const ts = `${now.toISOString().slice(0, 10)} ${now.toTimeString().slice(0, 5)}`;
      for (let i = 1; i <= total; i += 1) {
        pdf.setPage(i);
        const footerY = pageHmm - 7;
        // Thin gold accent line above the footer text
        pdf.setDrawColor(0xd4, 0xa8, 0x43);
        pdf.setLineWidth(0.3);
        pdf.line(marginMm, footerY - 4, pageWmm - marginMm, footerY - 4);
        // Footer text
        pdf.setFontSize(8);
        pdf.setTextColor(0x47, 0x55, 0x69);
        pdf.text(safeOrgName, marginMm, footerY);
        pdf.text(safeConfidential, pageWmm / 2, footerY, { align: 'center' });
        pdf.text(`Page ${i} / ${total}  •  ${ts}`, pageWmm - marginMm, footerY, {
          align: 'right',
        });
      }

      pdf.save(fileName);
    } finally {
      setIsExporting(false);
    }
  }, []);

  return { exportPDF, isExporting };
}
