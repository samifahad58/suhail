/**
 * Governance APIs — acknowledgment, policyTemplate, committee, strategy, department.
 */
import { api } from './api';

export const acknowledgmentAPI = {
  getAll: (params) => api.get('policy-acknowledgments/', { params }).then((r) => r.data),
  getMyPending: () => api.get('policy-acknowledgments/my-pending/').then((r) => r.data),
  getSentByMe: (params) =>
    api.get('policy-acknowledgments/sent-by-me/', { params }).then((r) => r.data),
  sendRequests: (data) =>
    api.post('policy-acknowledgments/send-requests/', data).then((r) => r.data),
  acknowledge: (id, notes) =>
    api.post(`policy-acknowledgments/${id}/acknowledge/`, { notes }).then((r) => r.data),
  cancelRequest: (id) => api.post(`policy-acknowledgments/${id}/cancel/`).then((r) => r.data),
  extendDeadline: (id, dueDate) =>
    api
      .patch(`policy-acknowledgments/${id}/extend-deadline/`, { due_date: dueDate })
      .then((r) => r.data),
  sendReminders: (policyId) =>
    api.post('policy-acknowledgments/send-reminders/', { policy_id: policyId }).then((r) => r.data),
  getStats: (policyId) =>
    api.get('policy-acknowledgments/stats/', { params: { policy: policyId } }).then((r) => r.data),
  getDashboard: () => api.get('policy-acknowledgments/dashboard/').then((r) => r.data),
};

export const policyTemplateAPI = {
  getAll: (params) => api.get('policy-templates/', { params }).then((r) => r.data),
  get: (id) => api.get(`policy-templates/${id}/`).then((r) => r.data),
  useTemplate: (id, data) =>
    api.post(`policy-templates/${id}/use-template/`, data).then((r) => r.data),
};

export const committeeAPI = {
  // Committees
  getAll: (params = {}) => api.get('committees/', { params }).then((r) => r.data),
  get: (id) => api.get(`committees/${id}/`).then((r) => r.data),
  create: (data) => api.post('committees/', data).then((r) => r.data),
  update: (id, data) => api.patch(`committees/${id}/`, data).then((r) => r.data),
  remove: (id) => api.delete(`committees/${id}/`),

  // Meetings
  getMeetings: (params = {}) => api.get('committee-meetings/', { params }).then((r) => r.data),
  getMeeting: (id) => api.get(`committee-meetings/${id}/`).then((r) => r.data),
  createMeeting: (data) => api.post('committee-meetings/', data).then((r) => r.data),
  updateMeeting: (id, data) => api.patch(`committee-meetings/${id}/`, data).then((r) => r.data),
  deleteMeeting: (id) => api.delete(`committee-meetings/${id}/`),
  updateMeetingStatus: (id, status) =>
    api.patch(`committee-meetings/${id}/update-status/`, { status }).then((r) => r.data),
  saveMinutes: (id, minutes) =>
    api.patch(`committee-meetings/${id}/save-minutes/`, { minutes }).then((r) => r.data),

  // Decisions
  getDecisions: (params = {}) => api.get('meeting-decisions/', { params }).then((r) => r.data),
  createDecision: (data) => api.post('meeting-decisions/', data).then((r) => r.data),
  updateDecision: (id, data) => api.patch(`meeting-decisions/${id}/`, data).then((r) => r.data),
  deleteDecision: (id) => api.delete(`meeting-decisions/${id}/`),
  updateDecisionStatus: (id, data) =>
    api.patch(`meeting-decisions/${id}/update-status/`, data).then((r) => r.data),
  getDecisionsDashboard: (params = {}) =>
    api.get('meeting-decisions/dashboard/', { params }).then((r) => r.data),
};

export const strategyAPI = {
  getObjectives: () => api.get('strategic-objectives/').then((r) => r.data),
  getObjective: (id) => api.get(`strategic-objectives/${id}/`).then((r) => r.data),
  createObjective: (data) => api.post('strategic-objectives/', data).then((r) => r.data),
  updateObjective: (id, data) => api.patch(`strategic-objectives/${id}/`, data).then((r) => r.data),
  deleteObjective: (id) => api.delete(`strategic-objectives/${id}/`).then((r) => r.data),
  updateProgress: (id, data) =>
    api.patch(`strategic-objectives/${id}/update-progress/`, data).then((r) => r.data),
};

export const departmentAPI = {
  getAll: (params = {}) => api.get('departments/', { params }).then((r) => r.data),
  getTree: () => api.get('departments/tree/').then((r) => r.data),
  get: (id) => api.get(`departments/${id}/`).then((r) => r.data),
  create: (data) => api.post('departments/', data).then((r) => r.data),
  update: (id, data) => api.patch(`departments/${id}/`, data).then((r) => r.data),
  remove: (id) => api.delete(`departments/${id}/`).then((r) => r.data),
};
