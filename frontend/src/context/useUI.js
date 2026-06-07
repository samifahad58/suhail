/**
 * UIProvider — Theme + Language + i18n Context
 * =============================================
 * يدير:
 *   • الثيم الداكن/الفاتح مع استمراريته عبر localStorage
 *   • اللغة (العربية/الإنجليزية) مع تبديل RTL/LTR على الـ DOM
 *   • دالة الترجمة t() تدعم المفاتيح المتداخلة مثل 'nav.dashboard'
 *
 * مفاتيح localStorage (نفس ما يقرأه index.html لمنع وميض):
 *   crms_theme  → 'dark' | 'light'
 *   crms_lang   → 'ar'   | 'en'
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

import ar from '../i18n/locales/ar.json';
import en from '../i18n/locales/en.json';

// ── Storage keys (يجب أن تطابق ما في index.html) ──────────────────────────
const KEY_THEME = 'crms_theme';
const KEY_LANG = 'crms_lang';

// ── Translation dictionaries ───────────────────────────────────────────────
const DICTS = { ar, en };

/**
 * يحلّ مفتاحاً متداخلاً مثل 'nav.dashboard' ← dict['nav']['dashboard']
 * يعيد المفتاح نفسه إذا لم يُوجد القيمة.
 * يدعم إعادة النصوص والمصفوفات والكائنات.
 */
function resolveKey(dict, key) {
  // Guard against callers passing undefined/null/non-string keys (e.g. when
  // a translation key is derived from a runtime value: `t(MAP[someProp])`
  // where MAP has no entry — without this, key.split crashes the page and
  // bubbles up to the Error Boundary as "an unexpected error occurred").
  if (typeof key !== 'string' || key.length === 0) return key ?? '';
  const parts = key.split('.');
  let result = dict;
  for (const part of parts) {
    if (result == null || typeof result !== 'object') return key;
    result = result[part];
  }
  if (result === undefined || result === null) return key;
  return result;
}

// ── Context ────────────────────────────────────────────────────────────────
const UIContext = createContext(null);

// ── Provider ───────────────────────────────────────────────────────────────
export const UIProvider = ({ children }) => {
  // ── Initialize from localStorage (يتجنب وميض الصفحة) ──────────────────
  const [theme, setThemeState] = useState(() => localStorage.getItem(KEY_THEME) || 'dark');
  const [lang, setLangState] = useState(() => localStorage.getItem(KEY_LANG) || 'ar');

  const isRtl = lang === 'ar';

  // ── Apply dark class to <html> whenever theme changes ───────────────────
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', theme);
    localStorage.setItem(KEY_THEME, theme);
  }, [theme]);

  // ── Apply dir + lang to <html> whenever language changes ────────────────
  useEffect(() => {
    const root = document.documentElement;
    root.dir = isRtl ? 'rtl' : 'ltr';
    root.lang = lang;
    localStorage.setItem(KEY_LANG, lang);
  }, [lang, isRtl]);

  // ── Public setters ───────────────────────────────────────────────────────
  const setTheme = useCallback((t) => {
    if (t === 'dark' || t === 'light') setThemeState(t);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const setLang = useCallback((l) => {
    if (l === 'ar' || l === 'en') setLangState(l);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  // ── Translation function — works like react-i18next's t() ───────────────
  //    Usage: t('nav.dashboard')  →  'لوحة التحكم' (ar) | 'Dashboard' (en)
  //    Supports arrays and objects (for landing page sections).
  const t = useCallback(
    (key, fallback) => {
      const dict = DICTS[lang] || DICTS.ar;
      const result = resolveKey(dict, key);
      // If resolveKey returned the key itself (not found), use fallback
      if (result === key) return fallback ?? key;
      return result;
    },
    [lang]
  );

  // ── Expose context value ─────────────────────────────────────────────────
  const value = {
    // State
    theme,
    lang,
    isRtl,

    // Setters
    setTheme,
    toggleTheme,
    setLang,
    toggleLang,

    // Translation
    t,

    // Backward-compatibility aliases used by older components
    language: lang,
    setIsRtl: (rtl) => setLangState(rtl ? 'ar' : 'en'),
  };

  return React.createElement(UIContext.Provider, { value }, children);
};

// ── Hook ───────────────────────────────────────────────────────────────────
export const useUI = () => {
  const ctx = useContext(UIContext);
  if (!ctx) throw new Error('useUI must be used within a UIProvider');
  return ctx;
};

export default UIProvider;
