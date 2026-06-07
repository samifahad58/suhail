/**
 * Tests for governanceAPI.js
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
import {
  acknowledgmentAPI,
  policyTemplateAPI,
  committeeAPI,
  strategyAPI,
  departmentAPI,
} from '../governanceAPI';

beforeEach(() => {
  vi.clearAllMocks();
});

// ── acknowledgmentAPI ─────────────────────────────────────────────────────────
describe('acknowledgmentAPI', () => {
  it('getAll calls GET policy-acknowledgments/ with params', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await acknowledgmentAPI.getAll({ policy: 1 });
    expect(api.get).toHaveBeenCalledWith('policy-acknowledgments/', { params: { policy: 1 } });
  });

  it('getMyPending calls GET policy-acknowledgments/my-pending/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await acknowledgmentAPI.getMyPending();
    expect(api.get).toHaveBeenCalledWith('policy-acknowledgments/my-pending/');
  });

  it('getSentByMe calls GET policy-acknowledgments/sent-by-me/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await acknowledgmentAPI.getSentByMe({ page: 1 });
    expect(api.get).toHaveBeenCalledWith('policy-acknowledgments/sent-by-me/', {
      params: { page: 1 },
    });
  });

  it('sendRequests calls POST policy-acknowledgments/send-requests/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.sendRequests({ users: [1, 2] });
    expect(api.post).toHaveBeenCalledWith('policy-acknowledgments/send-requests/', {
      users: [1, 2],
    });
  });

  it('acknowledge calls POST policy-acknowledgments/:id/acknowledge/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.acknowledge(1, 'Acknowledged');
    expect(api.post).toHaveBeenCalledWith('policy-acknowledgments/1/acknowledge/', {
      notes: 'Acknowledged',
    });
  });

  it('cancelRequest calls POST policy-acknowledgments/:id/cancel/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.cancelRequest(1);
    expect(api.post).toHaveBeenCalledWith('policy-acknowledgments/1/cancel/');
  });

  it('extendDeadline calls PATCH policy-acknowledgments/:id/extend-deadline/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.extendDeadline(1, '2025-12-31');
    expect(api.patch).toHaveBeenCalledWith('policy-acknowledgments/1/extend-deadline/', {
      due_date: '2025-12-31',
    });
  });

  it('sendReminders calls POST policy-acknowledgments/send-reminders/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.sendReminders(5);
    expect(api.post).toHaveBeenCalledWith('policy-acknowledgments/send-reminders/', {
      policy_id: 5,
    });
  });

  it('getStats calls GET policy-acknowledgments/stats/ with policy param', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.getStats(3);
    expect(api.get).toHaveBeenCalledWith('policy-acknowledgments/stats/', {
      params: { policy: 3 },
    });
  });

  it('getDashboard calls GET policy-acknowledgments/dashboard/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await acknowledgmentAPI.getDashboard();
    expect(api.get).toHaveBeenCalledWith('policy-acknowledgments/dashboard/');
  });
});

// ── policyTemplateAPI ─────────────────────────────────────────────────────────
describe('policyTemplateAPI', () => {
  it('getAll calls GET policy-templates/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await policyTemplateAPI.getAll({ category: 'security' });
    expect(api.get).toHaveBeenCalledWith('policy-templates/', { params: { category: 'security' } });
  });

  it('get calls GET policy-templates/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await policyTemplateAPI.get(1);
    expect(api.get).toHaveBeenCalledWith('policy-templates/1/');
  });

  it('useTemplate calls POST policy-templates/:id/use-template/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await policyTemplateAPI.useTemplate(1, { title: 'New Policy' });
    expect(api.post).toHaveBeenCalledWith('policy-templates/1/use-template/', {
      title: 'New Policy',
    });
  });
});

// ── committeeAPI ──────────────────────────────────────────────────────────────
describe('committeeAPI - Committees', () => {
  it('getAll calls GET committees/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await committeeAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('committees/', { params: {} });
  });

  it('get calls GET committees/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await committeeAPI.get(1);
    expect(api.get).toHaveBeenCalledWith('committees/1/');
  });

  it('create calls POST committees/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await committeeAPI.create({ name: 'Risk Committee' });
    expect(api.post).toHaveBeenCalledWith('committees/', { name: 'Risk Committee' });
  });

  it('update calls PATCH committees/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.update(1, { name: 'Updated' });
    expect(api.patch).toHaveBeenCalledWith('committees/1/', { name: 'Updated' });
  });

  it('remove calls DELETE committees/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await committeeAPI.remove(1);
    expect(api.delete).toHaveBeenCalledWith('committees/1/');
  });
});

describe('committeeAPI - Meetings', () => {
  it('getMeetings calls GET committee-meetings/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await committeeAPI.getMeetings();
    expect(api.get).toHaveBeenCalledWith('committee-meetings/', { params: {} });
  });

  it('getMeeting calls GET committee-meetings/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await committeeAPI.getMeeting(1);
    expect(api.get).toHaveBeenCalledWith('committee-meetings/1/');
  });

  it('createMeeting calls POST committee-meetings/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await committeeAPI.createMeeting({ date: '2025-01-01' });
    expect(api.post).toHaveBeenCalledWith('committee-meetings/', { date: '2025-01-01' });
  });

  it('updateMeeting calls PATCH committee-meetings/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.updateMeeting(1, { status: 'done' });
    expect(api.patch).toHaveBeenCalledWith('committee-meetings/1/', { status: 'done' });
  });

  it('deleteMeeting calls DELETE committee-meetings/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await committeeAPI.deleteMeeting(1);
    expect(api.delete).toHaveBeenCalledWith('committee-meetings/1/');
  });

  it('updateMeetingStatus calls PATCH committee-meetings/:id/update-status/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.updateMeetingStatus(1, 'cancelled');
    expect(api.patch).toHaveBeenCalledWith('committee-meetings/1/update-status/', {
      status: 'cancelled',
    });
  });

  it('saveMinutes calls PATCH committee-meetings/:id/save-minutes/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.saveMinutes(1, 'Meeting minutes text');
    expect(api.patch).toHaveBeenCalledWith('committee-meetings/1/save-minutes/', {
      minutes: 'Meeting minutes text',
    });
  });
});

describe('committeeAPI - Decisions', () => {
  it('getDecisions calls GET meeting-decisions/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await committeeAPI.getDecisions();
    expect(api.get).toHaveBeenCalledWith('meeting-decisions/', { params: {} });
  });

  it('createDecision calls POST meeting-decisions/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await committeeAPI.createDecision({ title: 'Decision' });
    expect(api.post).toHaveBeenCalledWith('meeting-decisions/', { title: 'Decision' });
  });

  it('updateDecision calls PATCH meeting-decisions/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.updateDecision(1, { status: 'approved' });
    expect(api.patch).toHaveBeenCalledWith('meeting-decisions/1/', { status: 'approved' });
  });

  it('deleteDecision calls DELETE meeting-decisions/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await committeeAPI.deleteDecision(1);
    expect(api.delete).toHaveBeenCalledWith('meeting-decisions/1/');
  });

  it('updateDecisionStatus calls PATCH meeting-decisions/:id/update-status/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await committeeAPI.updateDecisionStatus(1, { status: 'closed' });
    expect(api.patch).toHaveBeenCalledWith('meeting-decisions/1/update-status/', {
      status: 'closed',
    });
  });

  it('getDecisionsDashboard calls GET meeting-decisions/dashboard/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await committeeAPI.getDecisionsDashboard();
    expect(api.get).toHaveBeenCalledWith('meeting-decisions/dashboard/', { params: {} });
  });
});

// ── strategyAPI ───────────────────────────────────────────────────────────────
describe('strategyAPI', () => {
  it('getObjectives calls GET strategic-objectives/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await strategyAPI.getObjectives();
    expect(api.get).toHaveBeenCalledWith('strategic-objectives/');
  });

  it('getObjective calls GET strategic-objectives/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await strategyAPI.getObjective(1);
    expect(api.get).toHaveBeenCalledWith('strategic-objectives/1/');
  });

  it('createObjective calls POST strategic-objectives/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await strategyAPI.createObjective({ title: 'Reduce Risk' });
    expect(api.post).toHaveBeenCalledWith('strategic-objectives/', { title: 'Reduce Risk' });
  });

  it('updateObjective calls PATCH strategic-objectives/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await strategyAPI.updateObjective(1, { progress: 50 });
    expect(api.patch).toHaveBeenCalledWith('strategic-objectives/1/', { progress: 50 });
  });

  it('deleteObjective calls DELETE strategic-objectives/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await strategyAPI.deleteObjective(1);
    expect(api.delete).toHaveBeenCalledWith('strategic-objectives/1/');
  });

  it('updateProgress calls PATCH strategic-objectives/:id/update-progress/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await strategyAPI.updateProgress(1, { progress: 75 });
    expect(api.patch).toHaveBeenCalledWith('strategic-objectives/1/update-progress/', {
      progress: 75,
    });
  });
});

// ── departmentAPI ─────────────────────────────────────────────────────────────
describe('departmentAPI', () => {
  it('getAll calls GET departments/', async () => {
    api.get.mockResolvedValueOnce({ data: [] });
    await departmentAPI.getAll();
    expect(api.get).toHaveBeenCalledWith('departments/', { params: {} });
  });

  it('getTree calls GET departments/tree/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await departmentAPI.getTree();
    expect(api.get).toHaveBeenCalledWith('departments/tree/');
  });

  it('get calls GET departments/:id/', async () => {
    api.get.mockResolvedValueOnce({ data: {} });
    await departmentAPI.get(1);
    expect(api.get).toHaveBeenCalledWith('departments/1/');
  });

  it('create calls POST departments/', async () => {
    api.post.mockResolvedValueOnce({ data: {} });
    await departmentAPI.create({ name: 'IT' });
    expect(api.post).toHaveBeenCalledWith('departments/', { name: 'IT' });
  });

  it('update calls PATCH departments/:id/', async () => {
    api.patch.mockResolvedValueOnce({ data: {} });
    await departmentAPI.update(1, { name: 'IT Dept' });
    expect(api.patch).toHaveBeenCalledWith('departments/1/', { name: 'IT Dept' });
  });

  it('remove calls DELETE departments/:id/', async () => {
    api.delete.mockResolvedValueOnce({ data: null });
    await departmentAPI.remove(1);
    expect(api.delete).toHaveBeenCalledWith('departments/1/');
  });
});
