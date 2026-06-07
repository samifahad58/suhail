import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import EmptyState from '../EmptyState';

describe('EmptyState', () => {
  it('renders default title and message', () => {
    render(<EmptyState />);
    expect(screen.getByText('لا توجد بيانات')).toBeInTheDocument();
    expect(screen.getByText('لم يتم العثور على أي عناصر')).toBeInTheDocument();
  });

  it('renders custom title and message', () => {
    render(<EmptyState title="No risks" message="All clear" />);
    expect(screen.getByText('No risks')).toBeInTheDocument();
    expect(screen.getByText('All clear')).toBeInTheDocument();
  });

  it('renders custom icon', () => {
    render(<EmptyState icon={<span data-testid="custom-icon">X</span>} />);
    expect(screen.getByTestId('custom-icon')).toBeInTheDocument();
  });

  it('renders action button when provided', () => {
    render(<EmptyState action={<button>Add New</button>} />);
    expect(screen.getByText('Add New')).toBeInTheDocument();
  });

  it('does not render action area when no action prop', () => {
    const { container } = render(<EmptyState />);
    // No action div rendered — only icon, title, message
    const buttons = container.querySelectorAll('button');
    expect(buttons.length).toBe(0);
  });
});
