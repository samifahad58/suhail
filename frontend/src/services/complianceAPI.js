/**
 * Compliance APIs — compliance, controlEvidence, controlLibrary, gapAnalysis.
 */
import { api } from './api';

export const complianceAPI = {
  getLegislators: () => api.get('legislators/').then((r) => r.data),
  getFrameworks: (params) => api.get('compliance-frameworks/', { params }).then((r) => r.data),
  // ECC-2024 dedicated ComplianceControl endpoints
  getECCControls: (params) => api.get('ecc-controls/', { params }).then((r) => r.data),
  updateECCControl: (id, data) => api.patch(`ecc-controls/${id}/`, data).then((r) => r.data),
  getECCStats: (params) => api.get('ecc-stats/', { params }).then((r) => r.data),
  getDomains: (params) => api.get('compliance-domains/', { params }).then((r) => r.data),
  getSubdomains: (params) => api.get('compliance-subdomains/', { params }).then((r) => r.data),
  getPolicies: () => api.get('policies/').then((r) => r.data),
  getPolicy: (id) => api.get(`policies/${id}/`).then((r) => r.data),
  createPolicy: (data) =>
    api
      .post(
        'policies/',
        data,
        data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {}
      )
      .then((r) => r.data),
  updatePolicy: (id, data) =>
    api
      .patch(
        `policies/${id}/`,
        data,
        data instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : {}
      )
      .then((r) => r.data),
  deletePolicy: (id) => api.delete(`policies/${id}/`).then((r) => r.data),

  // Workflow actions
  submitForApproval: (id, data) => api.post(`policies/${id}/submit/`, data).then((r) => r.data),
  approve: (id, data) => api.post(`policies/${id}/approve/`, data).then((r) => r.data),
  reject: (id, data) => api.post(`policies/${id}/reject/`, data).then((r) => r.data),
  returnForReview: (id, data) =>
    api.post(`policies/${id}/return-for-review/`, data).then((r) => r.data),
  publish: (id, changeSummary = '') =>
    api.post(`policies/${id}/publish/`, { change_summary: changeSummary }).then((r) => r.data),
  getApprovalHistory: (id) => api.get(`policies/${id}/approval-history/`).then((r) => r.data),

  // Notifications
  getNotifications: () => api.get('policy-notifications/').then((r) => r.data),
  markNotificationRead: (id) =>
    api.post(`policy-notifications/${id}/mark-read/`).then((r) => r.data),

  // Review alerts
  getReviewAlerts: () => api.get('policies/review-alerts/').then((r) => r.data),

  // Evidence repository (Phase 1)
  listEvidence: (params) => api.get('compliance-evidence/', { params }).then((r) => r.data),
  getEvidence: (id) => api.get(`compliance-evidence/${id}/`).then((r) => r.data),
  getEvidenceUsage: (id) => api.get(`compliance-evidence/${id}/usage/`).then((r) => r.data),
  reviewEvidence: (id) => api.post(`compliance-evidence/${id}/review/`).then((r) => r.data),
  deleteEvidence: (id) => api.delete(`compliance-evidence/${id}/`).then((r) => r.data),
  updateEvidence: (id, data) => api.patch(`compliance-evidence/${id}/`, data).then((r) => r.data),
  uploadEvidence: (formData) =>
    api
      .post('compliance-evidence/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  downloadEvidenceUrl: (id) => `/api/compliance-evidence/${id}/download/`,

  // Per-control evidence linking
  listControlEvidence: (controlId) =>
    api.get(`compliance-controls/${controlId}/evidence/`).then((r) => r.data),
  linkEvidenceToControl: (controlId, evidenceIds, opts = {}) =>
    api
      .post(`compliance-controls/${controlId}/evidence/link/`, {
        evidence_ids: evidenceIds,
        is_primary: !!opts.isPrimary,
        notes: opts.notes || '',
      })
      .then((r) => r.data),
  uploadEvidenceToControl: (controlId, formData) =>
    api
      .post(`compliance-controls/${controlId}/evidence/upload/`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  unlinkEvidenceFromControl: (controlId, evidenceId) =>
    api.delete(`compliance-controls/${controlId}/evidence/${evidenceId}/`).then((r) => r.data),
  bulkLinkEvidence: (controlIds, evidenceIds) =>
    api
      .post('compliance-evidence/bulk-link/', {
        control_ids: controlIds,
        evidence_ids: evidenceIds,
      })
      .then((r) => r.data),

  // Statement of Applicability — sourced from ComplianceControl.
  getSoACC: (frameworkId) =>
    api.get('compliance-controls/soa/', { params: { framework: frameworkId } }).then((r) => r.data),

  // Version control
  getVersions: (policyId) =>
    api.get('policy-versions/', { params: { policy: policyId } }).then((r) => r.data),
  getVersion: (id) => api.get(`policy-versions/${id}/`).then((r) => r.data),
  restoreVersion: (id) => api.post(`policy-versions/${id}/restore/`).then((r) => r.data),
  compareVersions: (vAId, vBId) =>
    api
      .get('policy-versions/compare/', { params: { version_a: vAId, version_b: vBId } })
      .then((r) => r.data),
};

// Removed: controlEvidenceAPI (legacy `control-evidence/` endpoint). Its
// only consumer — components/compliance/ControlEvidencePanel.jsx — was
// orphaned after the Phase-1 evidence repo (0054) renamed ControlEvidence
// → SecurityControlEvidence and replaced it with the through-model
// ControlEvidence M2M + /api/evidence/. Removed in the Phase-C cleanup.

export const controlLibraryAPI = {
  getDocuments: () => api.get('control-library/').then((r) => r.data),
  getEntries: (id, params = {}) =>
    api.get(`control-library/${id}/entries/`, { params }).then((r) => r.data),
  upload: (formData) =>
    api
      .post('control-library/upload/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),
  deleteDocument: (id) => api.delete(`control-library/${id}/`),
};

export const gapAnalysisAPI = {
  getData: (params = {}) => api.get('gap-analysis/', { params }).then((r) => r.data),
  getByFramework: (id) =>
    api.get('gap-analysis/', { params: { framework: id } }).then((r) => r.data),
};
