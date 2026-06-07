/**
 * Tests for AppContext.jsx (AppProvider and useApp hook)
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { AppProvider } from '../AppContext';
import { useApp } from '../useApp';

vi.mock('../../services/api', () => ({
  riskAPI: {
    getRisks: vi.fn(() => Promise.resolve([])),
    createRisk: vi.fn(() => Promise.resolve(null)),
    patchRisk: vi.fn(() => Promise.resolve({})),
  },
  assetAPI: {
    getAssets: vi.fn(() => Promise.resolve([])),
  },
  libraryAPI: {
    getLibraryItems: vi.fn(() => Promise.resolve([])),
    createLibraryItem: vi.fn(() =>
      Promise.resolve({ id: 1, threat: 'T', control: 'C', category: 'Infrastructure' })
    ),
  },
  treatmentAPI: {
    getTreatments: vi.fn(() => Promise.resolve([])),
  },
  apiUtils: {
    transformRiskData: vi.fn((risk) => risk),
    transformAssetData: vi.fn((asset) => asset),
  },
}));

vi.mock('../AuthContext', () => ({
  useAuth: vi.fn(() => ({ user: null })),
}));

vi.mock('../../utils/riskConstants', () => ({
  RISK_STATUS: { DRAFT: 'Draft', ASSESSED: 'Assessed', TREATED: 'Treated', CLOSED: 'Closed' },
}));

const wrapper = ({ children }) => React.createElement(AppProvider, null, children);

describe('AppProvider / useApp', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('provides assets state (array)', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.assets)).toBe(true);
  });

  it('provides risks state (array)', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.risks)).toBe(true);
  });

  it('provides library state (array)', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.library)).toBe(true);
  });

  it('provides controls state (array)', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.controls)).toBe(true);
  });

  it('provides treatments state (array)', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Array.isArray(result.current.treatments)).toBe(true);
  });

  it('provides formData object', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.formData).toBe('object');
    expect(result.current.formData).toBeDefined();
  });

  it('provides setFormData function', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.setFormData).toBe('function');
  });

  it('provides addToLibrary function', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.addToLibrary).toBe('function');
  });

  it('provides addRiskToRegister function', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.addRiskToRegister).toBe('function');
  });

  it('provides fetchInitialData function', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.fetchInitialData).toBe('function');
  });

  it('apiConnected is false when user is null', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.apiConnected).toBe(false);
  });

  it('provides overdueCount as a number', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(typeof result.current.overdueCount).toBe('number');
  });

  it('provides error state', async () => {
    const { result } = renderHook(() => useApp(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBeNull();
  });

  it('useApp throws when used outside AppProvider', () => {
    expect(() => {
      renderHook(() => useApp());
    }).toThrow('useApp must be used within AppProvider');
  });
});
