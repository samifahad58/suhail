/**
 * Tests for riskAPI.js
 * All exported API objects are tested.
 * The './api' module is mocked to avoid real HTTP calls.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock the api module used by riskAPI.js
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
import {
  riskAPI,
  assetAPI,
  libraryAPI,
  riskAssessmentAPI,
  assessmentAPI,
  criteriaAPI,
  assessmentListAPI,
  riskRegisterAPI,
  treatmentAPI,
  snapshotAPI,
  threatLandscapeAPI,
  exceptionsAPI,
  riskAppetiteAPI,
  kriAPI,
} from '../riskAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── riskAPI ──────────────────────────────────────────────────────────────────
describe('riskAPI', () => {
  it('getRisks calls GET risks/', async () => {
    api.get.mockResolvedValueOnce({ data: [{ id: 1 }] });
    const result = await riskAPI.getRisks();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: {} });
    expect(result).toEqual([{ id: 1 }]);
  });

  it('getRisks passes params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAPI.getRisks({ status: 'open' });
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { status: 'open' } });
  });

  it('getRisk calls GET risks/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 5 } });
    const result = await riskAPI.getRisk(5);
    expect(api.get).toHaveBeenCalledWith('risks/5/');
    expect(result).toEqual({ id: 5 });
  });

  it('createRisk strips read-only fields and calls POST', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1 } });
    const result = await riskAPI.createRisk({
      title: 'Test',
      inherent_score: 10,
      residual_score: 5,
      inherent_level: 'high',
    });
    expect(api.post).toHaveBeenCalledWith('risks/', { title: 'Test' });
    expect(result).toEqual({ id: 1 });
  });

  it('createRisk handles null/undefined input', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskAPI.createRisk(null);
    expect(api.post).toHaveBeenCalledWith('risks/', {});
  });

  it('updateRisk calls PUT risks/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: { id: 3 } });
    const result = await riskAPI.updateRisk(3, { title: 'Updated' });
    expect(api.put).toHaveBeenCalledWith('risks/3/', { title: 'Updated' });
    expect(result).toEqual({ id: 3 });
  });

  it('patchRisk calls PATCH risks/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: { id: 4 } });
    const result = await riskAPI.patchRisk(4, { status: 'closed' });
    expect(api.patch).toHaveBeenCalledWith('risks/4/', { status: 'closed' });
    expect(result).toEqual({ id: 4 });
  });

  it('deleteRisk calls DELETE risks/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await riskAPI.deleteRisk(2);
    expect(api.delete).toHaveBeenCalledWith('risks/2/');
  });

  it('getRisksByStatus calls GET with status param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAPI.getRisksByStatus('open');
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { status: 'open' } });
  });

  it('getOverdueRisks calls GET with overdue_only param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAPI.getOverdueRisks();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { overdue_only: 'true' } });
  });

  it('getMyRisks calls GET with my_risks param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAPI.getMyRisks();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { my_risks: 'true' } });
  });

  it('calculateScore calls POST calculate-score/', async () => {
    api.post.mockResolvedValueOnce({ data: { score: 15 } });
    const result = await riskAPI.calculateScore({ likelihood: 3, impact: 5 });
    expect(api.post).toHaveBeenCalledWith('risks/calculate-score/', {
      likelihood: 3,
      impact: 5,
    });
    expect(result).toEqual({ score: 15 });
  });

  it('calculateScore includes control_effectiveness when provided', async () => {
    api.post.mockResolvedValueOnce({ data: { score: 10 } });
    await riskAPI.calculateScore({ likelihood: 3, impact: 5, control_effectiveness: 2 });
    expect(api.post).toHaveBeenCalledWith('risks/calculate-score/', {
      likelihood: 3,
      impact: 5,
      control_effectiveness: 2,
    });
  });

  it('calculateScore handles empty params', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskAPI.calculateScore();
    expect(api.post).toHaveBeenCalled();
  });
});

// ── assetAPI ──────────────────────────────────────────────────────────────────
describe('assetAPI', () => {
  it('getAssets calls GET assets/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assetAPI.getAssets();
    expect(api.get).toHaveBeenCalledWith('assets/', { params: {} });
  });

  it('getAsset calls GET assets/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: { id: 1 } });
    await assetAPI.getAsset(1);
    expect(api.get).toHaveBeenCalledWith('assets/1/');
  });

  it('createAsset calls POST assets/', async () => {
    api.post.mockResolvedValueOnce({ data: { id: 1 } });
    await assetAPI.createAsset({ name: 'Server' });
    expect(api.post).toHaveBeenCalledWith('assets/', { name: 'Server' });
  });

  it('updateAsset calls PUT assets/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    await assetAPI.updateAsset(1, { name: 'DB' });
    expect(api.put).toHaveBeenCalledWith('assets/1/', { name: 'DB' });
  });

  it('deleteAsset calls DELETE assets/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await assetAPI.deleteAsset(1);
    expect(api.delete).toHaveBeenCalledWith('assets/1/');
  });

  it('getAssetsByEnvironment passes environment param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assetAPI.getAssetsByEnvironment('production');
    expect(api.get).toHaveBeenCalledWith('assets/', { params: { environment: 'production' } });
  });

  it('getCriticalAssets filters by asset_value__gte: 4', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assetAPI.getCriticalAssets();
    expect(api.get).toHaveBeenCalledWith('assets/', { params: { asset_value__gte: 4 } });
  });
});

// ── libraryAPI ────────────────────────────────────────────────────────────────
describe('libraryAPI', () => {
  it('getLibraryItems calls GET risk-library/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await libraryAPI.getLibraryItems();
    expect(api.get).toHaveBeenCalledWith('risk-library/', { params: {} });
  });

  it('createLibraryItem calls POST risk-library/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await libraryAPI.createLibraryItem({ name: 'SQL Injection' });
    expect(api.post).toHaveBeenCalledWith('risk-library/', { name: 'SQL Injection' });
  });

  it('searchByCategory passes category param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await libraryAPI.searchByCategory('cyber');
    expect(api.get).toHaveBeenCalledWith('risk-library/', { params: { category: 'cyber' } });
  });

  it('createRiskFromLibrary calls POST risk-library/:id/create-risk/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await libraryAPI.createRiskFromLibrary(7, { owner: 'user1' });
    expect(api.post).toHaveBeenCalledWith('risk-library/7/create-risk/', { owner: 'user1' });
  });
});

// ── riskAssessmentAPI ─────────────────────────────────────────────────────────
describe('riskAssessmentAPI', () => {
  it('getAssessments calls GET risk-assessments/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAssessmentAPI.getAssessments();
    expect(api.get).toHaveBeenCalledWith('risk-assessments/', { params: {} });
  });

  it('getAssessment calls GET risk-assessments/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await riskAssessmentAPI.getAssessment(3);
    expect(api.get).toHaveBeenCalledWith('risk-assessments/3/');
  });

  it('createAssessment calls POST risk-assessments/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskAssessmentAPI.createAssessment({ risk: 1 });
    expect(api.post).toHaveBeenCalledWith('risk-assessments/', { risk: 1 });
  });

  it('updateAssessment calls PUT risk-assessments/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    await riskAssessmentAPI.updateAssessment(2, { notes: 'updated' });
    expect(api.put).toHaveBeenCalledWith('risk-assessments/2/', { notes: 'updated' });
  });

  it('deleteAssessment calls DELETE risk-assessments/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await riskAssessmentAPI.deleteAssessment(4);
    expect(api.delete).toHaveBeenCalledWith('risk-assessments/4/');
  });

  it('calculateRiskScore calls POST calculate-score/', async () => {
    api.post.mockResolvedValueOnce({ data: { score: 8 } });
    await riskAssessmentAPI.calculateRiskScore(1, 3);
    expect(api.post).toHaveBeenCalledWith('risk-assessments/calculate-score/', {
      assetId: 1,
      likelihood: 3,
    });
  });

  it('getAssessmentsByAsset passes asset_id param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAssessmentAPI.getAssessmentsByAsset(5);
    expect(api.get).toHaveBeenCalledWith('risk-assessments/', { params: { asset_id: 5 } });
  });

  it('updateAssessmentStatus calls PATCH :id/status/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await riskAssessmentAPI.updateAssessmentStatus(3, 'completed');
    expect(api.patch).toHaveBeenCalledWith('risk-assessments/3/status/', { status: 'completed' });
  });

  it('getAssessmentStats calls GET risk-assessments/stats/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await riskAssessmentAPI.getAssessmentStats();
    expect(api.get).toHaveBeenCalledWith('risk-assessments/stats/');
  });
});

// ── assessmentAPI ─────────────────────────────────────────────────────────────
describe('assessmentAPI', () => {
  it('createAssessment calls POST assessments/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await assessmentAPI.createAssessment({ title: 'Q1' });
    expect(api.post).toHaveBeenCalledWith('assessments/', { title: 'Q1' });
  });

  it('getAssessments calls GET assessments/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assessmentAPI.getAssessments();
    expect(api.get).toHaveBeenCalledWith('assessments/', { params: {} });
  });

  it('getAssessment calls GET assessments/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await assessmentAPI.getAssessment(1);
    expect(api.get).toHaveBeenCalledWith('assessments/1/');
  });

  it('updateAssessment calls PUT assessments/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    await assessmentAPI.updateAssessment(1, { title: 'Q2' });
    expect(api.put).toHaveBeenCalledWith('assessments/1/', { title: 'Q2' });
  });

  it('deleteAssessment calls DELETE assessments/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await assessmentAPI.deleteAssessment(1);
    expect(api.delete).toHaveBeenCalledWith('assessments/1/');
  });

  it('getAssessmentsByRisk passes risk_id param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assessmentAPI.getAssessmentsByRisk(9);
    expect(api.get).toHaveBeenCalledWith('assessments/', { params: { risk_id: 9 } });
  });
});

// ── criteriaAPI ───────────────────────────────────────────────────────────────
describe('criteriaAPI', () => {
  it('getLikelihoodCriteria calls GET likelihood-criteria/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await criteriaAPI.getLikelihoodCriteria();
    expect(api.get).toHaveBeenCalledWith('likelihood-criteria/');
  });

  it('getImpactCriteria calls GET impact-criteria/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await criteriaAPI.getImpactCriteria();
    expect(api.get).toHaveBeenCalledWith('impact-criteria/');
  });
});

// ── assessmentListAPI ─────────────────────────────────────────────────────────
describe('assessmentListAPI', () => {
  it('getAll calls GET assessments/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await assessmentListAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('assessments/');
  });

  it('deleteBatch calls DELETE with encoded batch param', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await assessmentListAPI.deleteBatch('batch-123');
    expect(api.delete).toHaveBeenCalledWith(
      `assessments/?batch=${encodeURIComponent('batch-123')}`
    );
  });
});

// ── riskRegisterAPI ───────────────────────────────────────────────────────────
describe('riskRegisterAPI', () => {
  it('getAll calls GET risks/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskRegisterAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: {} });
  });

  it('getById calls GET risks/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await riskRegisterAPI.getById(1);
    expect(api.get).toHaveBeenCalledWith('risks/1/');
  });

  it('create calls POST risks/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskRegisterAPI.create({ title: 'New' });
    expect(api.post).toHaveBeenCalledWith('risks/', { title: 'New' });
  });

  it('patch calls PATCH risks/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await riskRegisterAPI.patch(1, { status: 'closed' });
    expect(api.patch).toHaveBeenCalledWith('risks/1/', { status: 'closed' });
  });

  it('update calls PUT risks/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    await riskRegisterAPI.update(1, { title: 'Updated' });
    expect(api.put).toHaveBeenCalledWith('risks/1/', { title: 'Updated' });
  });

  it('delete calls DELETE risks/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await riskRegisterAPI.delete(1);
    expect(api.delete).toHaveBeenCalledWith('risks/1/');
  });

  it('getByCriticalLevel passes risk_level=critical', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskRegisterAPI.getByCriticalLevel();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { risk_level: 'critical' } });
  });

  it('getMyRisks passes my_risks=true', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskRegisterAPI.getMyRisks();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { my_risks: 'true' } });
  });

  it('getOverdue passes overdue_only=true', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskRegisterAPI.getOverdue();
    expect(api.get).toHaveBeenCalledWith('risks/', { params: { overdue_only: 'true' } });
  });

  it('bulkUpdate calls POST risks/bulk-update/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskRegisterAPI.bulkUpdate([{ id: 1 }]);
    expect(api.post).toHaveBeenCalledWith('risks/bulk-update/', [{ id: 1 }]);
  });
});

// ── treatmentAPI ──────────────────────────────────────────────────────────────
describe('treatmentAPI', () => {
  it('getTreatments calls GET treatment-plans/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await treatmentAPI.getTreatments();
    expect(api.get).toHaveBeenCalledWith('treatment-plans/', { params: {} });
  });

  it('getMyTreatments passes my_tasks=true', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await treatmentAPI.getMyTreatments();
    expect(api.get).toHaveBeenCalledWith('treatment-plans/', { params: { my_tasks: 'true' } });
  });

  it('getTreatment calls GET treatment-plans/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.getTreatment(1);
    expect(api.get).toHaveBeenCalledWith('treatment-plans/1/');
  });

  it('createTreatment calls POST treatment-plans/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.createTreatment({ title: 'Fix' });
    expect(api.post).toHaveBeenCalledWith('treatment-plans/', { title: 'Fix' });
  });

  it('updateTreatment calls PUT treatment-plans/:id/', async () => {
    api.put.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.updateTreatment(1, { title: 'Updated' });
    expect(api.put).toHaveBeenCalledWith('treatment-plans/1/', { title: 'Updated' });
  });

  it('patchTreatment calls PATCH treatment-plans/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.patchTreatment(1, { status: 'done' });
    expect(api.patch).toHaveBeenCalledWith('treatment-plans/1/', { status: 'done' });
  });

  it('deleteTreatment calls DELETE treatment-plans/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await treatmentAPI.deleteTreatment(1);
    expect(api.delete).toHaveBeenCalledWith('treatment-plans/1/');
  });

  it('getDashboard calls GET treatment-plans/dashboard/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.getDashboard();
    expect(api.get).toHaveBeenCalledWith('treatment-plans/dashboard/');
  });

  it('approve calls POST treatment-plans/:id/approve/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.approve(1);
    expect(api.post).toHaveBeenCalledWith('treatment-plans/1/approve/', {});
  });

  it('reject calls POST treatment-plans/:id/reject/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.reject(1, { reason: 'no' });
    expect(api.post).toHaveBeenCalledWith('treatment-plans/1/reject/', { reason: 'no' });
  });

  it('requestRevision calls POST treatment-plans/:id/request-revision/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.requestRevision(1, { notes: 'revise' });
    expect(api.post).toHaveBeenCalledWith('treatment-plans/1/request-revision/', {
      notes: 'revise',
    });
  });

  it('getDecisions calls GET treatment-plans/:id/decisions/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await treatmentAPI.getDecisions(1);
    expect(api.get).toHaveBeenCalledWith('treatment-plans/1/decisions/');
  });

  it('bulkUpdate calls POST treatment-plans/bulk-update/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await treatmentAPI.bulkUpdate([{ id: 1 }]);
    expect(api.post).toHaveBeenCalledWith('treatment-plans/bulk-update/', [{ id: 1 }]);
  });
});

// ── snapshotAPI ───────────────────────────────────────────────────────────────
describe('snapshotAPI', () => {
  it('getAll calls GET risk-snapshots/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await snapshotAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('risk-snapshots/');
  });

  it('createSnapshot calls POST risk-snapshots/create_snapshot/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await snapshotAPI.createSnapshot({ period: 'Q1', label: 'Label', purpose: 'Audit' });
    expect(api.post).toHaveBeenCalledWith('risk-snapshots/create_snapshot/', {
      period: 'Q1',
      label: 'Label',
      purpose: 'Audit',
    });
  });

  it('compare calls GET risk-snapshots/:id/compare/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await snapshotAPI.compare(1);
    expect(api.get).toHaveBeenCalledWith('risk-snapshots/1/compare/');
  });

  it('delete calls DELETE risk-snapshots/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await snapshotAPI.delete(1);
    expect(api.delete).toHaveBeenCalledWith('risk-snapshots/1/');
  });

  it('getTrend calls GET risk-snapshots/trend/ with months param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await snapshotAPI.getTrend(12);
    expect(api.get).toHaveBeenCalledWith('risk-snapshots/trend/', { params: { months: 12 } });
  });

  it('getTrend defaults to 6 months', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await snapshotAPI.getTrend();
    expect(api.get).toHaveBeenCalledWith('risk-snapshots/trend/', { params: { months: 6 } });
  });

  it('generateCurrent calls POST risk-snapshots/generate-current/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await snapshotAPI.generateCurrent();
    expect(api.post).toHaveBeenCalledWith('risk-snapshots/generate-current/');
  });
});

// ── threatLandscapeAPI ────────────────────────────────────────────────────────
describe('threatLandscapeAPI', () => {
  it('getDistribution calls GET threat-distribution/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await threatLandscapeAPI.getDistribution();
    expect(api.get).toHaveBeenCalledWith('threat-distribution/');
  });
});

// ── exceptionsAPI ─────────────────────────────────────────────────────────────
describe('exceptionsAPI', () => {
  it('getAll calls GET exceptions/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await exceptionsAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('exceptions/', { params: {} });
  });

  it('getById calls GET exceptions/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.getById(1);
    expect(api.get).toHaveBeenCalledWith('exceptions/1/');
  });

  it('create calls POST exceptions/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.create({ title: 'Exception' });
    expect(api.post).toHaveBeenCalledWith('exceptions/', { title: 'Exception' });
  });

  it('escalate calls POST exceptions/:id/escalate/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.escalate(1, 'notes');
    expect(api.post).toHaveBeenCalledWith('exceptions/1/escalate/', { analyst_notes: 'notes' });
  });

  it('resolve calls POST exceptions/:id/resolve/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.resolve(1, 'resolved');
    expect(api.post).toHaveBeenCalledWith('exceptions/1/resolve/', {
      analyst_notes: 'resolved',
    });
  });

  it('approve calls POST exceptions/:id/approve/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.approve(1, 'mgr notes', '2024-12-31');
    expect(api.post).toHaveBeenCalledWith('exceptions/1/approve/', {
      manager_notes: 'mgr notes',
      expiry_date: '2024-12-31',
    });
  });

  it('reject calls POST exceptions/:id/reject/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.reject(1, 'rejected');
    expect(api.post).toHaveBeenCalledWith('exceptions/1/reject/', { manager_notes: 'rejected' });
  });

  it('getByRisk passes risk param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await exceptionsAPI.getByRisk(5);
    expect(api.get).toHaveBeenCalledWith('exceptions/', { params: { risk: 5 } });
  });

  it('getStats calls GET exceptions/stats/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.getStats();
    expect(api.get).toHaveBeenCalledWith('exceptions/stats/');
  });

  it('getExpiringSoon passes expiring_soon param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await exceptionsAPI.getExpiringSoon();
    expect(api.get).toHaveBeenCalledWith('exceptions/', { params: { expiring_soon: 1 } });
  });

  it('markExpired calls POST exceptions/:id/expire/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await exceptionsAPI.markExpired(1);
    expect(api.post).toHaveBeenCalledWith('exceptions/1/expire/');
  });
});

// ── riskAppetiteAPI ───────────────────────────────────────────────────────────
describe('riskAppetiteAPI', () => {
  it('getActive calls GET risk-appetite/active/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await riskAppetiteAPI.getActive();
    expect(api.get).toHaveBeenCalledWith('risk-appetite/active/');
  });

  it('getViolations calls GET risk-appetite/violations/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAppetiteAPI.getViolations();
    expect(api.get).toHaveBeenCalledWith('risk-appetite/violations/');
  });

  it('getAll calls GET risk-appetite/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await riskAppetiteAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('risk-appetite/');
  });

  it('create calls POST risk-appetite/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await riskAppetiteAPI.create({ threshold: 5 });
    expect(api.post).toHaveBeenCalledWith('risk-appetite/', { threshold: 5 });
  });

  it('update calls PATCH risk-appetite/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await riskAppetiteAPI.update(1, { threshold: 3 });
    expect(api.patch).toHaveBeenCalledWith('risk-appetite/1/', { threshold: 3 });
  });
});

// ── kriAPI ────────────────────────────────────────────────────────────────────
describe('kriAPI', () => {
  it('getAll calls GET kris/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await kriAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('kris/', { params: {} });
  });

  it('get calls GET kris/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await kriAPI.get(1);
    expect(api.get).toHaveBeenCalledWith('kris/1/');
  });

  it('create calls POST kris/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await kriAPI.create({ name: 'KRI 1' });
    expect(api.post).toHaveBeenCalledWith('kris/', { name: 'KRI 1' });
  });

  it('update calls PATCH kris/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await kriAPI.update(1, { value: 5 });
    expect(api.patch).toHaveBeenCalledWith('kris/1/', { value: 5 });
  });

  it('delete calls DELETE kris/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await kriAPI.delete(1);
    expect(api.delete).toHaveBeenCalledWith('kris/1/');
  });

  it('recordMeasurement calls POST kris/:id/record-measurement/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await kriAPI.recordMeasurement(1, { value: 10 });
    expect(api.post).toHaveBeenCalledWith('kris/1/record-measurement/', { value: 10 });
  });

  it('getHistory calls GET kris/:id/history/ with months param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await kriAPI.getHistory(1, 6);
    expect(api.get).toHaveBeenCalledWith('kris/1/history/', { params: { months: 6 } });
  });

  it('getDashboard calls GET kris/dashboard/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await kriAPI.getDashboard();
    expect(api.get).toHaveBeenCalledWith('kris/dashboard/');
  });
});
