import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import SuhailLogo from '../SuhailLogo';

describe('SuhailLogo', () => {
  it('renders SVG element', () => {
    const { container } = render(<SuhailLogo size={40} />);
    const svg = container.querySelector('svg');
    expect(svg).toBeTruthy();
  });

  it('respects size prop — width', () => {
    const { container } = render(<SuhailLogo size={60} />);
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('width')).toBe('60');
  });

  it('respects size prop — height', () => {
    const { container } = render(<SuhailLogo size={60} />);
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('height')).toBe('60');
  });

  it('renders at least two path elements', () => {
    const { container } = render(<SuhailLogo size={40} />);
    const paths = container.querySelectorAll('path');
    expect(paths.length).toBeGreaterThanOrEqual(2);
  });

  it('renders gold star path', () => {
    const { container } = render(<SuhailLogo size={40} />);
    const goldPath = container.querySelector('path[fill="#D4A843"]');
    expect(goldPath).toBeTruthy();
  });

  it('applies className prop to the SVG', () => {
    const { container } = render(<SuhailLogo size={40} className="test-class" />);
    const svg = container.querySelector('svg');
    expect(svg.getAttribute('class')).toContain('test-class');
  });

  it('onDark=false includes rect background', () => {
    const { container } = render(<SuhailLogo size={40} onDark={false} />);
    const rect = container.querySelector('rect');
    expect(rect).toBeTruthy();
  });

  it('onDark=true removes rect background', () => {
    const { container } = render(<SuhailLogo size={40} onDark={true} />);
    const rect = container.querySelector('rect');
    expect(rect).toBeNull();
  });
});
