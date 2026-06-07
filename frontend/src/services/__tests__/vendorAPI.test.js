/**
 * Tests for vendorAPI.js (TPRM module).
 * Each method is a thin axios wrapper, so every test mocks `api.*` and
 * asserts the exact URL + payload shape.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../api', () => ({
  api: {
    get: vi.fn(() => Promise.resolve({ data: [] })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    patch: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: null })),
  },
}));

import { api } from '../api';
import { vendorAPI } from '../vendorAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── Vendors ──────────────────────────────────────────────────────────────────
describe('vendorAPI — Vendors', () => {
  it('getVendors with default params calls GET vendors/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await vendorAPI.getVendors();
    expect(api.get).toHaveBeenCalledWith('vendors/', { params: {} });
  });

  it('getVendors forwards filter params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await vendorAPI.getVendors({ criticality: 'high', status: 'active' });
    expect(api.get).toHaveBeenCalledWith('vendors/', {
      params: { criticality: 'high', status: 'active' },
    });
  });

  it('getVendors unwraps response.data', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1, name: 'Acme' }] });
    const result = await vendorAPI.getVendors();
    expect(result).toEqual([{ id: 1, name: 'Acme' }]);
  });

  it('getVendor calls GET vendors/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 7 } });
    await vendorAPI.getVendor(7);
    expect(api.get).toHaveBeenCalledWith('vendors/7/');
  });

  it('createVendor calls POST vendors/ with payload', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1 } });
    const payload = {
      name: 'CloudCorp',
      vendor_type: 'technology',
      criticality: 'high',
    };
    await vendorAPI.createVendor(payload);
    expect(api.post).toHaveBeenCalledWith('vendors/', payload);
  });

  it('updateVendor calls PATCH vendors/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await vendorAPI.updateVendor(3, { status: 'suspended' });
    expect(api.patch).toHaveBeenCalledWith('vendors/3/', { status: 'suspended' });
  });

  it('deleteVendor calls DELETE vendors/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await vendorAPI.deleteVendor(5);
    expect(api.delete).toHaveBeenCalledWith('vendors/5/');
  });

  it('getVendorStats calls GET vendors/stats/', async () => {
    api.get.mockResolvedValueOnce({ data: { total_vendors: 8 } });
    const result = await vendorAPI.getVendorStats();
    expect(api.get).toHaveBeenCalledWith('vendors/stats/');
    expect(result).toEqual({ total_vendors: 8 });
  });
});

// ── Contracts (nested + flat) ────────────────────────────────────────────────
describe('vendorAPI — Contracts', () => {
  it('getVendorContracts calls nested GET vendors/:id/contracts/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await vendorAPI.getVendorContracts(2);
    expect(api.get).toHaveBeenCalledWith('vendors/2/contracts/');
  });

  it('createVendorContract calls nested POST vendors/:id/contracts/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const data = {
      contract_number: 'CT-001',
      start_date: '2025-01-01',
      annual_value: 100000,
      currency: 'SAR',
    };
    await vendorAPI.createVendorContract(2, data);
    expect(api.post).toHaveBeenCalledWith('vendors/2/contracts/', data);
  });

  it('updateContract calls PATCH vendor-contracts/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await vendorAPI.updateContract(11, { annual_value: 150000 });
    expect(api.patch).toHaveBeenCalledWith('vendor-contracts/11/', {
      annual_value: 150000,
    });
  });

  it('deleteContract calls DELETE vendor-contracts/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await vendorAPI.deleteContract(11);
    expect(api.delete).toHaveBeenCalledWith('vendor-contracts/11/');
  });
});

// ── Assessments (nested + flat) ──────────────────────────────────────────────
describe('vendorAPI — Assessments', () => {
  it('getVendorAssessments calls nested GET vendors/:id/assessments/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await vendorAPI.getVendorAssessments(4);
    expect(api.get).toHaveBeenCalledWith('vendors/4/assessments/');
  });

  it('createVendorAssessment calls nested POST vendors/:id/assessments/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const data = {
      assessment_type: 'initial',
      status: 'draft',
      inherent_risk_score: 15,
    };
    await vendorAPI.createVendorAssessment(4, data);
    expect(api.post).toHaveBeenCalledWith('vendors/4/assessments/', data);
  });

  it('updateAssessment calls PATCH vendor-assessments/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await vendorAPI.updateAssessment(9, { status: 'approved' });
    expect(api.patch).toHaveBeenCalledWith('vendor-assessments/9/', {
      status: 'approved',
    });
  });
});

// ── Findings ─────────────────────────────────────────────────────────────────
describe('vendorAPI — Findings', () => {
  it('getAssessmentFindings calls GET vendor-assessments/:id/findings/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await vendorAPI.getAssessmentFindings(9);
    expect(api.get).toHaveBeenCalledWith('vendor-assessments/9/findings/');
  });

  it('createAssessmentFinding calls POST vendor-assessments/:id/findings/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const data = {
      title: 'Missing MFA',
      severity: 'high',
      status: 'open',
      recommendation: 'Enable MFA on remote access portal',
    };
    await vendorAPI.createAssessmentFinding(9, data);
    expect(api.post).toHaveBeenCalledWith('vendor-assessments/9/findings/', data);
  });

  it('updateFinding calls PATCH vendor-findings/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await vendorAPI.updateFinding(22, { status: 'closed' });
    expect(api.patch).toHaveBeenCalledWith('vendor-findings/22/', {
      status: 'closed',
    });
  });
});

// ── Error propagation ────────────────────────────────────────────────────────
describe('vendorAPI — error propagation', () => {
  it('propagates axios errors from getVendors', async () => {
    const err = new Error('Network down');
    api.get.mockRejectedValueOnce(err);
    await expect(vendorAPI.getVendors()).rejects.toThrow('Network down');
  });

  it('propagates axios errors from createVendor', async () => {
    const err = { response: { status: 403, data: { detail: 'Forbidden' } } };
    api.post.mockRejectedValueOnce(err);
    await expect(vendorAPI.createVendor({ name: 'X' })).rejects.toEqual(err);
  });
});
