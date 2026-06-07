/**
 * Tests for complianceAPI.js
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
import { complianceAPI, controlLibraryAPI, gapAnalysisAPI } from '../complianceAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── complianceAPI ─────────────────────────────────────────────────────────────
describe('complianceAPI', () => {
  it('getLegislators calls GET legislators/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getLegislators();
    expect(api.get).toHaveBeenCalledWith('legislators/');
  });

  it('getFrameworks calls GET compliance-frameworks/ with params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getFrameworks({ active: true });
    expect(api.get).toHaveBeenCalledWith('compliance-frameworks/', { params: { active: true } });
  });

  it('getECCControls calls GET ecc-controls/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getECCControls({ domain: 'access' });
    expect(api.get).toHaveBeenCalledWith('ecc-controls/', { params: { domain: 'access' } });
  });

  it('updateECCControl calls PATCH ecc-controls/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await complianceAPI.updateECCControl(2, { status: 'compliant' });
    expect(api.patch).toHaveBeenCalledWith('ecc-controls/2/', { status: 'compliant' });
  });

  it('getECCStats calls GET ecc-stats/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await complianceAPI.getECCStats({ framework: 1 });
    expect(api.get).toHaveBeenCalledWith('ecc-stats/', { params: { framework: 1 } });
  });

  it('getDomains calls GET compliance-domains/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getDomains();
    expect(api.get).toHaveBeenCalledWith('compliance-domains/', { params: undefined });
  });

  it('getSubdomains calls GET compliance-subdomains/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getSubdomains({ domain: 1 });
    expect(api.get).toHaveBeenCalledWith('compliance-subdomains/', { params: { domain: 1 } });
  });

  it('getPolicies calls GET policies/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getPolicies();
    expect(api.get).toHaveBeenCalledWith('policies/');
  });

  it('getPolicy calls GET policies/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await complianceAPI.getPolicy(1);
    expect(api.get).toHaveBeenCalledWith('policies/1/');
  });

  it('createPolicy calls POST policies/ with plain object', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.createPolicy({ title: 'Policy 1' });
    expect(api.post).toHaveBeenCalledWith('policies/', { title: 'Policy 1' }, {});
  });

  it('createPolicy calls POST with multipart header for FormData', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const fd = new FormData();
    await complianceAPI.createPolicy(fd);
    expect(api.post).toHaveBeenCalledWith('policies/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });

  it('updatePolicy calls PATCH policies/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await complianceAPI.updatePolicy(1, { title: 'Updated' });
    expect(api.patch).toHaveBeenCalledWith('policies/1/', { title: 'Updated' }, {});
  });

  it('deletePolicy calls DELETE policies/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await complianceAPI.deletePolicy(1);
    expect(api.delete).toHaveBeenCalledWith('policies/1/');
  });

  it('submitForApproval calls POST policies/:id/submit/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.submitForApproval(1, { notes: 'submit' });
    expect(api.post).toHaveBeenCalledWith('policies/1/submit/', { notes: 'submit' });
  });

  it('approve calls POST policies/:id/approve/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.approve(1, { notes: 'approved' });
    expect(api.post).toHaveBeenCalledWith('policies/1/approve/', { notes: 'approved' });
  });

  it('reject calls POST policies/:id/reject/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.reject(1, { reason: 'no' });
    expect(api.post).toHaveBeenCalledWith('policies/1/reject/', { reason: 'no' });
  });

  it('returnForReview calls POST policies/:id/return-for-review/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.returnForReview(1, { notes: 'revise' });
    expect(api.post).toHaveBeenCalledWith('policies/1/return-for-review/', { notes: 'revise' });
  });

  it('publish calls POST policies/:id/publish/ with change_summary', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.publish(1, 'v2 update');
    expect(api.post).toHaveBeenCalledWith('policies/1/publish/', {
      change_summary: 'v2 update',
    });
  });

  it('publish uses empty string by default', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.publish(1);
    expect(api.post).toHaveBeenCalledWith('policies/1/publish/', { change_summary: '' });
  });

  it('getApprovalHistory calls GET policies/:id/approval-history/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getApprovalHistory(1);
    expect(api.get).toHaveBeenCalledWith('policies/1/approval-history/');
  });

  it('getNotifications calls GET policy-notifications/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getNotifications();
    expect(api.get).toHaveBeenCalledWith('policy-notifications/');
  });

  it('markNotificationRead calls POST policy-notifications/:id/mark-read/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.markNotificationRead(1);
    expect(api.post).toHaveBeenCalledWith('policy-notifications/1/mark-read/');
  });

  it('getReviewAlerts calls GET policies/review-alerts/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getReviewAlerts();
    expect(api.get).toHaveBeenCalledWith('policies/review-alerts/');
  });

  it('getSoACC calls GET compliance-controls/soa/ with framework param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getSoACC(2);
    expect(api.get).toHaveBeenCalledWith('compliance-controls/soa/', {
      params: { framework: 2 },
    });
  });

  it('getVersions calls GET policy-versions/ with policy param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await complianceAPI.getVersions(3);
    expect(api.get).toHaveBeenCalledWith('policy-versions/', { params: { policy: 3 } });
  });

  it('getVersion calls GET policy-versions/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await complianceAPI.getVersion(5);
    expect(api.get).toHaveBeenCalledWith('policy-versions/5/');
  });

  it('restoreVersion calls POST policy-versions/:id/restore/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await complianceAPI.restoreVersion(2);
    expect(api.post).toHaveBeenCalledWith('policy-versions/2/restore/');
  });

  it('compareVersions calls GET policy-versions/compare/ with version params', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await complianceAPI.compareVersions(1, 2);
    expect(api.get).toHaveBeenCalledWith('policy-versions/compare/', {
      params: { version_a: 1, version_b: 2 },
    });
  });
});

// ── controlLibraryAPI ─────────────────────────────────────────────────────────
describe('controlLibraryAPI', () => {
  it('getDocuments calls GET control-library/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await controlLibraryAPI.getDocuments();
    expect(api.get).toHaveBeenCalledWith('control-library/');
  });

  it('getEntries calls GET control-library/:id/entries/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await controlLibraryAPI.getEntries(1);
    expect(api.get).toHaveBeenCalledWith('control-library/1/entries/', { params: {} });
  });

  it('upload calls POST control-library/upload/ with multipart', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    const fd = new FormData();
    await controlLibraryAPI.upload(fd);
    expect(api.post).toHaveBeenCalledWith('control-library/upload/', fd, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });

  it('deleteDocument calls DELETE control-library/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await controlLibraryAPI.deleteDocument(1);
    expect(api.delete).toHaveBeenCalledWith('control-library/1/');
  });
});

// ── gapAnalysisAPI ────────────────────────────────────────────────────────────
describe('gapAnalysisAPI', () => {
  it('getData calls GET gap-analysis/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await gapAnalysisAPI.getData();
    expect(api.get).toHaveBeenCalledWith('gap-analysis/', { params: {} });
  });

  it('getByFramework passes framework param', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await gapAnalysisAPI.getByFramework(2);
    expect(api.get).toHaveBeenCalledWith('gap-analysis/', { params: { framework: 2 } });
  });
});
