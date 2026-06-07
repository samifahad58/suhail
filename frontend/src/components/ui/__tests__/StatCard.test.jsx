import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { StatCard } from '../StatCard';

describe('StatCard', () => {
  it('renders label and value', () => {
    render(<StatCard label="Total Risks" value={42} />);
    expect(screen.getByText('Total Risks')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders icon when provided', () => {
    const MockIcon = (props) => <svg data-testid="mock-icon" {...props} />;
    render(<StatCard label="Test" value={10} icon={MockIcon} />);
    expect(screen.getByTestId('mock-icon')).toBeInTheDocument();
  });

  it('renders trend info when provided', () => {
    render(<StatCard label="Test" value={10} trend={15} />);
    expect(screen.getByText('+15%')).toBeInTheDocument();
  });

  it('renders negative trend', () => {
    render(<StatCard label="Test" value={10} trend={-5} />);
    expect(screen.getByText('-5%')).toBeInTheDocument();
  });

  it('renders custom trendLabel', () => {
    render(<StatCard label="Test" value={10} trend={5} trendLabel="Up from last week" />);
    expect(screen.getByText('Up from last week')).toBeInTheDocument();
  });

  it('does not render trend when not provided', () => {
    const { container } = render(<StatCard label="Test" value={10} />);
    expect(container.querySelector('.text-lg')).not.toBeInTheDocument();
  });

  it('applies variant class', () => {
    const { container } = render(<StatCard label="Test" value={10} variant="danger" />);
    expect(container.firstChild.className).toContain('border-red');
  });
});
