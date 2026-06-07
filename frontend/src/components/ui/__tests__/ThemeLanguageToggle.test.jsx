/**
 * Tests for ThemeLanguageToggle.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ThemeLanguageToggle from '../ThemeLanguageToggle';

const mockToggleTheme = vi.fn();
const mockSetLang = vi.fn();

vi.mock('../../../context/useUI', () => ({
  useUI: vi.fn(() => ({
    theme: 'dark',
    lang: 'ar',
    toggleTheme: mockToggleTheme,
    setLang: mockSetLang,
    t: (key) => key,
  })),
}));

describe('ThemeLanguageToggle', () => {
  it('renders without errors', () => {
    const { container } = render(<ThemeLanguageToggle />);
    expect(container).toBeDefined();
  });

  it('renders two buttons', () => {
    render(<ThemeLanguageToggle />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.length).toBe(2);
  });

  it('calls toggleTheme when theme button is clicked', () => {
    render(<ThemeLanguageToggle />);
    const themeBtn = screen.getByLabelText('theme.toggle');
    fireEvent.click(themeBtn);
    expect(mockToggleTheme).toHaveBeenCalled();
  });

  it('calls setLang with en when lang is ar and lang button clicked', () => {
    render(<ThemeLanguageToggle />);
    const langBtn = screen.getByLabelText('language.toggle');
    fireEvent.click(langBtn);
    expect(mockSetLang).toHaveBeenCalledWith('en');
  });

  it('shows EN label when lang is ar', () => {
    render(<ThemeLanguageToggle />);
    expect(screen.getByText('EN')).toBeDefined();
  });

  it('applies custom className', () => {
    const { container } = render(<ThemeLanguageToggle className="my-toggle" />);
    expect(container.firstChild.className).toContain('my-toggle');
  });
});
