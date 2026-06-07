import { describe, it, expect } from 'vitest';
import { handleApiError, apiUtils } from '../apiUtils';

describe('handleApiError', () => {
  it('handles auth error', () => {
    const result = handleApiError({ isAuthError: true });
    expect(result.type).toBe('auth');
    expect(result.action).toBe('redirect_to_login');
  });

  it('handles permission error', () => {
    const result = handleApiError({ isPermissionError: true });
    expect(result.type).toBe('permission');
  });

  it('handles not found error', () => {
    const result = handleApiError({ isNotFoundError: true });
    expect(result.type).toBe('not_found');
  });

  it('handles server error', () => {
    const result = handleApiError({ isServerError: true });
    expect(result.type).toBe('server');
  });

  it('handles network error', () => {
    const result = handleApiError({ isNetworkError: true });
    expect(result.type).toBe('network');
  });

  it('handles unknown error', () => {
    const result = handleApiError({ message: 'something broke' });
    expect(result.type).toBe('unknown');
    expect(result.message).toBe('something broke');
  });

  it('handles empty error object', () => {
    const result = handleApiError({});
    expect(result.type).toBe('unknown');
    expect(result.message).toBe('An error occurred');
  });
});

describe('apiUtils.transformRiskData', () => {
  it('returns null for null input', () => {
    expect(apiUtils.transformRiskData(null)).toBeNull();
  });

  it('returns null for non-object input', () => {
    expect(apiUtils.transformRiskData('string')).toBeNull();
    expect(apiUtils.transformRiskData(42)).toBeNull();
  });

  it('transforms API risk data correctly', () => {
    const apiRisk = {
      id: 1,
      risk_unique_id: 'RSK-001',
      risk_title: 'Test Risk',
      description: 'A test',
      inherent_score: 20,
      residual_score: 10,
      implementation_status: 'Open',
      due_date: '2025-12-31',
      treatment_strategy: 'Mitigate',
      owner_primary_name: 'John Doe',
    };

    const result = apiUtils.transformRiskData(apiRisk);
    expect(result.id).toBe(1);
    expect(result.riskId).toBe('RSK-001');
    expect(result.title).toBe('Test Risk');
    expect(result.inherentScore).toBe(20);
    expect(result.residualScore).toBe(10);
    expect(result.status).toBe('Open');
    expect(result.riskOwner).toBe('John Doe');
    expect(result.risk_level).toBe('Critical');
  });

  it('computes risk_level from inherent_score when no level provided', () => {
    expect(apiUtils.transformRiskData({ inherent_score: 20 }).risk_level).toBe('Critical');
    expect(apiUtils.transformRiskData({ inherent_score: 12 }).risk_level).toBe('High');
    expect(apiUtils.transformRiskData({ inherent_score: 7 }).risk_level).toBe('Medium');
    expect(apiUtils.transformRiskData({ inherent_score: 3 }).risk_level).toBe('Low');
  });
});

describe('apiUtils.transformAssetData', () => {
  it('returns null for null input', () => {
    expect(apiUtils.transformAssetData(null)).toBeNull();
  });

  it('transforms asset data', () => {
    const asset = { id: 1, name: 'Server', environment: 'Production' };
    const result = apiUtils.transformAssetData(asset);
    expect(result.id).toBe(1);
    expect(result.name).toBe('Server');
    expect(result.environment).toBe('Production');
  });
});

describe('apiUtils.handleError', () => {
  it('extracts message from response.data string', () => {
    const error = { response: { data: 'Bad request' } };
    expect(apiUtils.handleError(error)).toBe('Bad request');
  });

  it('extracts detail from response.data object', () => {
    const error = { response: { data: { detail: 'Not found' } } };
    expect(apiUtils.handleError(error)).toBe('Not found');
  });

  it('falls back to error.message', () => {
    const error = { message: 'Timeout' };
    expect(apiUtils.handleError(error)).toBe('Timeout');
  });

  it('returns default for empty error', () => {
    expect(apiUtils.handleError({})).toBe('Network error occurred');
  });
});

describe('apiUtils.unwrapList', () => {
  it('returns response.data when present', () => {
    expect(apiUtils.unwrapList({ data: [1, 2, 3] })).toEqual([1, 2, 3]);
  });

  it('returns response.value as fallback', () => {
    expect(apiUtils.unwrapList({ value: [4, 5] })).toEqual([4, 5]);
  });

  it('returns empty array for null', () => {
    expect(apiUtils.unwrapList(null)).toEqual([]);
  });
});

describe('apiUtils.formatDate', () => {
  it('returns empty string for falsy input', () => {
    expect(apiUtils.formatDate(null)).toBe('');
    expect(apiUtils.formatDate('')).toBe('');
    expect(apiUtils.formatDate(undefined)).toBe('');
  });

  it('formats a date string', () => {
    const result = apiUtils.formatDate('2025-06-15');
    expect(result).toBeTruthy();
    expect(typeof result).toBe('string');
  });
});
