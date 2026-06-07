/**
 * Tests for Dashboard.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import Dashboard from '../Dashboard';

// Mock Heatmap to avoid complex chart dependencies
vi.mock('../Heatmap', () => ({
  default: vi.fn(({ risks }) => (
    <div data-testid="heatmap">Heatmap({risks?.length || 0} risks)</div>
  )),
}));

describe('Dashboard', () => {
  it('renders without errors', () => {
    const { container } = render(<Dashboard />);
    expect(container).toBeDefined();
  });

  it('renders KPI for open risks', () => {
    render(<Dashboard risks={[]} risksCount={5} />);
    expect(screen.getByText('5')).toBeDefined();
  });

  it('renders KPI with computed risks.length when risksCount is not provided', () => {
    const risks = [{ id: 1 }, { id: 2 }, { id: 3 }];
    render(<Dashboard risks={risks} />);
    expect(screen.getByText('3')).toBeDefined();
  });

  it('renders library count KPI', () => {
    render(<Dashboard libraryCount={12} />);
    expect(screen.getByText('12')).toBeDefined();
  });

  it('renders default library count 0 when not provided', () => {
    const { getAllByText } = render(<Dashboard />);
    // 0 appears as overdueCount default and libraryCount default
    const zeros = getAllByText('0');
    expect(zeros.length).toBeGreaterThan(0);
  });

  it('renders the Heatmap component', () => {
    render(<Dashboard risks={[]} />);
    expect(screen.getByTestId('heatmap')).toBeDefined();
  });

  it('renders overdue warning when overdueCount > 0', () => {
    render(<Dashboard overdueCount={3} />);
    expect(screen.getByText('إجراءات متأخرة تتطلب المتابعة')).toBeDefined();
  });

  it('does not render overdue warning when overdueCount is 0', () => {
    const { queryByText } = render(<Dashboard overdueCount={0} />);
    expect(queryByText('إجراءات متأخرة تتطلب المتابعة')).toBeNull();
  });

  it('shows correct overdue count in warning message', () => {
    render(<Dashboard overdueCount={7} />);
    expect(screen.getByText(/7 عنصر/)).toBeDefined();
  });

  it('renders all 4 KPI figures', () => {
    render(<Dashboard risks={[]} risksCount={1} libraryCount={2} overdueCount={0} />);
    const figures = screen.getAllByRole('figure');
    expect(figures.length).toBe(4);
  });
});
