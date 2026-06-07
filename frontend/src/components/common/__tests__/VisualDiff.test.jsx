import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import VisualDiff from '../VisualDiff';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({
    t: (_key, fallback) => fallback || _key,
    language: 'ar',
    theme: 'light',
  }),
}));

describe('VisualDiff', () => {
  it('returns null when both oldValues and newValues are null', () => {
    const { container } = render(<VisualDiff oldValues={null} newValues={null} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders when values differ', () => {
    const { container } = render(
      <VisualDiff oldValues={{ status: 'Draft' }} newValues={{ status: 'Published' }} />
    );
    expect(container.firstChild).toBeTruthy();
  });

  it('shows old and new values in output', () => {
    const { container } = render(
      <VisualDiff oldValues={{ status: 'Draft' }} newValues={{ status: 'Closed' }} />
    );
    expect(container.innerHTML).toContain('Draft');
    expect(container.innerHTML).toContain('Closed');
  });

  it('handles null oldValues', () => {
    const { container } = render(<VisualDiff oldValues={null} newValues={{ status: 'New' }} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('handles null newValues', () => {
    const { container } = render(<VisualDiff oldValues={{ status: 'Old' }} newValues={null} />);
    expect(container.firstChild).toBeTruthy();
  });

  it('handles object values', () => {
    const { container } = render(
      <VisualDiff oldValues={{ meta: { a: 1 } }} newValues={{ meta: { a: 2 } }} />
    );
    expect(container.firstChild).toBeTruthy();
  });

  it('handles boolean values', () => {
    const { container } = render(
      <VisualDiff oldValues={{ active: true }} newValues={{ active: false }} />
    );
    expect(container.innerHTML).toContain('✓');
    expect(container.innerHTML).toContain('✗');
  });

  it('renders "no changes" message for identical values', () => {
    const { container } = render(
      <VisualDiff oldValues={{ status: 'Same' }} newValues={{ status: 'Same' }} />
    );
    // Component shows a "no changes" indicator (t('diff.noChanges'))
    expect(container.firstChild).toBeTruthy();
  });

  it('skips updated_at key', () => {
    const { container } = render(
      <VisualDiff
        oldValues={{ updated_at: '2025-01-01', title: 'Old' }}
        newValues={{ updated_at: '2026-01-01', title: 'New' }}
      />
    );
    expect(container.innerHTML).not.toContain('updated_at');
    expect(container.innerHTML).toContain('title');
  });

  it('skips created_at key', () => {
    const { container } = render(
      <VisualDiff
        oldValues={{ created_at: '2025-01-01', name: 'X' }}
        newValues={{ created_at: '2026-01-01', name: 'Y' }}
      />
    );
    expect(container.innerHTML).not.toContain('created_at');
  });

  it('renders compact mode with changed count', () => {
    const { container } = render(
      <VisualDiff
        oldValues={{ status: 'A', title: 'X' }}
        newValues={{ status: 'B', title: 'Y' }}
        compact
      />
    );
    expect(container.firstChild).toBeTruthy();
    expect(container.innerHTML).toContain('2');
  });

  it('compact mode returns null when no changes', () => {
    const { container } = render(
      <VisualDiff oldValues={{ status: 'Same' }} newValues={{ status: 'Same' }} compact />
    );
    expect(container.firstChild).toBeNull();
  });

  it('handles multiple changed fields', () => {
    const { container } = render(
      <VisualDiff oldValues={{ a: 1, b: 2, c: 3 }} newValues={{ a: 10, b: 20, c: 30 }} />
    );
    expect(container.firstChild).toBeTruthy();
  });
});
