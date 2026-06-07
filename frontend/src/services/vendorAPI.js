/**
 * TPRM (Third-Party Risk Management) API wrapper.
 * Backend endpoints live under /api/vendors/, /api/vendor-contracts/,
 * /api/vendor-assessments/, /api/vendor-findings/.
 */
import { api } from './api';

export const vendorAPI = {
  // ── Vendors ────────────────────────────────────────────────────────────────
  getVendors: (params = {}) => api.get('vendors/', { params }).then((r) => r.data),
  getVendor: (id) => api.get(`vendors/${id}/`).then((r) => r.data),
  createVendor: (data) => api.post('vendors/', data).then((r) => r.data),
  updateVendor: (id, data) => api.patch(`vendors/${id}/`, data).then((r) => r.data),
  deleteVendor: (id) => api.delete(`vendors/${id}/`).then((r) => r.data),
  getVendorStats: () => api.get('vendors/stats/').then((r) => r.data),

  // ── Contracts (nested + flat) ──────────────────────────────────────────────
  getVendorContracts: (vendorId) => api.get(`vendors/${vendorId}/contracts/`).then((r) => r.data),
  createVendorContract: (vendorId, data) =>
    api.post(`vendors/${vendorId}/contracts/`, data).then((r) => r.data),
  updateContract: (contractId, data) =>
    api.patch(`vendor-contracts/${contractId}/`, data).then((r) => r.data),
  deleteContract: (contractId) => api.delete(`vendor-contracts/${contractId}/`).then((r) => r.data),

  // ── Assessments (nested + flat) ────────────────────────────────────────────
  getVendorAssessments: (vendorId) =>
    api.get(`vendors/${vendorId}/assessments/`).then((r) => r.data),
  createVendorAssessment: (vendorId, data) =>
    api.post(`vendors/${vendorId}/assessments/`, data).then((r) => r.data),
  updateAssessment: (assessmentId, data) =>
    api.patch(`vendor-assessments/${assessmentId}/`, data).then((r) => r.data),
  submitAssessmentWizard: (assessmentId, answers) =>
    api.post(`vendor-assessments/${assessmentId}/submit-wizard/`, { answers }).then((r) => r.data),

  // ── Findings ───────────────────────────────────────────────────────────────
  getAllFindings: (params = {}) => api.get('vendor-findings/', { params }).then((r) => r.data),
  getAssessmentFindings: (assessmentId) =>
    api.get(`vendor-assessments/${assessmentId}/findings/`).then((r) => r.data),
  createAssessmentFinding: (assessmentId, data) =>
    api.post(`vendor-assessments/${assessmentId}/findings/`, data).then((r) => r.data),
  updateFinding: (findingId, data) =>
    api.patch(`vendor-findings/${findingId}/`, data).then((r) => r.data),
};

export default vendorAPI;
