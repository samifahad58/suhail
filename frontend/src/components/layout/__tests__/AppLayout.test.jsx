/**
 * Tests for AppLayout.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import AppLayout from '../AppLayout';

vi.mock('../../../context/useUI', () => ({
  useUI: vi.fn(() => ({
    isRtl: false,
    t: (key) => key,
  })),
}));

vi.mock('../../../context/AuthContext', () => ({
  useAuth: vi.fn(() => ({
    isImpersonating: false,
    impersonationTarget: null,
    stopImpersonating: vi.fn(),
  })),
}));

vi.mock('../AppSidebar', () => ({
  default: () => React.createElement('div', { 'data-testid': 'app-sidebar' }),
}));

vi.mock('../AppNavbar', () => ({
  default: () => React.createElement('div', { 'data-testid': 'app-navbar' }),
}));

vi.mock('../../ui/ImpersonationBanner', () => ({
  default: () => null,
  BANNER_HEIGHT: 44,
}));

vi.mock('../../ErrorBoundary', () => ({
  default: ({ children }) => React.createElement('div', null, children),
}));

describe('AppLayout', () => {
  it('renders without errors', () => {
    const { container } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    expect(container).toBeDefined();
  });

  it('renders the main content area', () => {
    const { container } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    expect(container.querySelector('main')).toBeTruthy();
  });

  it('renders sidebar', () => {
    const { getByTestId } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    expect(getByTestId('app-sidebar')).toBeDefined();
  });

  it('renders navbar', () => {
    const { getByTestId } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    expect(getByTestId('app-navbar')).toBeDefined();
  });

  it('renders skip nav link', () => {
    const { container } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    const skipLink = container.querySelector('a[href="#main-content"]');
    expect(skipLink).toBeTruthy();
  });

  it('sets dir ltr when not RTL', () => {
    const { container } = render(
      React.createElement(MemoryRouter, null, React.createElement(AppLayout))
    );
    const mainDiv = container.querySelector('div.flex.h-screen');
    expect(mainDiv.getAttribute('dir')).toBe('ltr');
  });
});
