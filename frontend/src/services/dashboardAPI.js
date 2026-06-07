/**
 * Dashboard & reporting APIs — dashboard, executiveReport, search.
 */
import { api } from './api';

export const dashboardAPI = {
  getSummary: () => api.get('dashboard/summary/'),
  invalidateCache: () => api.post('dashboard/invalidate-cache/'),
};

export const executiveReportAPI = {
  generate: (params = {}) => api.get('executive-report/', { params }).then((r) => r.data),
};

export const searchAPI = {
  search: (query, module = '', limit = 20) =>
    api.get('search/', { params: { q: query, module, limit } }),
};
