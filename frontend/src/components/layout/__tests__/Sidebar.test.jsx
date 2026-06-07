/**
 * Tests for layout/Sidebar.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Sidebar from '../Sidebar';

vi.mock('../../../context/BrandingContext', () => ({
  useBranding: vi.fn(() => ({
    branding: {
      organization_name: 'Test Org',
      organization_logo: null,
    },
  })),
}));

describe('Sidebar', () => {
  it('renders without errors', () => {
    const { container } = render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(container).toBeDefined();
  });

  it('renders navigation element', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByRole('navigation')).toBeDefined();
  });

  it('renders dashboard nav button', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('لوحة التحكم')).toBeDefined();
  });

  it('renders risk register nav button', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('سجل المخاطر')).toBeDefined();
  });

  it('renders library nav button', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('مكتبة التهديدات')).toBeDefined();
  });

  it('renders reports nav button', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('التقارير')).toBeDefined();
  });

  it('renders organization name from branding', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('Test Org')).toBeDefined();
  });

  it('calls onTabChange when nav button clicked', () => {
    const mockOnTabChange = vi.fn();
    render(<Sidebar activeTab="dashboard" onTabChange={mockOnTabChange} />);
    const registerBtn = screen.getByText('سجل المخاطر');
    fireEvent.click(registerBtn);
    expect(mockOnTabChange).toHaveBeenCalledWith('register');
  });

  it('sets aria-current page on active tab', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    const buttons = screen.getAllByRole('button');
    const activeBtn = buttons.find((btn) => btn.getAttribute('aria-current') === 'page');
    expect(activeBtn).toBeTruthy();
  });

  it('renders NCA footer text', () => {
    render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    expect(screen.getByText('NFCRM-1:2025 · NCA-ECC')).toBeDefined();
  });

  it('renders Shield icon when no organization_logo', () => {
    const { container } = render(<Sidebar activeTab="dashboard" onTabChange={() => {}} />);
    // Shield icon renders as SVG
    expect(container.querySelector('svg')).toBeTruthy();
  });
});
