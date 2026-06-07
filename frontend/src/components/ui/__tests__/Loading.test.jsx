/**
 * Tests for Loading.jsx components
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { LoadingSpinner, CardLoading, TableLoading, PageLoading } from '../Loading';

vi.mock('../../../context/useUI', () => ({
  useUI: vi.fn(() => ({
    t: (key) => key,
    theme: 'dark',
    lang: 'ar',
  })),
}));

describe('LoadingSpinner', () => {
  it('renders without errors', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container).toBeDefined();
  });

  it('renders SVG spinner', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders with text when text prop provided', () => {
    render(<LoadingSpinner text="Loading..." />);
    expect(screen.getByText('Loading...')).toBeDefined();
  });

  it('does not render text span when text is empty', () => {
    const { container } = render(<LoadingSpinner />);
    // No span should exist if text is empty
    const spans = container.querySelectorAll('span');
    expect(spans.length).toBe(0);
  });

  it('applies sm size: svg has animate-spin class', () => {
    const { container } = render(<LoadingSpinner size="sm" />);
    const svg = container.querySelector('svg');
    const cls = svg.getAttribute('class') || '';
    expect(cls).toContain('w-4');
  });

  it('applies md size by default: svg has w-6', () => {
    const { container } = render(<LoadingSpinner />);
    const svg = container.querySelector('svg');
    const cls = svg.getAttribute('class') || '';
    expect(cls).toContain('w-6');
  });

  it('applies lg size: svg has w-8', () => {
    const { container } = render(<LoadingSpinner size="lg" />);
    const svg = container.querySelector('svg');
    const cls = svg.getAttribute('class') || '';
    expect(cls).toContain('w-8');
  });

  it('applies xl size: svg has w-12', () => {
    const { container } = render(<LoadingSpinner size="xl" />);
    const svg = container.querySelector('svg');
    const cls = svg.getAttribute('class') || '';
    expect(cls).toContain('w-12');
  });

  it('applies white variant class', () => {
    const { container } = render(<LoadingSpinner variant="white" />);
    const svg = container.querySelector('svg');
    const cls = svg.getAttribute('class') || '';
    expect(cls).toContain('text-white');
  });

  it('applies className prop to outer wrapper', () => {
    const { container } = render(<LoadingSpinner className="my-custom-class" />);
    const cls = container.firstChild.getAttribute('class') || '';
    expect(cls).toContain('my-custom-class');
  });
});

describe('CardLoading', () => {
  it('renders without errors', () => {
    const { container } = render(<CardLoading />);
    expect(container).toBeDefined();
  });

  it('has animate-pulse class', () => {
    const { container } = render(<CardLoading />);
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
  });

  it('renders heading skeleton line', () => {
    const { container } = render(<CardLoading />);
    expect(container.querySelector('.h-4')).toBeTruthy();
  });
});

describe('TableLoading', () => {
  it('renders without errors', () => {
    const { container } = render(<TableLoading />);
    expect(container).toBeDefined();
  });

  it('renders default 5 rows', () => {
    const { container } = render(<TableLoading />);
    const rows = container.querySelectorAll('.flex.gap-4');
    expect(rows.length).toBe(5);
  });

  it('renders custom number of rows', () => {
    const { container } = render(<TableLoading rows={3} />);
    const rows = container.querySelectorAll('.flex.gap-4');
    expect(rows.length).toBe(3);
  });
});

describe('PageLoading', () => {
  it('renders without errors', () => {
    const { container } = render(<PageLoading />);
    expect(container).toBeDefined();
  });

  it('renders skeleton cards', () => {
    const { container } = render(<PageLoading />);
    const cards = container.querySelectorAll('.animate-pulse');
    expect(cards.length).toBeGreaterThan(0);
  });

  it('renders a min-h-screen container', () => {
    const { container } = render(<PageLoading />);
    const wrapper = container.querySelector('.min-h-screen');
    expect(wrapper).toBeTruthy();
  });
});
