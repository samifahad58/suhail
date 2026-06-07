/**
 * API utility functions — error handling, data transformation.
 */

export const handleApiError = (error) => {
  if (error.isAuthError) {
    return {
      type: 'auth',
      message: 'Authentication required. Please log in again.',
      action: 'redirect_to_login',
    };
  }
  if (error.isPermissionError) {
    return {
      type: 'permission',
      message: error.userMessage || 'Insufficient permissions',
      action: 'show_error',
    };
  }
  if (error.isNotFoundError) {
    return {
      type: 'not_found',
      message: error.userMessage || 'Resource not found',
      action: 'show_error',
    };
  }
  if (error.isServerError) {
    return {
      type: 'server',
      message: error.userMessage || 'Server error occurred',
      action: 'show_error',
    };
  }
  if (error.isNetworkError) {
    return {
      type: 'network',
      message: error.userMessage || 'Network error',
      action: 'show_error',
    };
  }
  return {
    type: 'unknown',
    message: error.message || 'An error occurred',
    action: 'show_error',
  };
};

export const apiUtils = {
  transformRiskData: (apiRisk) => {
    if (!apiRisk || typeof apiRisk !== 'object') {
      return null;
    }
    return {
      id: apiRisk.id || apiRisk.risk_unique_id,
      risk_unique_id: apiRisk.risk_unique_id,
      riskId: apiRisk.risk_unique_id || apiRisk.id,
      title: apiRisk.risk_title || apiRisk.title,
      description: apiRisk.description,
      inherent_score: apiRisk.inherent_score,
      residual_score: apiRisk.residual_score,
      inherentScore: apiRisk.inherent_score,
      residualScore: apiRisk.residual_score,
      status: apiRisk.implementation_status || apiRisk.status,
      due_date: apiRisk.due_date,
      dueDate: apiRisk.due_date,
      created_at: apiRisk.created_at,
      updated_at: apiRisk.updated_at,
      risk_level:
        apiRisk.inherent_level ||
        (apiRisk.inherent_score >= 16
          ? 'Critical'
          : apiRisk.inherent_score >= 10
            ? 'High'
            : apiRisk.inherent_score >= 5
              ? 'Medium'
              : 'Low'),
      residual_level:
        apiRisk.residual_level ||
        (apiRisk.residual_score >= 16
          ? 'Critical'
          : apiRisk.residual_score >= 10
            ? 'High'
            : apiRisk.residual_score >= 5
              ? 'Medium'
              : 'Low'),
      risk_reduction: apiRisk.risk_reduction || 0,
      days_open: apiRisk.days_open || 0,
      is_overdue: apiRisk.is_overdue || false,
      treatment_strategy: apiRisk.treatment_strategy,
      treatmentStrategy: apiRisk.treatment_strategy,
      asset: apiRisk.asset_name || apiRisk.asset,
      risk_owner: apiRisk.owner_primary_name || apiRisk.risk_owner || apiRisk.owner_primary,
      riskOwner: apiRisk.owner_primary_name || apiRisk.risk_owner || null,
      inherent_likelihood: apiRisk.inherent_likelihood,
      inherent_impact: apiRisk.inherent_impact,
      residual_likelihood: apiRisk.residual_likelihood,
      residual_impact: apiRisk.residual_impact,
      // Aliases used by Heatmap.jsx and other components expecting 'likelihood'/'impact'
      likelihood: apiRisk.inherent_likelihood ?? apiRisk.likelihood,
      impact: apiRisk.inherent_impact ?? apiRisk.impact,
      score: apiRisk.inherent_score ?? apiRisk.score,
      treatment_plans: apiRisk.treatment_plans || [],
      evidence_files: apiRisk.evidence_files || [],
      library_reference: apiRisk.library_reference,
      owner_primary: apiRisk.owner_primary,
      owner_primary_name: apiRisk.owner_primary_name,
    };
  },

  handleError: (error) => {
    if (error.response?.data) {
      return typeof error.response.data === 'string'
        ? error.response.data
        : error.response.data.detail || error.message || 'Unknown error occurred';
    } else if (error.message) {
      return error.message;
    } else {
      return 'Network error occurred';
    }
  },

  transformAssetData: (apiAsset) => {
    if (!apiAsset || typeof apiAsset !== 'object') {
      return null;
    }
    return {
      id: apiAsset.id,
      name: apiAsset.name,
      description: apiAsset.description,
      environment: apiAsset.environment,
      classification: apiAsset.classification,
      confidentiality: apiAsset.confidentiality,
      integrity: apiAsset.integrity,
      availability: apiAsset.availability,
      owner: apiAsset.owner,
      asset_criticality: apiAsset.asset_criticality,
      created_at: apiAsset.created_at,
      updated_at: apiAsset.updated_at,
    };
  },

  unwrapList: (response) => {
    return response?.data || response?.value || [];
  },

  formatDate: (dateString) => {
    if (!dateString) return '';
    return new Date(dateString).toLocaleDateString();
  },
};
