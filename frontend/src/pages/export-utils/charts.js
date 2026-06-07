/**
 * export-utils/charts.js
 * Canvas-based chart renderers that produce base64 PNG images for Excel and PDF exports.
 * Depends on tx() from common.js for the grouped-bar legend labels.
 */

import { tx } from './common.js';

// ─────────────────────────────────────────────────────────────────────────────
// Pie chart
// ─────────────────────────────────────────────────────────────────────────────

export function drawPieCanvas(slices, w = 280, h = 280) {
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  const total = slices.reduce((s, d) => s + d.value, 0);
  if (!total) return c.toDataURL('image/png');
  const cx = w / 2,
    cy = h / 2,
    r = Math.min(w, h) / 2 - 10;
  let angle = -Math.PI / 2;
  slices.forEach((s) => {
    if (!s.value) return;
    const sweep = (s.value / total) * 2 * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, angle, angle + sweep);
    ctx.closePath();
    ctx.fillStyle = s.color;
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();
    const pct = Math.round((s.value / total) * 100);
    if (pct >= 5) {
      const mid = angle + sweep / 2;
      ctx.fillStyle = '#ffffff';
      ctx.font = `bold ${Math.max(9, Math.floor(w / 18))}px Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pct}%`, cx + r * 0.65 * Math.cos(mid), cy + r * 0.65 * Math.sin(mid));
    }
    angle += sweep;
  });
  return c.toDataURL('image/png');
}

// ─────────────────────────────────────────────────────────────────────────────
// Bar chart
// ─────────────────────────────────────────────────────────────────────────────

export function drawBarCanvas(labels, values, colors, w = 340, h = 190) {
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  const pL = 36,
    pR = 10,
    pT = 18,
    pB = 34;
  const cW = w - pL - pR,
    cH = h - pT - pB;
  const max = Math.max(...values, 1);
  const n = labels.length || 1;
  const gap = cW / n;
  const bW = gap * 0.58;
  for (let i = 0; i <= 4; i++) {
    const gy = pT + cH - (i / 4) * cH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(pL, gy);
    ctx.lineTo(pL + cW, gy);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round((max * i) / 4), pL - 3, gy);
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pL, pT);
  ctx.lineTo(pL, pT + cH);
  ctx.lineTo(pL + cW, pT + cH);
  ctx.stroke();
  labels.forEach((lbl, i) => {
    const bh = Math.max((values[i] / max) * cH, 1);
    const bx = pL + gap * i + (gap - bW) / 2;
    const by = pT + cH - bh;
    ctx.fillStyle = colors[i] || '#3b82f6';
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(bx, by, bW, bh, [3, 3, 0, 0]);
    else ctx.rect(bx, by, bW, bh);
    ctx.fill();
    if (values[i] > 0) {
      ctx.fillStyle = '#1e3a5f';
      ctx.font = 'bold 9px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(values[i], bx + bW / 2, by - 2);
    }
    ctx.fillStyle = '#475569';
    ctx.font = '8px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const sl = lbl.length > 9 ? lbl.slice(0, 8) + '…' : lbl;
    ctx.fillText(sl, bx + bW / 2, pT + cH + 6);
  });
  return c.toDataURL('image/png');
}

// ─────────────────────────────────────────────────────────────────────────────
// Grouped bar chart (Approved vs Rejected)
// ─────────────────────────────────────────────────────────────────────────────

