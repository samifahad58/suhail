/**
 * Tests for NCAECCWidgets.jsx
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import { ProgressRing, MiniProgressBar } from '../NCAECCWidgets';

describe('ProgressRing', () => {
  it('renders without errors', () => {
    const { container } = render(<ProgressRing pct={75} />);
    expect(container).toBeDefined();
  });

  it('renders an SVG element', () => {
    const { container } = render(<ProgressRing pct={50} />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('renders percentage text', () => {
    render(<ProgressRing pct={75} />);
    expect(screen.getByText('75%')).toBeDefined();
  });

  it('rounds the percentage display', () => {
    render(<ProgressRing pct={66.7} />);
    expect(screen.getByText('67%')).toBeDefined();
  });

  it('renders with custom size', () => {
    const { container } = render(<ProgressRing pct={50} size={64} />);
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('width')).toBe('64');
    expect(svg.getAttribute('height')).toBe('64');
  });

  it('renders with 0 percent', () => {
    render(<ProgressRing pct={0} />);
    expect(screen.getByText('0%')).toBeDefined();
  });

  it('renders with 100 percent', () => {
    render(<ProgressRing pct={100} />);
    expect(screen.getByText('100%')).toBeDefined();
  });

  it('renders two circles', () => {
    const { container } = render(<ProgressRing pct={50} />);
    const circles = container.querySelectorAll('circle');
    expect(circles.length).toBe(2);
  });
});

describe('MiniProgressBar', () => {
  it('renders without errors', () => {
    const { container } = render(<MiniProgressBar value={50} />);
    expect(container).toBeDefined();
  });

  it('renders outer wrapper div', () => {
    const { container } = render(<MiniProgressBar value={50} />);
    // first div inside container
    expect(container.firstChild).toBeTruthy();
  });

  it('applies green class for value >= 70', () => {
    const { container } = render(<MiniProgressBar value={80} />);
    // The inner progress div has the color class
    const divs = container.querySelectorAll('div');
    const hasGreen = Array.from(divs).some((d) => d.className.includes('bg-emerald-500'));
    expect(hasGreen).toBe(true);
  });

  it('applies amber class for value between 40 and 70', () => {
    const { container } = render(<MiniProgressBar value={55} />);
    const divs = container.querySelectorAll('div');
    const hasAmber = Array.from(divs).some((d) => d.className.includes('bg-amber-500'));
    expect(hasAmber).toBe(true);
  });

  it('applies red class for value < 40', () => {
    const { container } = render(<MiniProgressBar value={20} />);
    const divs = container.querySelectorAll('div');
    const hasRed = Array.from(divs).some((d) => d.className.includes('bg-red-500'));
    expect(hasRed).toBe(true);
  });

  it('sets correct width style on inner div', () => {
    const { container } = render(<MiniProgressBar value={65} />);
    const divs = container.querySelectorAll('div');
    const hasWidth = Array.from(divs).some((d) => d.style.width === '65%');
    expect(hasWidth).toBe(true);
  });
});
