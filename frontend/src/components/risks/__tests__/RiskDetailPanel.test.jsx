import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '../../../test/utils.jsx';
import RiskDetailPanel from '../RiskDetailPanel';

// Use the real UIProvider via renderWithProviders so translation keys resolve
// (previous inline useUI mock returned the raw key, breaking every text
// assertion like 'Details' / 'Inherent' / 'Prev' / 'Next').

// RiskTimelineStepper is mocked because it's a heavyweight child unrelated
// to this panel's assertions.
vi.mock('../RiskTimelineStepper', () => ({
  default: ({ status }) => <div data-testid="timeline">{status}</div>,
}));

const mockRisk = {
  id: '1',
  riskId: 'R-001',
  title: 'Test Risk Title',
  description: 'Test description',
  asset: 'Server',
  riskOwner: 'Admin',
  status: 'Open',
  inherentScore: 15,
  residualScore: 10,
  treatmentStrategy: 'Mitigate',
  dueDate: '2026-06-01',
};

const defaultProps = {
  selectedRisk: mockRisk,
  canPrev: true,
  canNext: true,
  selectPrev: vi.fn(),
  selectNext: vi.fn(),
  setSelectedRiskId: vi.fn(),
  copyRiskId: vi.fn(),
};

describe('RiskDetailPanel', () => {
  it('renders without crashing', () => {
    const { container } = render(<RiskDetailPanel {...defaultProps} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders Details heading', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Details')).toBeTruthy();
  });

  it('renders risk title', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Test Risk Title')).toBeTruthy();
  });

  it('renders risk ID', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('R-001')).toBeTruthy();
  });

  it('renders asset name', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Server')).toBeTruthy();
  });

  it('renders risk owner', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Admin')).toBeTruthy();
  });

  it('renders inherent score label', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Inherent')).toBeTruthy();
  });

  it('renders Prev button when canPrev', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Prev')).toBeTruthy();
  });

  it('renders Next button when canNext', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Next')).toBeTruthy();
  });

  it('clicking Prev calls selectPrev', () => {
    const selectPrev = vi.fn();
    render(<RiskDetailPanel {...defaultProps} selectPrev={selectPrev} />);
    fireEvent.click(screen.getByText('Prev'));
    expect(selectPrev).toHaveBeenCalled();
  });

  it('clicking Next calls selectNext', () => {
    const selectNext = vi.fn();
    render(<RiskDetailPanel {...defaultProps} selectNext={selectNext} />);
    fireEvent.click(screen.getByText('Next'));
    expect(selectNext).toHaveBeenCalled();
  });

  it('Prev is disabled when canPrev is false', () => {
    render(<RiskDetailPanel {...defaultProps} canPrev={false} />);
    const prev = screen.getByText('Prev');
    expect(prev.closest('button').disabled).toBe(true);
  });

  it('Next is disabled when canNext is false', () => {
    render(<RiskDetailPanel {...defaultProps} canNext={false} />);
    const next = screen.getByText('Next');
    expect(next.closest('button').disabled).toBe(true);
  });

  it('renders empty state when no selectedRisk', () => {
    const { container } = render(<RiskDetailPanel {...defaultProps} selectedRisk={null} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders RiskTimelineStepper mock', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByTestId('timeline')).toBeTruthy();
  });

  it('renders treatment strategy', () => {
    render(<RiskDetailPanel {...defaultProps} />);
    expect(screen.getByText('Mitigate')).toBeTruthy();
  });
});
