/**
 * Risk management APIs — risk, asset, library, assessment, criteria,
 * riskRegister, treatment, snapshot, threatLandscape, exceptions, KRI.
 */
import { api } from './api';

export const riskAPI = {
  getRisks: async (params = {}) => {
    const response = await api.get('risks/', { params });
    return response.data;
  },
  getRisk: async (id) => {
    const response = await api.get(`risks/${id}/`);
    return response.data;
  },
  createRisk: async (riskData) => {
    const cleanData = { ...(riskData || {}) };
    delete cleanData.inherent_score;
    delete cleanData.residual_score;
    delete cleanData.inherent_level;
    const response = await api.post('risks/', cleanData);
    return response.data;
  },
  updateRisk: async (id, riskData) => {
    const response = await api.put(`risks/${id}/`, riskData);
    return response.data;
  },
  patchRisk: async (id, riskData) => {
    const response = await api.patch(`risks/${id}/`, riskData);
    return response.data;
  },
  deleteRisk: async (id) => {
    const response = await api.delete(`risks/${id}/`);
    return response.data;
  },
  getRisksByStatus: async (status) => {
    const response = await api.get('risks/', { params: { status } });
    return response.data;
  },
  getOverdueRisks: async () => {
    const response = await api.get('risks/', { params: { overdue_only: 'true' } });
    return response.data;
  },
  getMyRisks: async () => {
    const response = await api.get('risks/', { params: { my_risks: 'true' } });
    return response.data;
  },
  calculateScore: async ({ likelihood, impact, control_effectiveness } = {}) => {
    const response = await api.post('risks/calculate-score/', {
      likelihood,
      impact,
      ...(control_effectiveness !== undefined ? { control_effectiveness } : {}),
    });
    return response.data;
  },
};

export const assetAPI = {
  getAssets: async (params = {}) => {
    const response = await api.get('assets/', { params });
    return response.data;
  },
  getAsset: async (id) => {
    const response = await api.get(`assets/${id}/`);
    return response.data;
  },
  createAsset: async (assetData) => {
    const response = await api.post('assets/', assetData);
    return response.data;
  },
  updateAsset: async (id, assetData) => {
    const response = await api.put(`assets/${id}/`, assetData);
    return response.data;
  },
  deleteAsset: async (id) => {
    const response = await api.delete(`assets/${id}/`);
    return response.data;
  },
  getAssetsByEnvironment: async (environment) => {
    const response = await api.get('assets/', { params: { environment } });
    return response.data;
  },
  getCriticalAssets: async () => {
    const response = await api.get('assets/', { params: { asset_value__gte: 4 } });
    return response.data;
  },
};

export const libraryAPI = {
  getLibraryItems: async (params = {}) => {
    const response = await api.get('risk-library/', { params });
    return response.data;
  },
  createLibraryItem: async (itemData) => {
    const response = await api.post('risk-library/', itemData);
    return response.data;
  },
  searchByCategory: async (category) => {
    const response = await api.get('risk-library/', { params: { category } });
    return response.data;
  },
  createRiskFromLibrary: async (libraryId, data) => {
    const response = await api.post(`risk-library/${libraryId}/create-risk/`, data);
    return response.data;
  },
};

export const riskAssessmentAPI = {
  getAssessments: async (params = {}) => {
    const response = await api.get('risk-assessments/', { params });
    return response.data;
  },
  getAssessment: async (id) => {
    const response = await api.get(`risk-assessments/${id}/`);
    return response.data;
  },
  createAssessment: async (assessmentData) => {
    const response = await api.post('risk-assessments/', assessmentData);
    return response.data;
  },
  updateAssessment: async (id, assessmentData) => {
    const response = await api.put(`risk-assessments/${id}/`, assessmentData);
    return response.data;
  },
  deleteAssessment: async (id) => {
    const response = await api.delete(`risk-assessments/${id}/`);
    return response.data;
  },
  calculateRiskScore: async (assetId, likelihood) => {
    const response = await api.post('risk-assessments/calculate-score/', { assetId, likelihood });
    return response.data;
  },
  getAssessmentsByAsset: async (assetId) => {
    const response = await api.get('risk-assessments/', { params: { asset_id: assetId } });
    return response.data;
  },
  updateAssessmentStatus: async (id, status) => {
    const response = await api.patch(`risk-assessments/${id}/status/`, { status });
    return response.data;
  },
  getAssessmentStats: async () => {
    const response = await api.get('risk-assessments/stats/');
    return response.data;
  },
};

