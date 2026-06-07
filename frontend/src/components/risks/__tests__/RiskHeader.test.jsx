import { describe, it, expect, vi } from 'vitest';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders as render } from '../../../test/utils.jsx';
import RiskHeader from '../RiskHeader';

describe('RiskHeader', () => {
  const defaultProps = {
    setShowImportModal: vi.fn(),
    setShowCreateModal: vi.fn(),
    exportCsv: vi.fn(),
    exportExcel: vi.fn(),
  };

  it('renders page title', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText('Risk Register')).toBeTruthy();
  });

  it('renders subtitle text', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText(/Central view/i)).toBeTruthy();
  });

  it('renders Import CSV button', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText('Import CSV')).toBeTruthy();
  });

  it('renders Export CSV button', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText('Export CSV')).toBeTruthy();
  });

  it('renders Export Excel button', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText('Export Excel')).toBeTruthy();
  });

  it('renders Add Risk button', () => {
    render(<RiskHeader {...defaultProps} />);
    expect(screen.getByText(/Add Risk/i)).toBeTruthy();
  });

  it('clicking Import calls setShowImportModal(true)', () => {
    const setShowImportModal = vi.fn();
    render(<RiskHeader {...defaultProps} setShowImportModal={setShowImportModal} />);
    fireEvent.click(screen.getByText('Import CSV'));
    expect(setShowImportModal).toHaveBeenCalledWith(true);
  });

  it('clicking Export CSV calls exportCsv', () => {
    const exportCsv = vi.fn();
    render(<RiskHeader {...defaultProps} exportCsv={exportCsv} />);
    fireEvent.click(screen.getByText('Export CSV'));
    expect(exportCsv).toHaveBeenCalled();
  });

  it('clicking Export Excel calls exportExcel', () => {
    const exportExcel = vi.fn();
    render(<RiskHeader {...defaultProps} exportExcel={exportExcel} />);
    fireEvent.click(screen.getByText('Export Excel'));
    expect(exportExcel).toHaveBeenCalled();
  });

  it('clicking Add Risk calls setShowCreateModal(true)', () => {
    const setShowCreateModal = vi.fn();
    render(<RiskHeader {...defaultProps} setShowCreateModal={setShowCreateModal} />);
    fireEvent.click(screen.getByText(/Add Risk/i));
    expect(setShowCreateModal).toHaveBeenCalledWith(true);
  });

  it('renders without crashing with no props', () => {
    // All props are functions — should not crash if called, but won't crash on render
    const { container } = render(
      <RiskHeader
        setShowImportModal={() => {}}
        setShowCreateModal={() => {}}
        exportCsv={() => {}}
        exportExcel={() => {}}
      />
    );
    expect(container.firstChild).toBeTruthy();
  });
});