export function drawGroupedBarCanvas(
  labels,
  vals1,
  vals2,
  col1,
  col2,
  lang = 'en',
  w = 420,
  h = 190
) {
  const t = tx(lang);
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  const pL = 36,
    pR = 14,
    pT = 18,
    pB = 34;
  const cW = w - pL - pR,
    cH = h - pT - pB;
  const maxV = Math.max(...vals1, ...vals2, 1);
  const n = labels.length || 1;
  const groupW = cW / n;
  const bW = groupW * 0.34;
  for (let i = 0; i <= 4; i++) {
    const gy = pT + cH - (i / 4) * cH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(pL, gy);
    ctx.lineTo(pL + cW, gy);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round((maxV * i) / 4), pL - 3, gy);
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pL, pT);
  ctx.lineTo(pL, pT + cH);
  ctx.lineTo(pL + cW, pT + cH);
  ctx.stroke();
  labels.forEach((lbl, i) => {
    const gx = pL + groupW * i;
    [
      [vals1[i], col1],
      [vals2[i], col2],
    ].forEach(([v, clr], bi) => {
      const bh = Math.max((v / maxV) * cH, 1);
      const bx = gx + groupW * 0.12 + bi * (bW + 2);
      const by = pT + cH - bh;
      ctx.fillStyle = clr;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(bx, by, bW, bh, [2, 2, 0, 0]);
      else ctx.rect(bx, by, bW, bh);
      ctx.fill();
      if (v > 0) {
        ctx.fillStyle = '#1e3a5f';
        ctx.font = 'bold 8px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText(v, bx + bW / 2, by - 1);
      }
    });
    ctx.fillStyle = '#475569';
    ctx.font = '8px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const sl = lbl.length > 6 ? lbl.slice(0, 5) + '…' : lbl;
    ctx.fillText(sl, gx + groupW / 2, pT + cH + 6);
  });
  [
    [col1, t.approvedLegend],
    [col2, t.rejectedLegend],
  ].forEach(([clr, lbl], li) => {
    ctx.fillStyle = clr;
    ctx.fillRect(pL + cW - 90, pT + 2 + li * 13, 9, 9);
    ctx.fillStyle = '#475569';
    ctx.font = '8px Arial';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(lbl, pL + cW - 78, pT + 3 + li * 13);
  });
  return c.toDataURL('image/png');
}

// ─────────────────────────────────────────────────────────────────────────────
// Line chart
// ─────────────────────────────────────────────────────────────────────────────

export function drawLineCanvas(labels, values, w = 440, h = 190) {
  const dpr = 2;
  const c = document.createElement('canvas');
  c.width = w * dpr;
  c.height = h * dpr;
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, w, h);
  const pL = 36,
    pR = 14,
    pT = 18,
    pB = 34;
  const cW = w - pL - pR,
    cH = h - pT - pB;
  const max = Math.max(...values, 1);
  for (let i = 0; i <= 4; i++) {
    const gy = pT + cH - (i / 4) * cH;
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 0.5;
    ctx.beginPath();
    ctx.moveTo(pL, gy);
    ctx.lineTo(pL + cW, gy);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '9px Arial';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(Math.round((max * i) / 4), pL - 3, gy);
  }
  ctx.strokeStyle = '#94a3b8';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(pL, pT);
  ctx.lineTo(pL, pT + cH);
  ctx.lineTo(pL + cW, pT + cH);
  ctx.stroke();
  if (values.length < 2) return c.toDataURL('image/png');
  const step = cW / Math.max(values.length - 1, 1);
  const pts = values.map((v, i) => ({ x: pL + i * step, y: pT + cH - (v / max) * cH }));
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pT + cH);
  pts.forEach((p) => ctx.lineTo(p.x, p.y));
  ctx.lineTo(pts[pts.length - 1].x, pT + cH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(59,130,246,0.13)';
  ctx.fill();
  ctx.beginPath();
  ctx.strokeStyle = '#3b82f6';
  ctx.lineWidth = 2;
  pts.forEach((p, i) => (i === 0 ? ctx.moveTo : ctx.lineTo).call(ctx, p.x, p.y));
  ctx.stroke();
  pts.forEach((p, i) => {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.5, 0, 2 * Math.PI);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    const sl = (labels[i] || '').length > 6 ? (labels[i] || '').slice(0, 5) + '…' : labels[i] || '';
    ctx.fillStyle = '#475569';
    ctx.font = '8px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(sl, p.x, pT + cH + 6);
    if (values[i] > 0) {
      ctx.fillStyle = '#1e3a5f';
      ctx.font = 'bold 8px Arial';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(values[i], p.x, p.y - 4);
    }
  });
  return c.toDataURL('image/png');
}

// ─────────────────────────────────────────────────────────────────────────────
// Monthly data aggregation helper (used by both Excel and PDF)
// ─────────────────────────────────────────────────────────────────────────────

export function buildMonthlyData(data, lang = 'en') {
  const loc = lang === 'ar' ? 'ar-EG' : 'en-GB';
  const map = {};
  data.forEach((exc) => {
    if (!exc.submitted_at) return;
    const d = new Date(exc.submitted_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString(loc, { year: 'numeric', month: 'short' });
    if (!map[key]) map[key] = { label, submitted: 0, approved: 0, rejected: 0 };
    map[key].submitted++;
    if (exc.status === 'approved') map[key].approved++;
    if (exc.status === 'rejected') map[key].rejected++;
  });
  return Object.entries(map)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
}
