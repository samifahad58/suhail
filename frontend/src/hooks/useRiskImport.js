/**
 * useRiskImport.js
 *
 * Manages all import and export operations for the Risk Register:
 *   - CSV file parsing and column-mapping (onImportFile, buildDefaultImportMapping)
 *   - XLSX / Excel export (exportExcel) — owns the only `import * as XLSX` in the feature
 *   - CSV export (exportCsv)
 *   - Row-to-API-payload conversion (toPayloadFromImportRow)
 *   - Bulk-import execution against the API (applyImport)
 *
 * Receives raw import state/setters and a reference to the sorted risk list
 * from the barrel hook; returns import action handlers.
 */

// xlsx: export-only. DO NOT add XLSX.read/parse APIs — see SECURITY.md (GHSA-4r6h/5pgg)
import * as XLSX from 'xlsx';
import { useCallback } from 'react';
import { riskAPI } from '../services/api';
import { normalizeRiskFromApi, parseCsv, normalizeHeader } from '../components/risks/riskHelpers';

export function useRiskImport({
  // Import state
  setShowImportModal,
  setImportParseError,
  setImportHeaders,
  setImportRows,
  setImportMapping,
  importRows,
  importMapping,
  importMode,
  setImportBusy,

  // Error state
  setError,

  // Risks
  setRisks,
  safeRisks,
  assetNameToId,

  // Sorted list (used for export)
  sortedRisks,
}) {
  // ── Default import-mapping builder ───────────────────────────────────────

  const buildDefaultImportMapping = useCallback((headers) => {
    const map = {};
    const normToHeader = new Map();
    headers.forEach((h) => normToHeader.set(normalizeHeader(h), h));

    const pick = (keys) => {
      for (let i = 0; i < keys.length; i += 1) {
        const hit = normToHeader.get(keys[i]);
        if (hit) return hit;
      }
      return '';
    };

    map.riskId = pick(['risk_id', 'riskid', 'risk_unique_id', 'id']);
    map.title = pick(['title', 'risk_title', 'risk']);
    map.description = pick(['description', 'desc']);
    map.status = pick(['status']);
    map.owner = pick(['owner', 'risk_owner']);
    map.asset = pick(['asset', 'asset_name', 'assetid', 'asset_id']);
    map.dueDate = pick(['due_date', 'duedate', 'due']);
    map.inherentScore = pick(['inherent_score', 'inherent']);
    map.residualScore = pick(['residual_score', 'residual']);

    return map;
  }, []);

  // ── File-open handler (CSV only) ─────────────────────────────────────────

  const onImportFile = useCallback(
    async (file) => {
      if (!file) return;

      setImportParseError('');

      try {
        const text = await file.text();
        const parsed = parseCsv(text);
        setImportHeaders(parsed.headers);
        setImportRows(parsed.rows);
        setImportMapping(buildDefaultImportMapping(parsed.headers));
        setShowImportModal(true);
      } catch (e) {
        setImportParseError(e?.message || 'Failed to parse CSV');
      }
    },
    [
      buildDefaultImportMapping,
      setImportParseError,
      setImportHeaders,
      setImportRows,
      setImportMapping,
      setShowImportModal,
    ]
  );

  // ── Row → API payload converter ──────────────────────────────────────────

  const toPayloadFromImportRow = useCallback(
    (row) => {
      const get = (key) => {
        const header = importMapping?.[key];
        if (!header) return null;
        return row?.[header] ?? null;
      };

      const title = get('title');
      const description = get('description');
      const status = get('status');
      const owner = get('owner');
      const dueDate = get('dueDate');
      const riskId = get('riskId');
      const asset = get('asset');

      let assetId = null;
      if (asset) {
        const raw = String(asset).trim();
        const byId = assetNameToId.get(raw);
        const byName = assetNameToId.get(raw.toLowerCase());
        assetId = byId || byName || null;
      }

      const payload = {
        assets: assetId ? [Number(assetId)] : [],
        risk_title: title ? String(title) : '',
        description: description ? String(description) : null,
        treatment_strategy: null,
        owner_primary: owner ? String(owner) : null,
        due_date: dueDate ? String(dueDate) : null,
        implementation_status: status ? String(status) : null,
        risk_unique_id: riskId ? String(riskId) : null,
      };

      Object.keys(payload).forEach((k) => payload[k] === undefined && delete payload[k]);

      return payload;
    },
    [importMapping, assetNameToId]
  );

  // ── Apply import (bulk create / merge) ───────────────────────────────────

  const applyImport = useCallback(async () => {
    if (!importRows.length) return;

    setImportBusy(true);
    setError(null);

    try {
      const getRiskIdFromRow = (row) => {
        const header = importMapping?.riskId;
        if (!header) return '';
        return String(row?.[header] ?? '').trim();
      };

      const existingByRiskId = new Map();
      safeRisks.forEach((r) => {
        const key = String(r?.riskId || '').trim();
        if (key) existingByRiskId.set(key, r);
      });

      const ops = importRows.map(async (row) => {
        const rid = getRiskIdFromRow(row);
        const payload = toPayloadFromImportRow(row);
        if (!payload?.risk_title) return null;

        if (importMode === 'add') {
          const created = await riskAPI.createRisk(payload).catch(() => null);
          return created ? normalizeRiskFromApi(created) : null;
        }

        const existing = rid ? existingByRiskId.get(rid) : null;
        if (!existing) {
          const created = await riskAPI.createRisk(payload).catch(() => null);
          return created ? normalizeRiskFromApi(created) : null;
        }

        const updated = await riskAPI.patchRisk(existing.id, payload).catch(() => null);
        return updated ? normalizeRiskFromApi(updated) : null;
      });

      const results = (await Promise.all(ops)).filter(Boolean);

      if (results.length) {
        setRisks((prev) => {
          const prevArr = Array.isArray(prev) ? prev : [];
          const map = new Map(prevArr.map((r) => [String(r.id), r]));
          results.forEach((r) => map.set(String(r.id), r));
          return Array.from(map.values());
        });
      }

      setShowImportModal(false);
      setImportRows([]);
      setImportHeaders([]);
      setImportMapping({});
    } catch (e) {
      setError(e?.message || 'Import failed');
    } finally {
      setImportBusy(false);
    }
  }, [
    importRows,
    importMapping,
    importMode,
    safeRisks,
    toPayloadFromImportRow,
    setRisks,
    setImportBusy,
    setError,
    setShowImportModal,
    setImportRows,
    setImportHeaders,
    setImportMapping,
  ]);

  // ── CSV export ───────────────────────────────────────────────────────────

  const exportCsv = useCallback(
    (rowsArg) => {
      const rows = Array.isArray(rowsArg) ? rowsArg : sortedRisks;

      const header = [
        'Risk ID',
        'Title',
        'Asset',
        'Status',
        'Inherent Score',
        'Residual Score',
        'Treatment Strategy',
        'Owner',
        'Due Date',
        'Updated At',
      ];

      const escape = (v) => {
        if (v === null || v === undefined) return '';
        const s = String(v);
        if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
        return s;
      };

      const lines = [header.join(',')].concat(
        rows.map((r) =>
          [
            r.riskId || r.id,
            r.title,
            r.asset,
            r.status,
            r.inherentScore,
            r.residualScore,
            r.treatmentStrategy,
            r.riskOwner,
            r.dueDate,
            r.updatedAt,
          ]
            .map(escape)
            .join(',')
        )
      );

      const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `risk-register-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },
    [sortedRisks]
  );

  // ── Excel export ─────────────────────────────────────────────────────────

  const exportExcel = useCallback(
    (rowsArg) => {
      const rows = Array.isArray(rowsArg) ? rowsArg : sortedRisks;
      const data = rows.map((r) => ({
        'معرّف المخاطرة': r.riskId || r.id,
        'عنوان المخاطرة': r.title,
        الأصل: r.asset,
        الحالة: r.status,
        'الدرجة الكامنة': r.inherentScore,
        'الدرجة المتبقية': r.residualScore,
        'استراتيجية المعالجة': r.treatmentStrategy,
        'مالك المخاطرة': r.riskOwner,
        'تاريخ الاستحقاق': r.dueDate,
        'آخر تحديث': r.updatedAt,
      }));
      const ws = XLSX.utils.json_to_sheet(data);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Risk Register');
      XLSX.writeFile(wb, `risk-register-${new Date().toISOString().slice(0, 10)}.xlsx`);
    },
    [sortedRisks]
  );

  return {
    onImportFile,
    applyImport,
    exportCsv,
    exportExcel,
    buildDefaultImportMapping,
    toPayloadFromImportRow,
  };
}
