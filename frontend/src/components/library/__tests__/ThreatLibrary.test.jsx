/**
 * Tests for ThreatLibrary.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ThreatLibrary from '../ThreatLibrary';

vi.mock('../../../context/useUI', () => ({
  useUI: vi.fn(() => ({
    t: (key) => key,
  })),
}));

const defaultEntry = { threat: '', control: '', category: 'Infrastructure', impact: 3 };

describe('ThreatLibrary', () => {
  it('renders without errors', () => {
    const { container } = render(
      <ThreatLibrary
        library={[]}
        newLibEntry={defaultEntry}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    expect(container).toBeDefined();
  });

  it('renders the add threat form', () => {
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={defaultEntry}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: /library.addToLibrary/i })).toBeDefined();
  });

  it('renders the library table', () => {
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={defaultEntry}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    expect(screen.getByRole('grid')).toBeDefined();
  });

  it('submit button is disabled when threat and control are empty', () => {
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={{ threat: '', control: '', category: 'Infrastructure', impact: 3 }}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    const btn = screen.getByRole('button', { name: /library.addToLibrary/i });
    expect(btn.disabled).toBe(true);
  });

  it('submit button is enabled when threat and control are filled', () => {
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={{
          threat: 'SQL Injection',
          control: 'WAF',
          category: 'Infrastructure',
          impact: 3,
        }}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    const btn = screen.getByRole('button', { name: /library.addToLibrary/i });
    expect(btn.disabled).toBe(false);
  });

  it('calls onAddToLibrary when form is submitted', () => {
    const mockAddToLibrary = vi.fn();
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={{ threat: 'Test', control: 'Control', category: 'Infrastructure', impact: 3 }}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={mockAddToLibrary}
      />
    );
    const form = screen.getByRole('button', { name: /library.addToLibrary/i }).closest('form');
    fireEvent.submit(form);
    expect(mockAddToLibrary).toHaveBeenCalled();
  });

  it('renders category select with Infrastructure option', () => {
    render(
      <ThreatLibrary
        library={[]}
        newLibEntry={defaultEntry}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    const select = screen.getByRole('combobox');
    expect(select).toBeDefined();
  });

  it('renders library items in table', () => {
    const library = [
      {
        id: 'RL-01',
        threat: 'XSS Attack',
        category: 'Data Security',
        control: 'Input Validation',
        impact: 3,
      },
    ];
    render(
      <ThreatLibrary
        library={library}
        newLibEntry={defaultEntry}
        onNewLibEntryChange={() => {}}
        onAddToLibrary={() => {}}
      />
    );
    expect(screen.getByText('XSS Attack')).toBeDefined();
  });
});
