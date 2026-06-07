/**
 * Tests for ProjectLogo.jsx
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import ProjectLogo, { getLogoSVG, getLogoHTML } from '../ProjectLogo';

describe('ProjectLogo component', () => {
  it('renders without errors', () => {
    const { container } = render(<ProjectLogo />);
    expect(container).toBeDefined();
  });

  it('renders SVG icon', () => {
    const { container } = render(<ProjectLogo />);
    expect(container.querySelector('svg')).toBeTruthy();
  });

  it('does not show text by default', () => {
    const { queryByText } = render(<ProjectLogo />);
    expect(queryByText('Suhail')).toBeNull();
  });

  it('shows text when showText=true', () => {
    render(<ProjectLogo showText={true} />);
    expect(screen.getByText('Suhail')).toBeDefined();
    expect(screen.getByText('Risk Management')).toBeDefined();
  });

  it('applies custom className to wrapper', () => {
    const { container } = render(<ProjectLogo className="my-logo" />);
    const cls = container.firstChild.getAttribute('class') || '';
    expect(cls).toContain('my-logo');
  });

  it('renders inner icon div', () => {
    const { container } = render(<ProjectLogo size={60} />);
    // The inner icon div is the first child of the outer wrapper
    const iconDiv = container.querySelector('div > div');
    expect(iconDiv).toBeTruthy();
  });
});

describe('getLogoSVG', () => {
  it('returns a string', () => {
    expect(typeof getLogoSVG()).toBe('string');
  });

  it('contains svg element', () => {
    const svg = getLogoSVG();
    expect(svg).toContain('<svg');
  });

  it('uses the given size in width attribute', () => {
    const svg = getLogoSVG(50);
    expect(svg).toContain('width="50"');
    expect(svg).toContain('height="50"');
  });

  it('uses default size 40', () => {
    const svg = getLogoSVG();
    expect(svg).toContain('width="40"');
  });
});

describe('getLogoHTML', () => {
  it('returns a string', () => {
    expect(typeof getLogoHTML()).toBe('string');
  });

  it('contains Suhail text', () => {
    const html = getLogoHTML();
    expect(html).toContain('Suhail');
  });

  it('contains Risk Management text', () => {
    const html = getLogoHTML();
    expect(html).toContain('Risk Management');
  });

  it('contains display flex style', () => {
    const html = getLogoHTML();
    expect(html).toContain('display: flex');
  });
});
