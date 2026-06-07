/**
 * Tests for Reports.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import Reports from '../Reports';

vi.mock('../../dashboard/Heatmap', () => ({
  default: vi.fn(({ risks }) => <div data-testid="heatmap">Heatmap({risks?.length || 0})</div>),
}));

describe('Reports', () => {
  it('renders without errors', () => {
    const { container } = render(<Reports />);
    expect(container).toBeDefined();
  });

  it('renders the reports heading', () => {
    render(<Reports />);
    expect(screen.getByText('التقارير – مصفوفة المخاطر والملخص')).toBeDefined();
  });

  it('renders the Heatmap component', () => {
    render(<Reports risks={[]} />);
    expect(screen.getByTestId('heatmap')).toBeDefined();
  });

  it('renders risk distribution section', () => {
    render(<Reports />);
    expect(screen.getByText('توزيع المستويات (NFCRM)')).toBeDefined();
  });

  it('renders with empty risks array', () => {
    render(<Reports risks={[]} />);
    // Should show counts as 0
    const zeros = screen.getAllByText('0');
    expect(zeros.length).toBeGreaterThan(0);
  });

  it('renders with risks data', () => {
    const risks = [
      { id: 1, score: 22 }, // Catastrophic (21–25)
      { id: 2, score: 16 }, // High        (16–20)
      { id: 3, score: 10 }, // Moderate    (10–15)
    ];
    render(<Reports risks={risks} />);
    // One risk lands in each of Catastrophic, High, Moderate — so the count
    // "1" should appear in three distinct buckets. getByText would now throw
    // ("multiple elements"); use getAllByText to assert the distribution.
    const ones = screen.getAllByText('1');
    expect(ones.length).toBe(3);
    // No "undefined" bucket should leak through after the RISK_LEVELS fix.
    expect(screen.queryByText(/^undefined/)).toBeNull();
    expect(screen.queryByText('NaN')).toBeNull();
  });
});
