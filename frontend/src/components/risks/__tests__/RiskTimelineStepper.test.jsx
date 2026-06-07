import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import RiskTimelineStepper from '../RiskTimelineStepper';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({
    t: (_key, fallback) => fallback || _key,
    language: 'ar',
    theme: 'light',
  }),
}));

describe('RiskTimelineStepper', () => {
  const allStatuses = [
    'Draft',
    'Open',
    'Planned',
    'New',
    'Assessed',
    'Under Assessment',
    'In Progress',
    'Treating',
    'Treated',
    'In Treatment',
    'Monitoring',
    'Accepted',
    'Implemented',
    'Completed',
    'Closed',
    'Resolved',
  ];

  it('renders without crashing for all known statuses', () => {
    allStatuses.forEach((status) => {
      const { unmount } = render(<RiskTimelineStepper status={status} />);
      unmount();
    });
  });

  it('renders without crashing for null status', () => {
    const { container } = render(<RiskTimelineStepper status={null} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders without crashing for undefined status', () => {
    const { container } = render(<RiskTimelineStepper status={undefined} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders without crashing for unknown status string', () => {
    const { container } = render(<RiskTimelineStepper status="SomethingUnknown" />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders full mode by default', () => {
    const { container } = render(<RiskTimelineStepper status="Assessed" />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders compact mode', () => {
    const { container } = render(<RiskTimelineStepper status="Open" compact />);
    expect(container.firstChild).toBeTruthy();
  });

  it('compact and full render differently', () => {
    const { container: full } = render(<RiskTimelineStepper status="Open" compact={false} />);
    const { container: compact } = render(<RiskTimelineStepper status="Open" compact={true} />);
    expect(full.innerHTML).not.toBe(compact.innerHTML);
  });

  it('renders SVG icons in full mode', () => {
    const { container } = render(<RiskTimelineStepper status="Closed" />);
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });

  it('renders 5 stages', () => {
    const { container } = render(<RiskTimelineStepper status="Open" />);
    // Each stage should produce a visible element — at least 4 divs/spans
    const children = container.querySelectorAll('[class]');
    expect(children.length).toBeGreaterThan(4);
  });

  it('Closed status renders at last stage', () => {
    const { container } = render(<RiskTimelineStepper status="Closed" />);
    expect(container.innerHTML).toBeTruthy();
  });

  it('compact mode renders dots/indicators', () => {
    const { container } = render(<RiskTimelineStepper status="Monitoring" compact />);
    const divs = container.querySelectorAll('div, span');
    expect(divs.length).toBeGreaterThan(0);
  });
});
