/**
 * Tests for SessionTimeoutAlert.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render } from '@testing-library/react';

const mockLogout = vi.fn();
const mockAddListener = vi.fn();
const mockRemoveListener = vi.fn();

vi.mock('../../../context/AuthContext', () => ({
  useAuth: () => ({ logout: mockLogout }),
}));

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({ t: (key) => key }),
}));

vi.mock('../../../utils/security', () => ({
  sessionManager: {
    addListener: (...args) => mockAddListener(...args),
    removeListener: (...args) => mockRemoveListener(...args),
  },
}));

import SessionTimeoutAlert from '../SessionTimeoutAlert';

describe('SessionTimeoutAlert', () => {
  it('renders nothing when showWarning is false (default)', () => {
    const { container } = render(<SessionTimeoutAlert />);
    expect(container.firstChild).toBeNull();
  });

  it('renders without throwing errors', () => {
    expect(() => render(<SessionTimeoutAlert />)).not.toThrow();
  });

  it('attaches session listener on mount', () => {
    vi.clearAllMocks();
    render(<SessionTimeoutAlert />);
    expect(mockAddListener).toHaveBeenCalled();
  });

  it('removes session listener on unmount', () => {
    vi.clearAllMocks();
    const { unmount } = render(<SessionTimeoutAlert />);
    unmount();
    expect(mockRemoveListener).toHaveBeenCalled();
  });
});
