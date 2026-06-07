/**
 * Tests for ReportsKpiCard.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReportsKpiCard } from '../ReportsKpiCard';
import { TrendingUp } from 'lucide-react';

describe('ReportsKpiCard', () => {
  it('renders without errors', () => {
    const { container } = render(<ReportsKpiCard />);
    expect(container).toBeDefined();
  });

  it('renders title', () => {
    render(<ReportsKpiCard title="Total Risks" value={42} />);
    expect(screen.getByText('Total Risks')).toBeDefined();
  });

  it('renders value', () => {
    render(<ReportsKpiCard title="Count" value={99} />);
    expect(screen.getByText('99')).toBeDefined();
  });

  it('renders description when provided', () => {
    render(<ReportsKpiCard title="T" value={1} description="Some description" />);
    expect(screen.getByText('Some description')).toBeDefined();
  });

  it('renders positive delta with up arrow', () => {
    render(<ReportsKpiCard title="T" value={1} delta={15} />);
    expect(screen.getByText('↑ 15%')).toBeDefined();
  });

  it('renders negative delta with down arrow', () => {
    render(<ReportsKpiCard title="T" value={1} delta={-10} />);
    expect(screen.getByText('↓ 10%')).toBeDefined();
  });

  it('renders zero delta with dash', () => {
    render(<ReportsKpiCard title="T" value={1} delta={0} />);
    expect(screen.getByText('—')).toBeDefined();
  });

  it('renders custom deltaLabel when provided', () => {
    render(<ReportsKpiCard title="T" value={1} delta={5} deltaLabel="+5 this month" />);
    expect(screen.getByText('+5 this month')).toBeDefined();
  });

  it('renders export button when onExport provided', () => {
    const onExport = vi.fn();
    render(<ReportsKpiCard title="T" value={1} onExport={onExport} />);
    expect(screen.getByRole('button', { name: 'Export report' })).toBeDefined();
  });

  it('calls onExport when export button clicked', () => {
    const onExport = vi.fn();
    render(<ReportsKpiCard title="T" value={1} onExport={onExport} />);
    fireEvent.click(screen.getByRole('button', { name: 'Export report' }));
    expect(onExport).toHaveBeenCalled();
  });

  it('does not render export button when onExport not provided', () => {
    render(<ReportsKpiCard title="T" value={1} />);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders icon when provided', () => {
    render(<ReportsKpiCard title="T" value={1} icon={TrendingUp} />);
    const { container } = render(<ReportsKpiCard title="T" value={1} icon={TrendingUp} />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders children when provided', () => {
    render(
      <ReportsKpiCard title="T" value={1}>
        <span>child content</span>
      </ReportsKpiCard>
    );
    expect(screen.getByText('child content')).toBeDefined();
  });

  it('applies accent variant class', () => {
    const { container } = render(<ReportsKpiCard title="T" value={1} variant="accent" />);
    const cls = container.firstChild.getAttribute('class') || '';
    expect(cls).toContain('border-sky-300');
  });

  it('applies default variant class', () => {
    const { container } = render(<ReportsKpiCard title="T" value={1} />);
    const cls = container.firstChild.getAttribute('class') || '';
    expect(cls).toContain('border-slate-200');
  });
});
