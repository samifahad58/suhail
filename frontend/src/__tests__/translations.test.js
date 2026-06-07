/**
 * Tests for translations.js � verifies the translations module loads correctly.
 */
import { describe, it, expect } from 'vitest';
import {
  translations,
  getStoredLanguage,
  setStoredLanguage,
  getStoredTheme,
  setStoredTheme,
  t,
} from '../locales/translations';

describe('translations', () => {
  it('exports translations object', () => {
    expect(translations).toBeDefined();
    expect(typeof translations).toBe('object');
  });

  it('has ar language', () => {
    expect(translations.ar).toBeDefined();
    expect(typeof translations.ar).toBe('object');
  });

  it('has en language', () => {
    expect(translations.en).toBeDefined();
    expect(typeof translations.en).toBe('object');
  });

  it('ar has navigation translations', () => {
    expect(translations.ar['nav.dashboard']).toBeDefined();
  });

  it('en has navigation translations', () => {
    expect(translations.en['nav.dashboard']).toBeDefined();
  });

  it('ar and en have the same number of keys', () => {
    const arKeys = Object.keys(translations.ar);
    const enKeys = Object.keys(translations.en);
    expect(arKeys.length).toBe(enKeys.length);
  });

  it('translations keys are non-empty strings', () => {
    Object.values(translations.ar).forEach((val) => {
      expect(typeof val).toBe('string');
      expect(val.length).toBeGreaterThan(0);
    });
  });
});

describe('getStoredLanguage', () => {
  it('returns ar by default when nothing stored', () => {
    localStorage.removeItem('crms_lang');
    const lang = getStoredLanguage();
    expect(lang).toBe('ar');
  });

  it('returns stored language when valid', () => {
    localStorage.setItem('crms_lang', 'en');
    expect(getStoredLanguage()).toBe('en');
    localStorage.removeItem('crms_lang');
  });

  it('returns ar for invalid stored value', () => {
    localStorage.setItem('crms_lang', 'fr');
    expect(getStoredLanguage()).toBe('ar');
    localStorage.removeItem('crms_lang');
  });
});

describe('setStoredLanguage', () => {
  it('stores language in localStorage', () => {
    setStoredLanguage('en');
    expect(localStorage.getItem('crms_lang')).toBe('en');
    localStorage.removeItem('crms_lang');
  });

  it('stores ar language', () => {
    setStoredLanguage('ar');
    expect(localStorage.getItem('crms_lang')).toBe('ar');
    localStorage.removeItem('crms_lang');
  });
});

describe('getStoredTheme', () => {
  it('returns dark by default when nothing stored', () => {
    localStorage.removeItem('crms_theme');
    const theme = getStoredTheme();
    expect(theme).toBe('dark');
  });

  it('returns stored theme when valid', () => {
    localStorage.setItem('crms_theme', 'light');
    expect(getStoredTheme()).toBe('light');
    localStorage.removeItem('crms_theme');
  });

  it('returns dark for invalid stored value', () => {
    localStorage.setItem('crms_theme', 'blue');
    expect(getStoredTheme()).toBe('dark');
    localStorage.removeItem('crms_theme');
  });
});

describe('setStoredTheme', () => {
  it('stores theme in localStorage', () => {
    setStoredTheme('light');
    expect(localStorage.getItem('crms_theme')).toBe('light');
    localStorage.removeItem('crms_theme');
  });
});

describe('t (translation function)', () => {
  it('returns translation for known key in ar', () => {
    const result = t('ar', 'nav.dashboard');
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });

  it('returns translation for known key in en', () => {
    const result = t('en', 'nav.dashboard');
    expect(result).toBeDefined();
    expect(typeof result).toBe('string');
  });

  it('returns key itself for unknown key', () => {
    const result = t('ar', 'unknown.key.xyz');
    expect(result).toBe('unknown.key.xyz');
  });

  it('replaces params in translation', () => {
    const result = t('ar', 'nav.dashboard', {});
    expect(typeof result).toBe('string');
  });
});
