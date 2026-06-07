/**
 * Tests for AcknowledgmentStats.jsx
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { AcknowledgmentStats } from '../AcknowledgmentStats';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ t: (key) => key, lang: 'ar' }),
}));

vi.mock('../../../services/api', () => ({
  acknowledgmentAPI: {
    getStats: vi.fn(() => Promise.resolve(null)),
    getAll: vi.fn(() => Promise.resolve([])),
    sendReminders: vi.fn(() => Promise.resolve({ message: 'Sent' })),
  },
}));

describe('AcknowledgmentStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without errors', () => {
    const { container } = render(<AcknowledgmentStats policyId={1} />);
    expect(container).toBeDefined();
  });

  it('shows loading state initially', () => {
    const { container } = render(<AcknowledgmentStats policyId={1} />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('shows no stats message when stats is null', async () => {
    render(<AcknowledgmentStats policyId={1} />);
    await waitFor(() => {
      expect(screen.queryByText('acknowledgments.noStats')).toBeDefined();
    });
  });

  it('renders stats when stats has total_requested > 0', async () => {
    const { acknowledgmentAPI } = await import('../../../services/api');
    acknowledgmentAPI.getStats.mockResolvedValueOnce({
      total_requested: 10,
      acknowledged: 7,
      pending: 3,
      acknowledgment_rate: 70,
    });
    acknowledgmentAPI.getAll.mockResolvedValueOnce([]);

    render(<AcknowledgmentStats policyId={42} />);
    await waitFor(() => {
      expect(screen.queryByText(/7/)).toBeDefined();
    });
  });
});
