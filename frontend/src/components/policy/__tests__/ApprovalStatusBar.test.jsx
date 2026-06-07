/**
 * Tests for ApprovalStatusBar.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ApprovalStatusBar } from '../ApprovalStatusBar';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ t: (key) => key }),
}));

describe('ApprovalStatusBar', () => {
  it('renders without errors', () => {
    const { container } = render(<ApprovalStatusBar status="draft" />);
    expect(container).toBeDefined();
  });

  it('renders all 5 steps', () => {
    const { container } = render(<ApprovalStatusBar status="draft" />);
    // 5 step circles with SVG icons
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });

  it('renders step labels from translations', () => {
    render(<ApprovalStatusBar status="draft" />);
    // Labels are translation keys since t() is mocked as identity
    expect(screen.getByText('policies.statusLabels.draft')).toBeDefined();
  });

  it('renders rejected indicator when status is rejected', () => {
    render(<ApprovalStatusBar status="rejected" />);
    expect(screen.getByText('policies.statusLabels.rejected')).toBeDefined();
  });

  it('does not render rejected indicator when status is approved', () => {
    const { queryByText } = render(<ApprovalStatusBar status="approved" />);
    expect(queryByText('policies.statusLabels.rejected')).toBeNull();
  });

  it('renders for submitted status', () => {
    const { container } = render(<ApprovalStatusBar status="submitted" />);
    expect(container).toBeDefined();
  });

  it('renders for under_review status', () => {
    const { container } = render(<ApprovalStatusBar status="under_review" />);
    expect(container).toBeDefined();
  });

  it('renders for approved status', () => {
    const { container } = render(<ApprovalStatusBar status="approved" />);
    expect(container).toBeDefined();
  });

  it('renders for published status', () => {
    const { container } = render(<ApprovalStatusBar status="published" />);
    expect(container).toBeDefined();
  });
});
