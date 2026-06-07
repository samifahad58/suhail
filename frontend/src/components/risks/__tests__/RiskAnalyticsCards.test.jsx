import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '../../../test/utils.jsx';
import RiskAnalyticsCards from '../RiskAnalyticsCards';

const defaultAnalytics = {
  byStatus: [
    { label: 'Open', count: 5 },
    { label: 'Closed', count: 3 },
  ],
  byOwner: [{ label: 'Admin', count: 4 }],
  byLevel: [
    { label: 'High', count: 2 },
    { label: 'Low', count: 6 },
  ],
};

const defaultKpis = {
  total: 8,
  overdue: 2,
  highInherent: 3,
  highResidual: 1,
};

describe('RiskAnalyticsCards', () => {
  it('renders without crashing', () => {
    const { container } = render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(container.firstChild).toBeTruthy();
  });

  it('shows appError banner', () => {
    render(
      <RiskAnalyticsCards
        appError="Server error"
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('Server error')).toBeTruthy();
  });

  it('shows error banner', () => {
    render(
      <RiskAnalyticsCards
        error="Something went wrong"
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('Something went wrong')).toBeTruthy();
  });

  it('shows importParseError banner', () => {
    render(
      <RiskAnalyticsCards
        importParseError="CSV parse failed"
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('CSV parse failed')).toBeTruthy();
  });

  it('shows no banners when no errors', () => {
    const { container } = render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    // No red banners — should not have border-red elements
    expect(container.querySelector('.border-red-200')).toBeNull();
  });

  it('renders byStatus items', () => {
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('Open')).toBeTruthy();
    expect(screen.getByText('Closed')).toBeTruthy();
  });

  it('renders byOwner items', () => {
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('Admin')).toBeTruthy();
  });

  it('renders byLevel items', () => {
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('High')).toBeTruthy();
  });

  it('shows total KPI', () => {
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('8')).toBeTruthy();
  });

  it('shows Overdue label', () => {
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(screen.getByText('Overdue')).toBeTruthy();
  });

  it('calls applyAnalyticsFilter when status item clicked', () => {
    const applyAnalyticsFilter = vi.fn();
    render(
      <RiskAnalyticsCards
        analytics={defaultAnalytics}
        computedKpis={defaultKpis}
        applyAnalyticsFilter={applyAnalyticsFilter}
      />
    );
    fireEvent.click(screen.getByText('Open'));
    expect(applyAnalyticsFilter).toHaveBeenCalledWith({ type: 'status', value: 'Open' });
  });

  it('renders with empty analytics', () => {
    const { container } = render(
      <RiskAnalyticsCards
        analytics={{ byStatus: [], byOwner: [], byLevel: [] }}
        computedKpis={{ total: 0, overdue: 0, highInherent: 0, highResidual: 0 }}
        applyAnalyticsFilter={vi.fn()}
      />
    );
    expect(container.firstChild).toBeTruthy();
  });
});
