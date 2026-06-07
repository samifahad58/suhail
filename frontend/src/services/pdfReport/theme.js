/**
 * Unified PDF report theme — colour + typography tokens.
 *
 * Sources:
 *   - Brand colours: official Suhail logo (navy / gold / blue).
 *   - Body / neutral scale: originally lifted from the Risk Exceptions
 *     PDF (the best-formatted pre-migration template).
 *
 * All values are literal hex strings — Tailwind utility classes are NOT
 * used in PDF rendering because Tailwind v4 emits oklch() colours, which
 * even html-to-image rasterises slightly differently across browsers.
 * Inline hex avoids that whole class of inconsistency and is also
 * trivially diffable when tuning the visual design.
 */

export const colors = {
  brand: {
    navy: '#0F2440', // logo background; cover header + page footer
    gold: '#D4A843', // accent dividers, primary highlight
    blue: '#3B7DD8', // secondary accent (kept for charts / badges)
  },
  text: {
    primary: '#0F2440', // headings on light backgrounds
    body: '#334155',
    muted: '#64748b',
    faint: '#94a3b8',
    onDark: '#ffffff',
    onDarkMuted: '#cbd5e1',
  },
  surface: {
    white: '#ffffff',
    light: '#f8fafc',
    border: '#e2e8f0',
    borderSoft: '#f1f5f9',
  },
  // Semantic colours for status / risk badges + KPI accent bars.
  status: {
    success: '#059669',
    successBg: '#f0fdf4',
    successFg: '#065f46',
    warning: '#d97706',
    warningBg: '#fffbeb',
    warningFg: '#92400e',
    danger: '#dc2626',
    dangerBg: '#fef2f2',
    dangerFg: '#991b1b',
    info: '#2563eb',
    infoBg: '#eff6ff',
    infoFg: '#1e40af',
    neutral: '#475569',
    neutralBg: '#f1f5f9',
  },
};

// Single font stack covering Latin + Arabic shaping. The browser does
// the shaping at screenshot time so we don't need to load a custom font
// into jsPDF.
export const fontFamily = "'Segoe UI', 'Noto Sans Arabic', 'Arial Unicode MS', Arial, sans-serif";

// A4 portrait, 96 DPI logical pixels. 210mm × 297mm → 794 × 1123 px.
// Matches html2canvas / html-to-image default pixel ratios.
export const page = {
  widthPx: 794,
  heightPx: 1123,
  widthMm: 210,
  heightMm: 297,
  marginMm: 10,
};

// Typography scale (px, since the shell renders in the DOM before
// rasterisation).
export const type = {
  coverTitle: { size: 38, weight: 700 },
  coverSubtitle: { size: 16, weight: 500 },
  sectionHeader: { size: 15, weight: 700 },
  subheader: { size: 13, weight: 600 },
  body: { size: 11, weight: 400 },
  small: { size: 9.5, weight: 400 },
  caption: { size: 9, weight: 400 },
  micro: { size: 8, weight: 400 },
};
