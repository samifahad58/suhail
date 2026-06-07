/**
 * Tests for PageCard.jsx
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { PageCard } from '../PageCard';

describe('PageCard', () => {
  it('renders without errors', () => {
    const { container } = render(<PageCard />);
    expect(container).toBeDefined();
  });

  it('renders children', () => {
    render(
      <PageCard>
        <span>Child content</span>
      </PageCard>
    );
    expect(screen.getByText('Child content')).toBeDefined();
  });

  it('renders title when provided', () => {
    render(<PageCard title="My Title" />);
    expect(screen.getByText('My Title')).toBeDefined();
  });

  it('does not render title heading when title is not provided', () => {
    const { queryByRole } = render(<PageCard />);
    expect(queryByRole('heading')).toBeNull();
  });

  it('renders subtitle when provided', () => {
    render(<PageCard title="Title" subtitle="My subtitle" />);
    expect(screen.getByText('My subtitle')).toBeDefined();
  });

  it('renders action element', () => {
    render(<PageCard title="Title" action={<button>Action</button>} />);
    expect(screen.getByRole('button', { name: 'Action' })).toBeDefined();
  });

  it('applies custom className', () => {
    const { container } = render(<PageCard className="custom-card" />);
    expect(container.firstChild.className).toContain('custom-card');
  });

  it('does not render header when no title or action', () => {
    const { container } = render(<PageCard />);
    expect(container.querySelector('.border-b')).toBeNull();
  });

  it('renders header when title is present', () => {
    const { container } = render(<PageCard title="Test" />);
    expect(container.querySelector('.border-b')).toBeTruthy();
  });

  it('renders header when action is present', () => {
    const { container } = render(<PageCard action={<div>act</div>} />);
    expect(container.querySelector('.border-b')).toBeTruthy();
  });
});
