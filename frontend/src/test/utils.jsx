/* eslint-disable react-refresh/only-export-components */
import React from 'react';
import { render } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { UIProvider } from '../context/useUI';

const RouterOnly = ({ children }) => <BrowserRouter>{children}</BrowserRouter>;

export const renderWithRouter = (ui, options = {}) =>
  render(ui, { wrapper: RouterOnly, ...options });

// Full provider stack: BrowserRouter + UIProvider. UIProvider reads the
// language from localStorage (default 'ar'); for component tests that assert
// on English labels we seed 'en' so the real translation dictionary resolves.
const AllProviders = ({ children }) => (
  <BrowserRouter>
    <UIProvider>{children}</UIProvider>
  </BrowserRouter>
);

export const renderWithProviders = (ui, options = {}) => {
  try {
    localStorage.setItem('crms_lang', 'en');
  } catch {
    /* JSDOM may throw if localStorage is unavailable — safe to ignore */
  }
  return render(ui, { wrapper: AllProviders, ...options });
};

export * from '@testing-library/react';
export { renderWithRouter as render };
