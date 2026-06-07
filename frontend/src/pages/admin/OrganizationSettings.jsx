/**
 * Organization Settings — Admin Panel
 * Stores settings in localStorage (key: crms_org_settings)
 * Syncs org name + logo to BrandingContext (sidebar / header)
 * Syncs language + theme to UIContext (applies immediately app-wide)
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Building2,
  Upload,
  Save,
  RotateCcw,
  CheckCircle2,
  AlertCircle,
  Globe,
  Palette,
  Phone,
  Mail,
  MapPin,
  Link,
  FileText,
  Hash,
  Briefcase,
  Sun,
  Moon,
  Languages,
} from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';
import { useUI } from '../../context/useUI';

// ── Constants ─────────────────────────────────────────────────────────────────
const LS_KEY = 'crms_org_settings';

const DEFAULTS = {
  nameAr: '',
  nameEn: '',
  sector: '',
  eccLicense: '',
  description: '',
  email: '',
  phone: '',
  website: '',
  address: '',
  logoPreview: null,
  defaultLanguage: 'ar',
  defaultTheme: 'dark',
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function loadFromStorage() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return { ...DEFAULTS };
}

function saveToStorage(data) {
  // Don't persist the full base64 logo — too large; persist separately
  const { logoPreview, ...rest } = data;
  localStorage.setItem(LS_KEY, JSON.stringify(rest));
  // Logo stored separately to avoid quota issues with large base64
  if (logoPreview) {
    try {
      localStorage.setItem('crms_org_logo', logoPreview);
    } catch {
      /* quota */
    }
  } else {
    localStorage.removeItem('crms_org_logo');
  }
}

function loadLogoFromStorage() {
  try {
    return localStorage.getItem('crms_org_logo') || null;
  } catch {
    return null;
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────
function SectionTitle({ icon: Icon, label }) {
  return (
    <div className="flex items-center gap-2 mb-4 pb-2 border-b border-slate-200 dark:border-slate-700">
      <Icon className="h-4 w-4 text-sky-500" />
      <span className="text-sm font-semibold text-slate-700 dark:text-slate-200 uppercase tracking-wide">
        {label}
      </span>
    </div>
  );
}

function Field({ label, hint, required, children }) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-600 dark:text-slate-300">
        {label}
        {required && <span className="text-red-500 ms-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-400 dark:text-slate-500">{hint}</p>}
    </div>
  );
}

const inputCls = `
  w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
  text-slate-900 placeholder-slate-400 shadow-sm transition
  focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500
  dark:border-slate-600 dark:bg-slate-700 dark:text-white dark:placeholder-slate-400
  dark:focus:border-sky-400 dark:focus:ring-sky-400
`.trim();

const selectCls = `
  w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm
  text-slate-900 shadow-sm transition cursor-pointer
  focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500
  dark:border-slate-600 dark:bg-slate-700 dark:text-white
  dark:focus:border-sky-400 dark:focus:ring-sky-400
`.trim();

