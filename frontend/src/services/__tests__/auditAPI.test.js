/**
 * Tests for auditAPI.js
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
import { auditAPI, auditChecklistAPI, evidenceRequestAPI } from '../auditAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── auditAPI ──────────────────────────────────────────────────────────────────
describe('auditAPI - Plans', () => {
  it('getPlans calls GET audits/plans/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getPlans();
    expect(api.get).toHaveBeenCalledWith('audits/plans/', { params: {} });
  });

  it('getPlans passes params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getPlans({ status: 'active' });
    expect(api.get).toHaveBeenCalledWith('audits/plans/', { params: { status: 'active' } });
  });

  it('getPlan calls GET audits/plans/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await auditAPI.getPlan(1);
    expect(api.get).toHaveBeenCalledWith('audits/plans/1/');
  });

  it('createPlan calls POST audits/plans/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditAPI.createPlan({ title: 'Annual Audit' });
    expect(api.post).toHaveBeenCalledWith('audits/plans/', { title: 'Annual Audit' });
  });

  it('updatePlan calls PATCH audits/plans/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await auditAPI.updatePlan(1, { title: 'Updated' });
    expect(api.patch).toHaveBeenCalledWith('audits/plans/1/', { title: 'Updated' });
  });

  it('deletePlan calls DELETE audits/plans/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await auditAPI.deletePlan(1);
    expect(api.delete).toHaveBeenCalledWith('audits/plans/1/');
  });

  it('updatePlanStatus calls PATCH audits/plans/:id/update-status/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await auditAPI.updatePlanStatus(1, 'completed');
    expect(api.patch).toHaveBeenCalledWith('audits/plans/1/update-status/', {
      status: 'completed',
    });
  });
});

describe('auditAPI - Findings', () => {
  it('getFindings calls GET audits/findings/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getFindings();
    expect(api.get).toHaveBeenCalledWith('audits/findings/', { params: {} });
  });

  it('getFinding calls GET audits/findings/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await auditAPI.getFinding(2);
    expect(api.get).toHaveBeenCalledWith('audits/findings/2/');
  });

  it('createFinding calls POST audits/findings/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditAPI.createFinding({ title: 'Finding' });
    expect(api.post).toHaveBeenCalledWith('audits/findings/', { title: 'Finding' });
  });

  it('updateFinding calls PATCH audits/findings/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await auditAPI.updateFinding(1, { severity: 'high' });
    expect(api.patch).toHaveBeenCalledWith('audits/findings/1/', { severity: 'high' });
  });

  it('deleteFinding calls DELETE audits/findings/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await auditAPI.deleteFinding(1);
    expect(api.delete).toHaveBeenCalledWith('audits/findings/1/');
  });

  it('convertToRisk calls POST audits/findings/:id/convert-to-risk/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditAPI.convertToRisk(3);
    expect(api.post).toHaveBeenCalledWith('audits/findings/3/convert-to-risk/');
  });
});

describe('auditAPI - Executions', () => {
  it('getExecutions calls GET audits/executions/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getExecutions();
    expect(api.get).toHaveBeenCalledWith('audits/executions/', { params: {} });
  });

  it('createExecution calls POST audits/executions/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditAPI.createExecution({ plan: 1 });
    expect(api.post).toHaveBeenCalledWith('audits/executions/', { plan: 1 });
  });
});

describe('auditAPI - Non-Conformities', () => {
  it('getNonConformities calls GET audits/non-conformities/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getNonConformities();
    expect(api.get).toHaveBeenCalledWith('audits/non-conformities/', { params: {} });
  });

  it('getNonConformity calls GET audits/non-conformities/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await auditAPI.getNonConformity(1);
    expect(api.get).toHaveBeenCalledWith('audits/non-conformities/1/');
  });

  it('createNonConformity calls POST audits/non-conformities/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditAPI.createNonConformity({ description: 'NC1' });
    expect(api.post).toHaveBeenCalledWith('audits/non-conformities/', { description: 'NC1' });
  });

  it('updateNonConformity calls PATCH audits/non-conformities/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await auditAPI.updateNonConformity(1, { status: 'resolved' });
    expect(api.patch).toHaveBeenCalledWith('audits/non-conformities/1/', { status: 'resolved' });
  });
});

describe('auditAPI - Evidence', () => {
  it('getEvidence calls GET audits/evidence/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditAPI.getEvidence();
    expect(api.get).toHaveBeenCalledWith('audits/evidence/', { params: {} });
  });

  it('uploadEvidence calls POST audits/evidence/ with multipart header', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const fd = new FormData();
    await auditAPI.uploadEvidence(fd);
    expect(api.post).toHaveBeenCalledWith('audits/evidence/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });

  it('deleteEvidence calls DELETE audits/evidence/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await auditAPI.deleteEvidence(1);
    expect(api.delete).toHaveBeenCalledWith('audits/evidence/1/');
  });
});

describe('auditAPI - Dashboard', () => {
  it('getDashboard calls GET audits/dashboard/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await auditAPI.getDashboard();
    expect(api.get).toHaveBeenCalledWith('audits/dashboard/');
  });
});

// ── auditChecklistAPI ─────────────────────────────────────────────────────────
describe('auditChecklistAPI', () => {
  it('getItems calls GET audit-checklist/ with execution param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await auditChecklistAPI.getItems(5);
    expect(api.get).toHaveBeenCalledWith('audit-checklist/', { params: { execution: 5 } });
  });

  it('updateItem calls PATCH audit-checklist/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await auditChecklistAPI.updateItem(1, { completed: true });
    expect(api.patch).toHaveBeenCalledWith('audit-checklist/1/', { completed: true });
  });

  it('bulkUpdate calls POST audit-checklist/bulk-update/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditChecklistAPI.bulkUpdate([{ id: 1 }]);
    expect(api.post).toHaveBeenCalledWith('audit-checklist/bulk-update/', {
      items: [{ id: 1 }],
    });
  });

  it('generateFromFramework calls POST audit-checklist/generate-from-framework/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await auditChecklistAPI.generateFromFramework(1, 2);
    expect(api.post).toHaveBeenCalledWith('audit-checklist/generate-from-framework/', {
      execution_id: 1,
      framework_id: 2,
    });
  });

  it('getProgress calls GET audit-checklist/progress/ with execution param', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await auditChecklistAPI.getProgress(3);
    expect(api.get).toHaveBeenCalledWith('audit-checklist/progress/', {
      params: { execution: 3 },
    });
  });
});

// ── evidenceRequestAPI ────────────────────────────────────────────────────────
describe('evidenceRequestAPI', () => {
  it('getAll calls GET evidence-requests/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await evidenceRequestAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('evidence-requests/', { params: {} });
  });

  it('create calls POST evidence-requests/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await evidenceRequestAPI.create({ title: 'Req1' });
    expect(api.post).toHaveBeenCalledWith('evidence-requests/', { title: 'Req1' });
  });

  it('respond calls PATCH evidence-requests/:id/respond/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await evidenceRequestAPI.respond(1, { files: [] });
    expect(api.patch).toHaveBeenCalledWith('evidence-requests/1/respond/', { files: [] });
  });

  it('getDashboard calls GET evidence-requests/dashboard/ with execution param', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await evidenceRequestAPI.getDashboard(2);
    expect(api.get).toHaveBeenCalledWith('evidence-requests/dashboard/', {
      params: { execution: 2 },
    });
  });

  it('getMyRequests calls GET evidence-requests/ with assigned_to_me param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await evidenceRequestAPI.getMyRequests();
    expect(api.get).toHaveBeenCalledWith('evidence-requests/', {
      params: { assigned_to_me: 'true' },
    });
  });
});
