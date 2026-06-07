import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { RiskBadge } from '../RiskBadge';

describe('RiskBadge', () => {
  it('renders risk level text', () => {
    render(<RiskBadge level="High" score={20} />);
    expect(screen.getByText(/High/)).toBeInTheDocument();
  });

  it('shows score when showScore is true (default)', () => {
    render(<RiskBadge level="High" score={20} />);
    expect(screen.getByText(/20/)).toBeInTheDocument();
  });

  it('hides score when showScore is false', () => {
    render(<RiskBadge level="High" score={20} showScore={false} />);
    expect(screen.getByText('High')).toBeInTheDocument();
    expect(screen.queryByText(/20/)).not.toBeInTheDocument();
  });

  it('renders Not Assessed when level is missing', () => {
    render(<RiskBadge level="" />);
    expect(screen.getByText('Not Assessed')).toBeInTheDocument();
  });

  it('renders Not Assessed when level is null', () => {
    render(<RiskBadge level={null} />);
    expect(screen.getByText('Not Assessed')).toBeInTheDocument();
  });
});
