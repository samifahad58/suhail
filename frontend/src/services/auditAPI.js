/**
 * Audit management APIs — audit, auditChecklist, evidenceRequest.
 */
import { api } from './api';

export const auditAPI = {
  // Plans
  getPlans: (params = {}) => api.get('audits/plans/', { params }).then((r) => r.data),
  getPlan: (id) => api.get(`audits/plans/${id}/`).then((r) => r.data),
  createPlan: (data) => api.post('audits/plans/', data).then((r) => r.data),
  updatePlan: (id, data) => api.patch(`audits/plans/${id}/`, data).then((r) => r.data),
  deletePlan: (id) => api.delete(`audits/plans/${id}/`).then((r) => r.data),
  updatePlanStatus: (id, status) =>
    api.patch(`audits/plans/${id}/update-status/`, { status }).then((r) => r.data),

  // Findings
  getFindings: (params = {}) => api.get('audits/findings/', { params }).then((r) => r.data),
  getFinding: (id) => api.get(`audits/findings/${id}/`).then((r) => r.data),
  createFinding: (data) => api.post('audits/findings/', data).then((r) => r.data),
  updateFinding: (id, data) => api.patch(`audits/findings/${id}/`, data).then((r) => r.data),
  deleteFinding: (id) => api.delete(`audits/findings/${id}/`).then((r) => r.data),
  convertToRisk: (id) => api.post(`audits/findings/${id}/convert-to-risk/`).then((r) => r.data),

  // Executions
  getExecutions: (params = {}) => api.get('audits/executions/', { params }).then((r) => r.data),
  createExecution: (data) => api.post('audits/executions/', data).then((r) => r.data),

  // Non-Conformities
  getNonConformities: (params = {}) =>
    api.get('audits/non-conformities/', { params }).then((r) => r.data),
  getNonConformity: (id) => api.get(`audits/non-conformities/${id}/`).then((r) => r.data),
  createNonConformity: (data) => api.post('audits/non-conformities/', data).then((r) => r.data),
  updateNonConformity: (id, data) =>
    api.patch(`audits/non-conformities/${id}/`, data).then((r) => r.data),

  // Evidence
  getEvidence: (params = {}) => api.get('audits/evidence/', { params }).then((r) => r.data),
  uploadEvidence: (formData) =>
    api
      .post('audits/evidence/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  deleteEvidence: (id) => api.delete(`audits/evidence/${id}/`).then((r) => r.data),

  // Dashboard
  getDashboard: () => api.get('audits/dashboard/').then((r) => r.data),
};

export const auditChecklistAPI = {
  getItems: (executionId) =>
    api.get('audit-checklist/', { params: { execution: executionId } }).then((r) => r.data),
  updateItem: (id, data) => api.patch(`audit-checklist/${id}/`, data).then((r) => r.data),
  bulkUpdate: (items) => api.post('audit-checklist/bulk-update/', { items }).then((r) => r.data),
  generateFromFramework: (executionId, frameworkId) =>
    api
      .post('audit-checklist/generate-from-framework/', {
        execution_id: executionId,
        framework_id: frameworkId,
      })
      .then((r) => r.data),
  getProgress: (executionId) =>
    api
      .get('audit-checklist/progress/', { params: { execution: executionId } })
      .then((r) => r.data),
};

export const evidenceRequestAPI = {
  getAll: (params = {}) => api.get('evidence-requests/', { params }).then((r) => r.data),
  create: (data) => api.post('evidence-requests/', data).then((r) => r.data),
  respond: (id, data) => api.patch(`evidence-requests/${id}/respond/`, data).then((r) => r.data),
  getDashboard: (executionId) =>
    api
      .get('evidence-requests/dashboard/', { params: { execution: executionId } })
      .then((r) => r.data),
  getMyRequests: () =>
    api.get('evidence-requests/', { params: { assigned_to_me: 'true' } }).then((r) => r.data),
};
