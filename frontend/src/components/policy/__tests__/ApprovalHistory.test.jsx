/**
 * Tests for ApprovalHistory.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ApprovalHistory } from '../ApprovalHistory';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ t: (key) => key, lang: 'ar' }),
}));

describe('ApprovalHistory', () => {
  it('renders without errors', () => {
    const { container } = render(<ApprovalHistory approvals={[]} loading={false} />);
    expect(container).toBeDefined();
  });

  it('shows loading spinner when loading is true', () => {
    const { container } = render(<ApprovalHistory approvals={[]} loading={true} />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('shows no history message when empty', () => {
    render(<ApprovalHistory approvals={[]} loading={false} />);
    expect(screen.getByText('policies.noApprovalHistory')).toBeDefined();
  });

  it('shows no history message when approvals is null', () => {
    render(<ApprovalHistory approvals={null} loading={false} />);
    expect(screen.getByText('policies.noApprovalHistory')).toBeDefined();
  });

  it('renders approval items', () => {
    const approvals = [
      {
        id: 1,
        status: 'approved',
        approver_name: 'John Doe',
        level: 1,
        level_display: 'Level 1',
        status_display: 'Approved',
        decided_at: '2024-01-01',
        comments: '',
      },
    ];
    render(<ApprovalHistory approvals={approvals} loading={false} />);
    expect(screen.getByText('John Doe')).toBeDefined();
  });

  it('renders comments when present', () => {
    const approvals = [
      {
        id: 1,
        status: 'approved',
        approver_name: 'Jane',
        level: 1,
        level_display: 'L1',
        status_display: 'OK',
        decided_at: null,
        comments: 'Looks good',
      },
    ];
    render(<ApprovalHistory approvals={approvals} loading={false} />);
    expect(screen.getByText(/"Looks good"/)).toBeDefined();
  });

  it('renders pending decision text when decided_at is null', () => {
    const approvals = [
      {
        id: 1,
        status: 'pending',
        approver_name: 'Bob',
        level: 1,
        level_display: 'L1',
        status_display: 'Pending',
        decided_at: null,
        comments: '',
      },
    ];
    render(<ApprovalHistory approvals={approvals} loading={false} />);
    expect(screen.getByText('policies.pendingDecision')).toBeDefined();
  });

  it('renders multiple approval items', () => {
    const approvals = [
      {
        id: 1,
        status: 'approved',
        approver_name: 'Alice',
        level: 1,
        level_display: 'L1',
        status_display: 'Approved',
        decided_at: '2024-01-01',
        comments: '',
      },
      {
        id: 2,
        status: 'rejected',
        approver_name: 'Bob',
        level: 2,
        level_display: 'L2',
        status_display: 'Rejected',
        decided_at: '2024-01-02',
        comments: '',
      },
    ];
    render(<ApprovalHistory approvals={approvals} loading={false} />);
    expect(screen.getByText('Alice')).toBeDefined();
    expect(screen.getByText('Bob')).toBeDefined();
  });
});
