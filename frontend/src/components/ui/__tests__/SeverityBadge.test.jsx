/**
 * Tests for SeverityBadge, PageCard UI components
 */
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SeverityBadge } from '../SeverityBadge';
import { PageCard } from '../PageCard';
import React from 'react';

describe('SeverityBadge', () => {
  it('renders value text', () => {
    render(<SeverityBadge value="Critical" />);
    expect(screen.getByText('Critical')).toBeDefined();
  });
  it('applies Critical red style', () => {
    render(<SeverityBadge value="Critical" />);
    const badge = screen.getByText('Critical');
    expect(badge.className).toContain('bg-red-500');
  });
  it('applies High orange style', () => {
    render(<SeverityBadge value="High" />);
    expect(screen.getByText('High').className).toContain('bg-orange-500');
  });
  it('applies Low slate style', () => {
    render(<SeverityBadge value="Low" />);
    expect(screen.getByText('Low').className).toContain('bg-slate-500');
  });
  it('falls back to Medium style for unknown', () => {
    render(<SeverityBadge value="Unknown" />);
    expect(screen.getByText('Unknown').className).toContain('bg-amber-500');
  });
  it('applies custom className', () => {
    render(<SeverityBadge value="High" className="extra-class" />);
    expect(screen.getByText('High').className).toContain('extra-class');
  });
  it('renders Resolved value', () => {
    render(<SeverityBadge value="Resolved" />);
    expect(screen.getByText('Resolved')).toBeDefined();
  });
  it('renders In Progress value', () => {
    render(<SeverityBadge value="In Progress" />);
    expect(screen.getByText('In Progress')).toBeDefined();
  });
  it('renders Open value', () => {
    render(<SeverityBadge value="Open" />);
    expect(screen.getByText('Open')).toBeDefined();
  });
  it('renders Contained value', () => {
    render(<SeverityBadge value="Contained" />);
    expect(screen.getByText('Contained')).toBeDefined();
  });
  it('renders Investigating value', () => {
    render(<SeverityBadge value="Investigating" />);
    expect(screen.getByText('Investigating')).toBeDefined();
  });
  it('renders Patched value', () => {
    render(<SeverityBadge value="Patched" />);
    expect(screen.getByText('Patched')).toBeDefined();
  });
  it('renders Medium value', () => {
    render(<SeverityBadge value="Medium" />);
    expect(screen.getByText('Medium').className).toContain('bg-amber-500');
  });
});

describe('PageCard', () => {
  it('renders children content', () => {
    render(
      <PageCard>
        <div>Content</div>
      </PageCard>
    );
    expect(screen.getByText('Content')).toBeDefined();
  });
  it('renders title when provided', () => {
    render(
      <PageCard title="My Title">
        <div>Content</div>
      </PageCard>
    );
    expect(screen.getByText('My Title')).toBeDefined();
  });
  it('renders subtitle when provided', () => {
    render(
      <PageCard title="Title" subtitle="My Subtitle">
        <div>x</div>
      </PageCard>
    );
    expect(screen.getByText('My Subtitle')).toBeDefined();
  });
  it('renders action when provided', () => {
    render(
      <PageCard action={<button>Action</button>}>
        <div>x</div>
      </PageCard>
    );
    expect(screen.getByText('Action')).toBeDefined();
  });
  it('applies custom className', () => {
    const { container } = render(
      <PageCard className="custom-card">
        <div>x</div>
      </PageCard>
    );
    expect(container.firstChild.className).toContain('custom-card');
  });
});
