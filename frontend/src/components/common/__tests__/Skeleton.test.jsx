import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import {
  SkeletonBox,
  SkeletonText,
  SkeletonAvatar,
  SkeletonBadge,
  SkeletonButton,
  SkeletonKpi,
  SkeletonCard,
  SkeletonTable,
  SkeletonChart,
  SkeletonFormField,
} from '../Skeleton';

describe('Skeleton Components', () => {
  it('renders SkeletonBox with animate-pulse', () => {
    const { container } = render(<SkeletonBox />);
    expect(container.firstChild).toHaveClass('animate-pulse');
  });

  it('renders SkeletonBox with custom className', () => {
    const { container } = render(<SkeletonBox className="h-10 w-full" />);
    expect(container.firstChild).toHaveClass('h-10', 'w-full');
  });

  it('renders SkeletonText as a thin bar', () => {
    const { container } = render(<SkeletonText />);
    expect(container.firstChild).toHaveClass('h-4');
  });

  it('renders SkeletonAvatar with rounded-full', () => {
    const { container } = render(<SkeletonAvatar />);
    expect(container.firstChild).toHaveClass('rounded-full');
  });

  it('renders SkeletonBadge as small pill', () => {
    const { container } = render(<SkeletonBadge />);
    expect(container.firstChild).toHaveClass('rounded-full', 'h-5');
  });

  it('renders SkeletonButton', () => {
    const { container } = render(<SkeletonButton />);
    expect(container.firstChild).toHaveClass('h-9', 'rounded-lg');
  });

  it('renders SkeletonKpi card', () => {
    const { container } = render(<SkeletonKpi />);
    expect(container.querySelector('.animate-pulse')).toBeTruthy();
  });

  it('renders SkeletonCard with configurable lines', () => {
    const { container } = render(<SkeletonCard lines={4} />);
    // 1 title box + 4 line boxes = 5 animate-pulse elements
    const pulseElements = container.querySelectorAll('.animate-pulse');
    expect(pulseElements.length).toBe(5);
  });

  it('renders SkeletonTable with correct rows and columns', () => {
    const { container } = render(<SkeletonTable rows={3} columns={4} />);
    // Header row boxes + 3 data rows × 4 columns each
    const allBoxes = container.querySelectorAll('.animate-pulse');
    expect(allBoxes.length).toBe(4 + 3 * 4); // 16
  });

  it('renders SkeletonChart with fake bars', () => {
    const { container } = render(<SkeletonChart />);
    expect(container.firstChild).toHaveClass('animate-pulse');
    // 7 fake bars
    const bars = container.querySelectorAll('[style]');
    expect(bars.length).toBe(7);
  });

  it('renders SkeletonFormField with label and input shapes', () => {
    const { container } = render(<SkeletonFormField />);
    const pulseElements = container.querySelectorAll('.animate-pulse');
    expect(pulseElements.length).toBe(2);
  });
});
