import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import Pagination from '../Pagination';

const defaultProps = {
  currentPage: 2,
  totalPages: 5,
  onPageChange: vi.fn(),
  pageSize: 10,
  totalCount: 50,
};

describe('Pagination', () => {
  it('renders nothing when totalPages <= 1', () => {
    const { container } = render(
      <Pagination
        currentPage={1}
        totalPages={1}
        onPageChange={() => {}}
        pageSize={10}
        totalCount={5}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renders navigation with page numbers', () => {
    render(<Pagination {...defaultProps} />);
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('shows correct range text', () => {
    render(<Pagination {...defaultProps} />);
    // Page 2, pageSize 10 → "عرض 11 - 20 من 50"
    expect(screen.getByText(/11/)).toBeInTheDocument();
    expect(screen.getByText(/20/)).toBeInTheDocument();
  });

  it('calls onPageChange when a page number is clicked', () => {
    const onChange = vi.fn();
    render(<Pagination {...defaultProps} onPageChange={onChange} />);
    fireEvent.click(screen.getByText('3'));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('calls onPageChange with previous page', () => {
    const onChange = vi.fn();
    render(<Pagination {...defaultProps} onPageChange={onChange} />);
    fireEvent.click(screen.getByLabelText('الصفحة السابقة'));
    expect(onChange).toHaveBeenCalledWith(1);
  });

  it('calls onPageChange with next page', () => {
    const onChange = vi.fn();
    render(<Pagination {...defaultProps} onPageChange={onChange} />);
    fireEvent.click(screen.getByLabelText('الصفحة التالية'));
    expect(onChange).toHaveBeenCalledWith(3);
  });

  it('disables previous button on first page', () => {
    render(<Pagination {...defaultProps} currentPage={1} />);
    expect(screen.getByLabelText('الصفحة السابقة')).toBeDisabled();
  });

  it('disables next button on last page', () => {
    render(<Pagination {...defaultProps} currentPage={5} />);
    expect(screen.getByLabelText('الصفحة التالية')).toBeDisabled();
  });

  it('marks current page with aria-current', () => {
    render(<Pagination {...defaultProps} />);
    const currentBtn = screen.getByLabelText('الصفحة 2');
    expect(currentBtn).toHaveAttribute('aria-current', 'page');
  });
});
