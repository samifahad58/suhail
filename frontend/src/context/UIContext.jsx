import React, { useState, useCallback, useEffect } from 'react';
import {
  getStoredLanguage,
  setStoredLanguage,
  getStoredTheme,
  setStoredTheme,
  t as translate,
} from '../locales/translations';
import UIContext from './UIContextBase';

export function UIProvider({ children }) {
  const [language, setLanguageState] = useState(getStoredLanguage);
  const [theme, setThemeState] = useState(getStoredTheme);

  const setLanguage = useCallback((lang) => {
    if (lang !== 'ar' && lang !== 'en') return;
    setLanguageState(lang);
    setStoredLanguage(lang);
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, []);

  const setTheme = useCallback((value) => {
    if (value !== 'dark' && value !== 'light') return;
    setThemeState(value);
    setStoredTheme(value);
    document.documentElement.setAttribute('data-theme', value);
    if (value === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const t = useCallback((key, params) => translate(language, key, params), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.style.fontFamily = language === 'ar' ? 'Cairo, sans-serif' : '';
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [language, theme]);

  const value = {
    language,
    setLanguage,
    theme,
    setTheme,
    t,
    isRtl: language === 'ar',
  };

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}
