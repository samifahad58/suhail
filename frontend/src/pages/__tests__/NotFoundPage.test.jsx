import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import NotFoundPage from '../NotFoundPage';

// Mock useUI context — NotFoundPage uses t() from useUI
vi.mock('../../context/useUI', () => ({
  useUI: () => ({
    t: (_key, fallback) => fallback || _key,
    language: 'ar',
    theme: 'light',
  }),
}));

const Wrapper = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

describe('NotFoundPage', () => {
  it('renders 404 heading', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    expect(screen.getByText('404')).toBeTruthy();
  });

  it('renders page not found title', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    expect(screen.getByText('الصفحة غير موجودة')).toBeTruthy();
  });

  it('renders description text', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    expect(screen.getByText('الصفحة التي تبحث عنها غير موجودة أو تم نقلها')).toBeTruthy();
  });

  it('renders a link to /dashboard', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    const links = screen.getAllByRole('link');
    const homeLink = links.find((l) => l.getAttribute('href') === '/dashboard');
    expect(homeLink).toBeTruthy();
  });

  it('renders a link to /search', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    const links = screen.getAllByRole('link');
    const searchLink = links.find((l) => l.getAttribute('href') === '/search');
    expect(searchLink).toBeTruthy();
  });

  it('renders the SuhailLogo', () => {
    render(<NotFoundPage />, { wrapper: Wrapper });
    const svg = document.querySelector('svg[aria-label="سهيل"]');
    expect(svg).toBeTruthy();
  });
});
