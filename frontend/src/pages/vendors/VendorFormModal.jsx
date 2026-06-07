import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import Button from '../../components/ui/Button';
import { useUI } from '../../context/useUI';

const EMPTY = {
  name: '',
  name_ar: '',
  legal_name: '',
  country: '',
  vendor_type: 'technology',
  criticality: 'medium',
  status: 'prospective',
  primary_contact_name: '',
  primary_contact_email: '',
  inherent_risk_score: '',
  residual_risk_score: '',
};

export default function VendorFormModal({ open, vendor, onClose, onSubmit }) {
  const { t } = useUI();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    if (vendor) {
      setForm({
        name: vendor.name || '',
        name_ar: vendor.name_ar || '',
        legal_name: vendor.legal_name || '',
        country: vendor.country || '',
        vendor_type: vendor.vendor_type || 'technology',
        criticality: vendor.criticality || 'medium',
        status: vendor.status || 'prospective',
        primary_contact_name: vendor.primary_contact_name || '',
        primary_contact_email: vendor.primary_contact_email || '',
        inherent_risk_score: vendor.inherent_risk_score ?? '',
        residual_risk_score: vendor.residual_risk_score ?? '',
      });
    } else {
      setForm(EMPTY);
    }
    setError(null);
  }, [open, vendor]);

  if (!open) return null;

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    if (!form.name.trim()) {
      setError(t('vendors.errors.nameRequired', 'Name is required'));
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        inherent_risk_score:
          form.inherent_risk_score === '' ? null : Number(form.inherent_risk_score),
        residual_risk_score:
          form.residual_risk_score === '' ? null : Number(form.residual_risk_score),
      };
      await onSubmit(payload);
      onClose();
    } catch (err) {
      setError(
        err?.response?.data?.detail ||
          err?.message ||
          t('vendors.errors.saveFailed', 'Failed to save vendor')
      );
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  const labelClass = 'mb-1 block text-xs font-medium text-slate-600 dark:text-slate-300';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        className="relative w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-700">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            {vendor ? t('vendors.editVendor', 'Edit Vendor') : t('vendors.addVendor', 'Add Vendor')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label={t('common.close', 'Close')}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-red-700/40 dark:bg-red-900/20 dark:text-red-300">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="vendor-name">
                {t('vendors.fields.name', 'Name (EN)')} *
              </label>
              <input
                id="vendor-name"
                name="name"
                value={form.name}
                onChange={onChange}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="vendor-name-ar">
                {t('vendors.fields.nameAr', 'الاسم بالعربية')}
              </label>
              <input
                id="vendor-name-ar"
                name="name_ar"
                value={form.name_ar}
                onChange={onChange}
                className={inputClass}
              />
            </div>
            <div className="md:col-span-2">
              <label className={labelClass} htmlFor="vendor-legal">
                {t('vendors.fields.legalName', 'Legal Name')}
              </label>
              <input
                id="vendor-legal"
                name="legal_name"
                value={form.legal_name}
                onChange={onChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-type">
                {t('vendors.fields.type', 'Type')}
              </label>
              <select
                id="vendor-type"
                name="vendor_type"
                value={form.vendor_type}
                onChange={onChange}
                className={inputClass}
              >
                <option value="technology">{t('vendors.type.technology', 'Technology')}</option>
                <option value="hosting">{t('vendors.type.hosting', 'Hosting')}</option>
                <option value="consulting">{t('vendors.type.consulting', 'Consulting')}</option>
                <option value="legal">{t('vendors.type.legal', 'Legal')}</option>
                <option value="financial">{t('vendors.type.financial', 'Financial')}</option>
                <option value="hardware">{t('vendors.type.hardware', 'Hardware')}</option>
                <option value="outsourcing">{t('vendors.type.outsourcing', 'Outsourcing')}</option>
                <option value="other">{t('vendors.type.other', 'Other')}</option>
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-criticality">
                {t('vendors.fields.criticality', 'Criticality')}
              </label>
              <select
                id="vendor-criticality"
                name="criticality"
                value={form.criticality}
                onChange={onChange}
                className={inputClass}
              >
                <option value="low">{t('vendors.criticality.low', 'Low')}</option>
                <option value="medium">{t('vendors.criticality.medium', 'Medium')}</option>
                <option value="high">{t('vendors.criticality.high', 'High')}</option>
                <option value="critical">{t('vendors.criticality.critical', 'Critical')}</option>
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-status">
                {t('vendors.fields.status', 'Status')}
              </label>
              <select
                id="vendor-status"
                name="status"
                value={form.status}
                onChange={onChange}
                className={inputClass}
              >
                <option value="prospective">
                  {t('vendors.status.prospective', 'Prospective')}
                </option>
                <option value="active">{t('vendors.status.active', 'Active')}</option>
                <option value="suspended">{t('vendors.status.suspended', 'Suspended')}</option>
                <option value="terminated">{t('vendors.status.terminated', 'Terminated')}</option>
              </select>
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-country">
                {t('vendors.fields.country', 'Country')}
              </label>
              <input
                id="vendor-country"
                name="country"
                value={form.country}
                onChange={onChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-contact">
                {t('vendors.fields.contactName', 'Primary Contact')}
              </label>
              <input
                id="vendor-contact"
                name="primary_contact_name"
                value={form.primary_contact_name}
                onChange={onChange}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="vendor-email">
                {t('vendors.fields.contactEmail', 'Contact Email')}
              </label>
              <input
                id="vendor-email"
                name="primary_contact_email"
                type="email"
                value={form.primary_contact_email}
                onChange={onChange}
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass} htmlFor="vendor-inherent">
                {t('vendors.fields.inherentRisk', 'Inherent Risk Score')}
              </label>
              <input
                id="vendor-inherent"
                name="inherent_risk_score"
                type="number"
                min="1"
                max="25"
                value={form.inherent_risk_score}
                onChange={onChange}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="vendor-residual">
                {t('vendors.fields.residualRisk', 'Residual Risk Score')}
              </label>
              <input
                id="vendor-residual"
                name="residual_risk_score"
                type="number"
                min="1"
                max="25"
                value={form.residual_risk_score}
                onChange={onChange}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-4 dark:border-slate-700">
            <Button type="button" variant="outline" onClick={onClose} disabled={saving}>
              {t('common.cancel', 'Cancel')}
            </Button>
            <Button type="submit" variant="primary" loading={saving}>
              {vendor ? t('common.save', 'Save') : t('vendors.addVendor', 'Add Vendor')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