export const assessmentAPI = {
  createAssessment: async (assessmentData) => {
    const response = await api.post('assessments/', assessmentData);
    return response.data;
  },
  getAssessments: async (params = {}) => {
    const response = await api.get('assessments/', { params });
    return response.data;
  },
  getAssessment: async (id) => {
    const response = await api.get(`assessments/${id}/`);
    return response.data;
  },
  updateAssessment: async (id, assessmentData) => {
    const response = await api.put(`assessments/${id}/`, assessmentData);
    return response.data;
  },
  deleteAssessment: async (id) => {
    const response = await api.delete(`assessments/${id}/`);
    return response.data;
  },
  getAssessmentsByRisk: async (riskId) => {
    const response = await api.get('assessments/', { params: { risk_id: riskId } });
    return response.data;
  },
};

export const criteriaAPI = {
  getLikelihoodCriteria: async () => {
    const response = await api.get('likelihood-criteria/');
    return response.data;
  },
  getImpactCriteria: async () => {
    const response = await api.get('impact-criteria/');
    return response.data;
  },
};

export const assessmentListAPI = {
  getAll: async () => {
    const response = await api.get('assessments/');
    return response.data;
  },
  deleteBatch: async (batchId) => {
    const response = await api.delete(`assessments/?batch=${encodeURIComponent(batchId)}`);
    return response.data;
  },
};

export const riskRegisterAPI = {
  getAll: async (params = {}) => {
    const response = await api.get('risks/', { params });
    return response.data;
  },
  getById: async (id) => {
    const response = await api.get(`risks/${id}/`);
    return response.data;
  },
  create: async (data) => {
    const response = await api.post('risks/', data);
    return response.data;
  },
  patch: async (id, data) => {
    const response = await api.patch(`risks/${id}/`, data);
    return response.data;
  },
  update: async (id, data) => {
    const response = await api.put(`risks/${id}/`, data);
    return response.data;
  },
  delete: async (id) => {
    await api.delete(`risks/${id}/`);
  },
  getByCriticalLevel: () => riskRegisterAPI.getAll({ risk_level: 'critical' }),
  getMyRisks: () => riskRegisterAPI.getAll({ my_risks: 'true' }),
  getOverdue: () => riskRegisterAPI.getAll({ overdue_only: 'true' }),
  bulkUpdate: (data) => api.post('risks/bulk-update/', data).then((r) => r.data),
};

export const treatmentAPI = {
  getTreatments: async (params = {}) => {
    const response = await api.get('treatment-plans/', { params });
    return response.data;
  },
  getMyTreatments: async () => {
    const response = await api.get('treatment-plans/', { params: { my_tasks: 'true' } });
    return response.data;
  },
  getTreatment: async (id) => {
    const response = await api.get(`treatment-plans/${id}/`);
    return response.data;
  },
  createTreatment: async (data) => {
    const response = await api.post('treatment-plans/', data);
    return response.data;
  },
  updateTreatment: async (id, data) => {
    const response = await api.put(`treatment-plans/${id}/`, data);
    return response.data;
  },
  patchTreatment: async (id, data) => {
    const response = await api.patch(`treatment-plans/${id}/`, data);
    return response.data;
  },
  deleteTreatment: async (id) => {
    await api.delete(`treatment-plans/${id}/`);
  },
  getDashboard: async () => {
    const response = await api.get('treatment-plans/dashboard/');
    return response.data;
  },
  approve: async (id, data = {}) => {
    const response = await api.post(`treatment-plans/${id}/approve/`, data);
    return response.data;
  },
  reject: async (id, data) => {
    const response = await api.post(`treatment-plans/${id}/reject/`, data);
    return response.data;
  },
  requestRevision: async (id, data) => {
    const response = await api.post(`treatment-plans/${id}/request-revision/`, data);
    return response.data;
  },
  getDecisions: async (id) => {
    const response = await api.get(`treatment-plans/${id}/decisions/`);
    return response.data;
  },
  bulkUpdate: (data) => api.post('treatment-plans/bulk-update/', data).then((r) => r.data),
};

