/**
 * Tests for AssetsView.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import AssetsView from '../AssetsView';

// Mock CSS import (no actual styles needed in tests)
vi.mock('../AssetsView.css', () => ({}));

describe('AssetsView', () => {
  it('renders empty state when assets is undefined', () => {
    render(<AssetsView />);
    expect(screen.getByText('لا توجد أصول مسجلة.')).toBeDefined();
  });

  it('renders empty state when assets is empty array', () => {
    render(<AssetsView assets={[]} />);
    expect(screen.getByText('لا توجد أصول مسجلة.')).toBeDefined();
  });

  it('renders asset cards when assets provided', () => {
    const assets = [{ id: 1, name: 'Server A', c: 3, i: 3, a: 3 }];
    render(<AssetsView assets={assets} />);
    expect(screen.getByText('Server A')).toBeDefined();
  });

  it('renders multiple asset cards', () => {
    const assets = [
      { id: 1, name: 'Asset One', c: 1, i: 2, a: 3 },
      { id: 2, name: 'Asset Two', c: 2, i: 3, a: 1 },
    ];
    render(<AssetsView assets={assets} />);
    expect(screen.getByText('Asset One')).toBeDefined();
    expect(screen.getByText('Asset Two')).toBeDefined();
  });

  it('renders CIA values for each asset', () => {
    const assets = [{ id: 1, name: 'A', c: 5, i: 4, a: 3 }];
    render(<AssetsView assets={assets} />);
    expect(screen.getByText('5')).toBeDefined();
    expect(screen.getByText('4')).toBeDefined();
    expect(screen.getByText('3')).toBeDefined();
  });

  it('renders aria-labelledby on each article', () => {
    const assets = [{ id: 42, name: 'Critical Server', c: 5, i: 5, a: 5 }];
    const { container } = render(<AssetsView assets={assets} />);
    const article = container.querySelector('article');
    expect(article.getAttribute('aria-labelledby')).toBe('asset-42-name');
  });

  it('renders the critical asset badge', () => {
    const assets = [{ id: 1, name: 'Asset', c: 1, i: 1, a: 1 }];
    render(<AssetsView assets={assets} />);
    expect(screen.getByText('أصل حرج')).toBeDefined();
  });
});
