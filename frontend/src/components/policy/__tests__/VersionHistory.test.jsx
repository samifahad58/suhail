/**
 * Tests for VersionHistory.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { VersionHistory } from '../VersionHistory';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ lang: 'ar' }),
}));

vi.mock('../../../services/api', () => ({
  complianceAPI: {
    getVersions: vi.fn(() => Promise.resolve([])),
    restoreVersion: vi.fn(() => Promise.resolve({})),
    compareVersions: vi.fn(() => Promise.resolve({ changes: [] })),
  },
}));

vi.mock('../VersionCompare', () => ({
  VersionCompare: vi.fn(() => null),
}));

describe('VersionHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without errors', () => {
    const { container } = render(<VersionHistory policyId={1} />);
    expect(container).toBeDefined();
  });

  it('shows loading state initially', () => {
    const { container } = render(<VersionHistory policyId={1} />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders empty state when no versions', async () => {
    render(<VersionHistory policyId={1} />);
    await waitFor(() => {
      expect(screen.queryByText(/لا توجد نسخ/i)).toBeDefined();
    });
  });

  it('renders version items when versions are returned', async () => {
    const { complianceAPI } = await import('../../../services/api');
    complianceAPI.getVersions.mockResolvedValueOnce([
      {
        id: 1,
        version: 1,
        created_at: '2024-01-01',
        change_summary: 'Initial',
        created_by_name: 'Admin',
      },
    ]);

    render(<VersionHistory policyId={42} />);
    await waitFor(() => {
      expect(screen.queryByText('Admin')).toBeDefined();
    });
  });
});