export const snapshotAPI = {
  getAll: async () => {
    const response = await api.get('risk-snapshots/');
    return response.data;
  },
  createSnapshot: async ({ period, label, purpose }) => {
    const response = await api.post('risk-snapshots/create_snapshot/', { period, label, purpose });
    return response.data;
  },
  compare: async (id) => {
    const response = await api.get(`risk-snapshots/${id}/compare/`);
    return response.data;
  },
  delete: async (id) => {
    await api.delete(`risk-snapshots/${id}/`);
  },
  getTrend: async (months = 6) => {
    const response = await api.get('risk-snapshots/trend/', { params: { months } });
    return response.data;
  },
  generateCurrent: async () => {
    const response = await api.post('risk-snapshots/generate-current/');
    return response.data;
  },
};

export const threatLandscapeAPI = {
  getDistribution: async () => {
    const response = await api.get('threat-distribution/');
    return response.data;
  },
};

export const exceptionsAPI = {
  getAll: (params = {}) => api.get('exceptions/', { params }).then((r) => r.data),
  getById: (id) => api.get(`exceptions/${id}/`).then((r) => r.data),
  create: (data) => api.post('exceptions/', data).then((r) => r.data),
  escalate: (id, analyst_notes = '') =>
    api.post(`exceptions/${id}/escalate/`, { analyst_notes }).then((r) => r.data),
  resolve: (id, analyst_notes = '') =>
    api.post(`exceptions/${id}/resolve/`, { analyst_notes }).then((r) => r.data),
  approve: (id, manager_notes = '', expiry_date = null) =>
    api.post(`exceptions/${id}/approve/`, { manager_notes, expiry_date }).then((r) => r.data),
  reject: (id, manager_notes = '') =>
    api.post(`exceptions/${id}/reject/`, { manager_notes }).then((r) => r.data),
  getByRisk: (riskId) => api.get('exceptions/', { params: { risk: riskId } }).then((r) => r.data),
  getStats: () => api.get('exceptions/stats/').then((r) => r.data),
  getExpiringSoon: () =>
    api.get('exceptions/', { params: { expiring_soon: 1 } }).then((r) => r.data),
  markExpired: (id) => api.post(`exceptions/${id}/expire/`).then((r) => r.data),
};

export const riskAppetiteAPI = {
  getActive: () => api.get('risk-appetite/active/').then((r) => r.data),
  getViolations: () => api.get('risk-appetite/violations/').then((r) => r.data),
  getAll: () => api.get('risk-appetite/').then((r) => r.data),
  create: (data) => api.post('risk-appetite/', data).then((r) => r.data),
  update: (id, data) => api.patch(`risk-appetite/${id}/`, data).then((r) => r.data),
};

export const kriAPI = {
  getAll: (params = {}) => api.get('kris/', { params }).then((r) => r.data),
  get: (id) => api.get(`kris/${id}/`).then((r) => r.data),
  create: (data) => api.post('kris/', data).then((r) => r.data),
  update: (id, data) => api.patch(`kris/${id}/`, data).then((r) => r.data),
  delete: (id) => api.delete(`kris/${id}/`).then((r) => r.data),
  recordMeasurement: (id, data) =>
    api.post(`kris/${id}/record-measurement/`, data).then((r) => r.data),
  getHistory: (id, months = 12) =>
    api.get(`kris/${id}/history/`, { params: { months } }).then((r) => r.data),
  getDashboard: () => api.get('kris/dashboard/').then((r) => r.data),
};
