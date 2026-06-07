/**
 * Tests for VendorFormModal — create + edit flows, validation, error handling.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('../../../context/useUI', () => ({
  useUI: () => ({
    t: (_key, fallback) => fallback || _key,
    language: 'en',
    lang: 'en',
  }),
}));

import VendorFormModal from '../VendorFormModal';

describe('VendorFormModal', () => {
  let onClose;
  let onSubmit;

  beforeEach(() => {
    onClose = vi.fn();
    onSubmit = vi.fn().mockResolvedValue({});
  });

  it('renders nothing when open=false', () => {
    const { container } = render(
      <VendorFormModal open={false} vendor={null} onClose={onClose} onSubmit={onSubmit} />
    );
    expect(container.firstChild).toBeNull();
  });

  it('shows "Add Vendor" title when creating', () => {
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    // There are multiple "Add Vendor" strings (title + submit button) — check at least one.
    expect(screen.getAllByText('Add Vendor').length).toBeGreaterThan(0);
  });

  it('shows "Edit Vendor" title when editing existing vendor', () => {
    const vendor = {
      name: 'ACME',
      name_ar: 'أكمي',
      legal_name: 'ACME LLC',
      country: 'SA',
      vendor_type: 'hosting',
      criticality: 'critical',
      status: 'active',
      primary_contact_name: 'Ali',
      primary_contact_email: 'ali@example.com',
      inherent_risk_score: 20,
      residual_risk_score: 10,
    };
    render(<VendorFormModal open={true} vendor={vendor} onClose={onClose} onSubmit={onSubmit} />);
    expect(screen.getByText('Edit Vendor')).toBeInTheDocument();
  });

  it('pre-fills form fields when editing', () => {
    const vendor = {
      name: 'ACME',
      legal_name: 'ACME LLC',
      country: 'Saudi Arabia',
      vendor_type: 'hosting',
      criticality: 'critical',
      status: 'active',
      primary_contact_email: 'ali@example.com',
      inherent_risk_score: 20,
      residual_risk_score: 10,
    };
    render(<VendorFormModal open={true} vendor={vendor} onClose={onClose} onSubmit={onSubmit} />);
    expect(screen.getByDisplayValue('ACME')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ACME LLC')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Saudi Arabia')).toBeInTheDocument();
    expect(screen.getByDisplayValue('ali@example.com')).toBeInTheDocument();
    expect(screen.getByDisplayValue('20')).toBeInTheDocument();
    expect(screen.getByDisplayValue('10')).toBeInTheDocument();
  });

  it('calls onClose when close button clicked', async () => {
    const user = userEvent.setup();
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: /close/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when Cancel button clicked', async () => {
    const user = userEvent.setup();
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    await user.click(screen.getByRole('button', { name: /cancel/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows validation error when submitting with empty name', async () => {
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    // Submit the form directly — bypass the required HTML attribute that would
    // otherwise block submission entirely before React sees the event.
    const form = screen.getByRole('dialog').querySelector('form');
    fireEvent.submit(form);
    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onSubmit with converted numeric scores on successful create', async () => {
    const user = userEvent.setup();
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);

    // Fill minimum required field
    const nameInput = document.getElementById('vendor-name');
    await user.type(nameInput, 'NewVendor');

    // Fill numeric scores to exercise the Number() conversion path
    const inherentInput = document.getElementById('vendor-inherent');
    await user.type(inherentInput, '15');

    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });
    const payload = onSubmit.mock.calls[0][0];
    expect(payload.name).toBe('NewVendor');
    expect(payload.inherent_risk_score).toBe(15); // Number, not string
    expect(payload.residual_risk_score).toBeNull(); // empty → null
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('shows error message when onSubmit rejects', async () => {
    const user = userEvent.setup();
    onSubmit = vi.fn().mockRejectedValue({ response: { data: { detail: 'Server said no' } } });
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    const nameInput = document.getElementById('vendor-name');
    await user.type(nameInput, 'BadVendor');
    fireEvent.submit(screen.getByRole('dialog').querySelector('form'));
    await waitFor(() => {
      expect(screen.getByText('Server said no')).toBeInTheDocument();
    });
    expect(onClose).not.toHaveBeenCalled();
  });

  it('updates field value when user types', async () => {
    const user = userEvent.setup();
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    const nameInput = document.getElementById('vendor-name');
    await user.type(nameInput, 'TypedName');
    expect(nameInput.value).toBe('TypedName');
  });

  it('changes vendor_type via select', async () => {
    const user = userEvent.setup();
    render(<VendorFormModal open={true} vendor={null} onClose={onClose} onSubmit={onSubmit} />);
    const typeSelect = document.getElementById('vendor-type');
    await user.selectOptions(typeSelect, 'hosting');
    expect(typeSelect.value).toBe('hosting');
  });
});
