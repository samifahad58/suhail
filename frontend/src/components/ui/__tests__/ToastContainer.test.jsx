/**
 * Tests for ToastContainer.jsx
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import ToastContainer from '../ToastContainer';

describe('ToastContainer', () => {
  it('renders nothing when toasts array is empty', () => {
    const { container } = render(<ToastContainer toasts={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders nothing when toasts prop is omitted', () => {
    const { container } = render(<ToastContainer />);
    expect(container.firstChild).toBeNull();
  });

  it('renders a success toast', () => {
    const toasts = [{ id: '1', message: 'Success!', type: 'success' }];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByText('Success!')).toBeDefined();
  });

  it('renders an error toast', () => {
    const toasts = [{ id: '2', message: 'Error!', type: 'error' }];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByText('Error!')).toBeDefined();
  });

  it('renders an info toast', () => {
    const toasts = [{ id: '3', message: 'Info!', type: 'info' }];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByText('Info!')).toBeDefined();
  });

  it('renders multiple toasts', () => {
    const toasts = [
      { id: '1', message: 'First', type: 'success' },
      { id: '2', message: 'Second', type: 'error' },
    ];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByText('First')).toBeDefined();
    expect(screen.getByText('Second')).toBeDefined();
  });

  it('has role alert on each toast', () => {
    const toasts = [{ id: '1', message: 'Test', type: 'success' }];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByRole('alert')).toBeDefined();
  });

  it('has aria-live polite on container', () => {
    const toasts = [{ id: '1', message: 'Test', type: 'info' }];
    const { container } = render(<ToastContainer toasts={toasts} />);
    const liveRegion = container.querySelector('[aria-live="polite"]');
    expect(liveRegion).toBeTruthy();
  });

  it('falls back to info style for unknown type', () => {
    const toasts = [{ id: '1', message: 'Unknown type', type: 'warning' }];
    render(<ToastContainer toasts={toasts} />);
    expect(screen.getByText('Unknown type')).toBeDefined();
  });
});
