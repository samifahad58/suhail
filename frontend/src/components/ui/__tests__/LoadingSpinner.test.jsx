import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import LoadingSpinner from '../LoadingSpinner';

describe('LoadingSpinner', () => {
  const cls = (container) => container.querySelector('svg').getAttribute('class') || '';

  it('renders SVG element', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('has animate-spin class', () => {
    const { container } = render(<LoadingSpinner />);
    expect(cls(container)).toContain('animate-spin');
  });

  it('renders md size by default', () => {
    const { container } = render(<LoadingSpinner />);
    expect(cls(container)).toContain('h-6');
    expect(cls(container)).toContain('w-6');
  });

  it('renders sm size', () => {
    const { container } = render(<LoadingSpinner size="sm" />);
    expect(cls(container)).toContain('h-4');
    expect(cls(container)).toContain('w-4');
  });

  it('renders lg size', () => {
    const { container } = render(<LoadingSpinner size="lg" />);
    expect(cls(container)).toContain('h-8');
    expect(cls(container)).toContain('w-8');
  });

  it('renders xl size', () => {
    const { container } = render(<LoadingSpinner size="xl" />);
    expect(cls(container)).toContain('h-12');
    expect(cls(container)).toContain('w-12');
  });

  it('applies custom className', () => {
    const { container } = render(<LoadingSpinner className="text-blue-500" />);
    expect(cls(container)).toContain('text-blue-500');
  });

  it('renders circle element', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('circle')).toBeTruthy();
  });

  it('renders path element', () => {
    const { container } = render(<LoadingSpinner />);
    expect(container.querySelector('path')).toBeTruthy();
  });
});
