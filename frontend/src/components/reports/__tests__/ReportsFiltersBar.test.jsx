/**
 * Tests for ReportsFiltersBar.jsx
 */
import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { ReportsFiltersBar } from '../ReportsFiltersBar';

const defaultFilters = {
  dateRange: 'last_30',
  department: 'all',
  criticality: 'all',
};

const departments = [
  { value: 'all', label: 'الكل' },
  { value: 'it', label: 'تقنية المعلومات' },
];

const criticalities = [
  { value: 'all', label: 'الكل' },
  { value: 'high', label: 'عالي' },
];

describe('ReportsFiltersBar', () => {
  it('renders without errors', () => {
    const { container } = render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={() => {}}
        departments={departments}
        criticalities={criticalities}
      />
    );
    expect(container).toBeDefined();
  });

  it('renders date range label', () => {
    render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={() => {}}
        departments={departments}
        criticalities={criticalities}
      />
    );
    expect(screen.getByText('النطاق الزمني')).toBeDefined();
  });

  it('renders department filter label', () => {
    render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={() => {}}
        departments={departments}
        criticalities={criticalities}
      />
    );
    expect(screen.getByText('الإدارة')).toBeDefined();
  });

  it('renders the filter header text', () => {
    render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={() => {}}
        departments={departments}
        criticalities={criticalities}
      />
    );
    expect(screen.getByText('مرشحات عامة للتقارير')).toBeDefined();
  });

  it('renders department options', () => {
    render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={() => {}}
        departments={departments}
        criticalities={criticalities}
      />
    );
    const allItems = screen.getAllByText('الكل');
    expect(allItems.length).toBeGreaterThan(0);
  });

  it('calls onChange when date range changes', () => {
    const mockOnChange = vi.fn();
    render(
      <ReportsFiltersBar
        filters={defaultFilters}
        onChange={mockOnChange}
        departments={departments}
        criticalities={criticalities}
      />
    );
    // Find the date range select (first select element in a wrapper with Calendar icon)
    const selects = screen.getAllByRole('combobox');
    fireEvent.change(selects[0], { target: { value: 'last_90' } });
    expect(mockOnChange).toHaveBeenCalledWith({
      ...defaultFilters,
      dateRange: 'last_90',
    });
  });
});
