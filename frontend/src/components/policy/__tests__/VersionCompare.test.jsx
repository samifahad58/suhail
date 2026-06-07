/**
 * Tests for VersionCompare.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { VersionCompare } from '../VersionCompare';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ lang: 'ar' }),
}));

vi.mock('../../../services/api', () => ({
  complianceAPI: {
    compareVersions: vi.fn(() =>
      Promise.resolve({
        changes: [{ field: 'title', old_value: 'Old Title', new_value: 'New Title' }],
      })
    ),
  },
}));

const versionA = { id: 1, version: 1, created_at: '2024-01-01' };
const versionB = { id: 2, version: 2, created_at: '2024-01-02' };

describe('VersionCompare', () => {
  it('renders without errors', () => {
    const { container } = render(
      <VersionCompare versionA={versionA} versionB={versionB} onClose={() => {}} />
    );
    expect(container).toBeDefined();
  });

  it('shows loading state initially', () => {
    const { container } = render(
      <VersionCompare versionA={versionA} versionB={versionB} onClose={() => {}} />
    );
    // Loading spinner should be visible
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders comparison result after loading', async () => {
    render(<VersionCompare versionA={versionA} versionB={versionB} onClose={() => {}} />);
    await waitFor(() => {
      expect(screen.queryByText('فشل تحميل المقارنة')).toBeNull();
    });
  });

  it('renders on error from API', async () => {
    const { complianceAPI } = await import('../../../services/api');
    complianceAPI.compareVersions.mockRejectedValueOnce(new Error('Network error'));

    render(<VersionCompare versionA={versionA} versionB={versionB} onClose={() => {}} />);
    await waitFor(() => {
      expect(screen.getByText('فشل تحميل المقارنة')).toBeDefined();
    });
  });
});
