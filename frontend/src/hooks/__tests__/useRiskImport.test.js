import { describe, it, expect, vi } from 'vitest';
import { renderHook } from '@testing-library/react';

vi.mock('../../services/api', () => ({
  riskAPI: {
    createRisk: vi.fn().mockResolvedValue({ data: {} }),
    getRisks: vi.fn().mockResolvedValue({ data: [] }),
    updateRisk: vi.fn().mockResolvedValue({ data: {} }),
  },
}));

vi.mock('xlsx', () => ({
  default: {
    utils: {
      json_to_sheet: vi.fn(() => ({})),
      book_new: vi.fn(() => ({})),
      book_append_sheet: vi.fn(),
    },
    writeFile: vi.fn(),
  },
  utils: {
    json_to_sheet: vi.fn(() => ({})),
    book_new: vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}));

vi.mock('../../components/risks/riskHelpers', () => ({
  normalizeRiskFromApi: (r) => r,
  parseCsv: () => ({
    headers: ['title', 'description'],
    rows: [{ title: 'Test Risk', description: 'Desc' }],
  }),
  normalizeHeader: (h) => h.toLowerCase().replace(/\s+/g, '_'),
}));

import { useRiskImport } from '../useRiskImport';

const mockSortedRisks = [
  {
    id: '1',
    riskId: 'R-001',
    title: 'Risk A',
    asset: 'Server',
    status: 'Open',
    inherentScore: 15,
    residualScore: 10,
    treatmentStrategy: 'Mitigate',
    riskOwner: 'Admin',
    dueDate: '2026-01-01',
    updatedAt: '2026-03-01',
  },
  {
    id: '2',
    riskId: 'R-002',
    title: 'Risk B',
    asset: 'DB',
    status: 'Closed',
    inherentScore: 5,
    residualScore: 3,
    treatmentStrategy: 'Accept',
    riskOwner: 'User',
    dueDate: '2026-06-01',
    updatedAt: '2026-03-15',
  },
];

function makeMockState() {
  return {
    setShowImportModal: vi.fn(),
    setImportParseError: vi.fn(),
    setImportHeaders: vi.fn(),
    setImportRows: vi.fn(),
    setImportMapping: vi.fn(),
    importRows: [],
    importMapping: { title: 'title', description: 'description' },
    importMode: 'merge',
    setImportBusy: vi.fn(),
    setError: vi.fn(),
    setRisks: vi.fn(),
    safeRisks: mockSortedRisks,
    assetNameToId: new Map([
      ['server', '1'],
      ['db', '2'],
    ]),
    sortedRisks: mockSortedRisks,
  };
}

describe('useRiskImport', () => {
  it('returns exportCsv function', () => {
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    expect(typeof result.current.exportCsv).toBe('function');
  });

  it('returns exportExcel function', () => {
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    expect(typeof result.current.exportExcel).toBe('function');
  });

  it('returns onImportFile function', () => {
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    expect(typeof result.current.onImportFile).toBe('function');
  });

  it('returns applyImport function', () => {
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    expect(typeof result.current.applyImport).toBe('function');
  });

  it('exportExcel calls XLSX.writeFile', async () => {
    const XLSX = await import('xlsx');
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    result.current.exportExcel();
    expect(XLSX.writeFile).toHaveBeenCalled();
  });

  it('exportCsv creates a blob URL', () => {
    const createObjectURL = vi.fn(() => 'blob:test');
    const revokeObjectURL = vi.fn();
    globalThis.URL.createObjectURL = createObjectURL;
    globalThis.URL.revokeObjectURL = revokeObjectURL;

    // Mock the anchor element click so it doesn't try to navigate
    const origCreate = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tag) => {
      const el = origCreate(tag);
      if (tag === 'a') el.click = vi.fn();
      return el;
    });

    const { result } = renderHook(() => useRiskImport(makeMockState()));
    result.current.exportCsv();
    expect(createObjectURL).toHaveBeenCalled();

    vi.restoreAllMocks();
  });

  it('exportExcel calls XLSX.utils.json_to_sheet', async () => {
    const XLSX = await import('xlsx');
    const { result } = renderHook(() => useRiskImport(makeMockState()));
    result.current.exportExcel();
    expect(XLSX.utils.json_to_sheet).toHaveBeenCalled();
    expect(XLSX.utils.book_new).toHaveBeenCalled();
  });
});