// ── Main Component ────────────────────────────────────────────────────────────
const OrganizationSettings = () => {
  const { updateBranding } = useBranding();
  const { t, setLang, setTheme } = useUI();

  const SECTORS = useMemo(
    () => [
      { value: 'government', label: t('orgSettings.sectors.government') },
      { value: 'finance', label: t('orgSettings.sectors.finance') },
      { value: 'health', label: t('orgSettings.sectors.health') },
      { value: 'telecom', label: t('orgSettings.sectors.telecom') },
      { value: 'energy', label: t('orgSettings.sectors.energy') },
      { value: 'education', label: t('orgSettings.sectors.education') },
      { value: 'retail', label: t('orgSettings.sectors.retail') },
      { value: 'manufacturing', label: t('orgSettings.sectors.manufacturing') },
      { value: 'other', label: t('orgSettings.sectors.other') },
    ],
    [t]
  );

  const [form, setForm] = useState(() => ({
    ...loadFromStorage(),
    logoPreview: loadLogoFromStorage(),
  }));
  const [saved, setSaved] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [error, setError] = useState('');
  const logoInputRef = useRef(null);
  const originalRef = useRef(JSON.stringify(form));

  // Track unsaved changes
  useEffect(() => {
    setHasChanges(JSON.stringify(form) !== originalRef.current);
  }, [form]);

  const set = (field) => (e) => {
    const val = e && e.target ? e.target.value : e;
    setForm((prev) => ({ ...prev, [field]: val }));
  };

  // ── Logo Upload ──────────────────────────────────────────────────────────
  const handleLogoChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError(t('orgSettings.logoTooLarge'));
      return;
    }
    if (!file.type.startsWith('image/')) {
      setError(t('orgSettings.logoInvalidType'));
      return;
    }
    setError('');

    const reader = new FileReader();
    reader.onloadend = () => {
      setForm((prev) => ({ ...prev, logoPreview: reader.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveLogo = () => {
    setForm((prev) => ({ ...prev, logoPreview: null }));
    if (logoInputRef.current) logoInputRef.current.value = '';
  };

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = () => {
    if (!form.nameAr && !form.nameEn) {
      setError(t('orgSettings.nameRequired'));
      return;
    }
    setError('');

    // Persist to localStorage
    saveToStorage(form);
    originalRef.current = JSON.stringify(form);
    setHasChanges(false);

    // Sync branding context → sidebar shows updated org name/logo
    const displayName = form.nameAr || form.nameEn || 'سهيل';
    updateBranding({
      organization_name: displayName,
      organization_logo: form.logoPreview,
    });

    // Apply language + theme immediately
    setLang(form.defaultLanguage);
    setTheme(form.defaultTheme);

    // Show success toast
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  // ── Reset ─────────────────────────────────────────────────────────────────
  const handleReset = () => {
    if (!window.confirm(t('orgSettings.resetConfirm'))) return;
    localStorage.removeItem(LS_KEY);
    localStorage.removeItem('crms_org_logo');
    const fresh = { ...DEFAULTS, logoPreview: null };
    setForm(fresh);
    originalRef.current = JSON.stringify(fresh);
    setHasChanges(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/10 dark:bg-sky-500/20">
            <Building2 className="h-5 w-5 text-sky-600 dark:text-sky-400" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white">
              {t('orgSettings.pageTitle')}
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {t('orgSettings.pageSubtitle')}
            </p>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            {t('orgSettings.reset')}
          </button>
          <button
            onClick={handleSave}
            disabled={!hasChanges}
            className="flex items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {t('orgSettings.save')}
          </button>
        </div>
      </div>

      {/* Toast messages */}
      {saved && (
        <div className="flex items-center gap-3 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-green-800 dark:border-green-800 dark:bg-green-900/20 dark:text-green-300">
          <CheckCircle2 className="h-5 w-5 flex-shrink-0 text-green-500" />
          <span className="text-sm font-medium">{t('orgSettings.savedSuccess')}</span>
        </div>
      )}
      {error && (
        <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          <AlertCircle className="h-5 w-5 flex-shrink-0 text-red-500" />
          <span className="text-sm font-medium">{error}</span>
        </div>
      )}

      {/* ── Section 1: Identity ─────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <SectionTitle icon={Building2} label={t('orgSettings.identity')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('orgSettings.nameAr')} required>
            <input
              className={inputCls}
              dir="rtl"
              placeholder={t('orgSettings.nameArPlaceholder')}
              value={form.nameAr}
              onChange={set('nameAr')}
            />
          </Field>
          <Field label={t('orgSettings.nameEn')} required>
            <input
              className={inputCls}
              dir="ltr"
              placeholder={t('orgSettings.nameEnPlaceholder')}
              value={form.nameEn}
              onChange={set('nameEn')}
            />
          </Field>

          <Field label={t('orgSettings.sector')}>
            <select className={selectCls} value={form.sector} onChange={set('sector')}>
              <option value="">{t('orgSettings.selectSector')}</option>
              {SECTORS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label={t('orgSettings.eccLicense')} hint={t('orgSettings.eccLicenseHint')}>
            <div className="relative">
              <Hash className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + ' ps-9'}
                placeholder="ECC-XXXX-XXXX"
                value={form.eccLicense}
                onChange={set('eccLicense')}
              />
            </div>
          </Field>

          <div className="sm:col-span-2">
            <Field label={t('orgSettings.description')}>
              <textarea
                className={inputCls + ' resize-none'}
                rows={3}
                placeholder={t('orgSettings.descPlaceholder')}
                value={form.description}
                onChange={set('description')}
              />
            </Field>
          </div>
        </div>
      </div>

      {/* ── Section 2: Contact ──────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <SectionTitle icon={Phone} label={t('orgSettings.contact')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label={t('orgSettings.email')}>
            <div className="relative">
              <Mail className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                className={inputCls + ' ps-9'}
                dir="ltr"
                placeholder="info@organization.com"
                value={form.email}
                onChange={set('email')}
              />
            </div>
          </Field>

          <Field label={t('orgSettings.phone')}>
            <div className="relative">
              <Phone className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="tel"
                className={inputCls + ' ps-9'}
                dir="ltr"
                placeholder="+966 50 123 4567"
                value={form.phone}
                onChange={set('phone')}
              />
            </div>
          </Field>

          <Field label={t('orgSettings.website')}>
            <div className="relative">
              <Link className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="url"
                className={inputCls + ' ps-9'}
                dir="ltr"
                placeholder="https://www.organization.com"
                value={form.website}
                onChange={set('website')}
              />
            </div>
          </Field>

          <Field label={t('orgSettings.address')}>
            <div className="relative">
              <MapPin className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                className={inputCls + ' ps-9'}
                placeholder={t('orgSettings.addressPlaceholder')}
                value={form.address}
                onChange={set('address')}
              />
            </div>
          </Field>
        </div>
      </div>

      {/* ── Section 3: Branding ─────────────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <SectionTitle icon={Palette} label={t('orgSettings.branding')} />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
          {/* Logo Preview */}
          <div className="flex-shrink-0">
            <p className="mb-2 text-xs font-medium text-slate-600 dark:text-slate-300">
              {t('orgSettings.logo')}
            </p>
            <div className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 dark:border-slate-600 dark:bg-slate-700">
              {form.logoPreview ? (
                <img
                  src={form.logoPreview}
                  alt="Organization Logo"
                  className="h-full w-full object-contain"
                />
              ) : (
                <div className="text-center text-slate-400">
                  <Building2 className="mx-auto h-10 w-10 opacity-40" />
                  <p className="mt-1 text-[10px]">{t('orgSettings.noLogo')}</p>
                </div>
              )}
            </div>
          </div>

          {/* Upload controls */}
          <div className="flex flex-1 flex-col justify-center gap-3">
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              onChange={handleLogoChange}
              className="hidden"
              id="org-logo-upload"
            />
            <label
              htmlFor="org-logo-upload"
              className="flex cursor-pointer items-center gap-2 self-start rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-200 dark:hover:bg-slate-600"
            >
              <Upload className="h-4 w-4" />
              {t('orgSettings.uploadLogo')}
            </label>

            {form.logoPreview && (
              <button
                type="button"
                onClick={handleRemoveLogo}
                className="self-start text-xs text-red-500 hover:text-red-700 underline"
              >
                {t('orgSettings.removeLogo')}
              </button>
            )}

            <p className="text-xs text-slate-400 dark:text-slate-500">
              {t('orgSettings.logoSizeLimit')}
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              {t('orgSettings.logoUsage')}
            </p>
          </div>
        </div>
      </div>

      {/* ── Section 4: System Defaults ──────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <SectionTitle icon={Globe} label={t('orgSettings.systemDefaults')} />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {/* Language */}
          <Field label={t('orgSettings.defaultLang')}>
            <div className="flex gap-2">
              {[
                { val: 'ar', label: 'العربية', icon: Languages },
                { val: 'en', label: 'English', icon: Languages },
              ].map(({ val, label }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, defaultLanguage: val }))}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    form.defaultLanguage === val
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                  }`}
                >
                  <Languages className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </Field>

          {/* Theme */}
          <Field label={t('orgSettings.defaultTheme')}>
            <div className="flex gap-2">
              {[
                { val: 'dark', label: t('orgSettings.dark'), icon: Moon },
                { val: 'light', label: t('orgSettings.light'), icon: Sun },
              ].map(({ val, label, icon: Icon }) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setForm((p) => ({ ...p, defaultTheme: val }))}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                    form.defaultTheme === val
                      ? 'border-sky-500 bg-sky-50 text-sky-700 dark:border-sky-400 dark:bg-sky-500/20 dark:text-sky-300'
                      : 'border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </button>
              ))}
            </div>
          </Field>
        </div>

        <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">
          * {t('orgSettings.systemDefaultsNote')}
        </p>
      </div>

      {/* ── Bottom Save Bar ─────────────────────────────────────────────────── */}
      {hasChanges && (
        <div className="sticky bottom-4 flex items-center justify-between rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3 shadow-lg dark:border-amber-700 dark:bg-amber-900/20">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
            {t('orgSettings.unsavedChanges')}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => {
                setForm({ ...loadFromStorage(), logoPreview: loadLogoFromStorage() });
                setHasChanges(false);
              }}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-amber-700 hover:bg-amber-100 dark:text-amber-300 dark:hover:bg-amber-800/30"
            >
              {t('orgSettings.discard')}
            </button>
            <button
              onClick={handleSave}
              className="flex items-center gap-2 rounded-lg bg-amber-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-amber-700"
            >
              <Save className="h-4 w-4" />
              {t('orgSettings.saveNow')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationSettings;
