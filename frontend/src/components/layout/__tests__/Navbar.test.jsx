/**
 * Tests for layout/Navbar.jsx
 */
import { describe, it, expect } from 'vitest';
import React from 'react';
import { render, screen } from '@testing-library/react';
import Navbar from '../Navbar';

describe('Navbar', () => {
  it('renders without errors', () => {
    const { container } = render(<Navbar />);
    expect(container).toBeDefined();
  });

  it('renders header element with role banner', () => {
    render(<Navbar title="Test" />);
    expect(screen.getByRole('banner')).toBeDefined();
  });

  it('renders title', () => {
    render(<Navbar title="Dashboard" />);
    expect(screen.getByText('Dashboard')).toBeDefined();
  });

  it('renders subtitle when provided', () => {
    render(<Navbar title="Test" subtitle="Sub text" />);
    expect(screen.getByText('Sub text')).toBeDefined();
  });

  it('does not render subtitle when not provided', () => {
    const { queryByText } = render(<Navbar title="Test" />);
    expect(queryByText('Sub text')).toBeNull();
  });

  it('renders Admin avatar', () => {
    render(<Navbar />);
    expect(screen.getByText('Admin')).toBeDefined();
  });
});
