/**
 * ThemeLanguageToggle
 * ===================
 * مكوّن مستقل لتبديل الثيم (داكن/فاتح) واللغة (عربي/English).
 * يقرأ الحالة ويكتب إلى UIContext → تنعكس تلقائياً على localStorage و DOM.
 *
 * الاستخدام:
 *   import ThemeLanguageToggle from '../components/ui/ThemeLanguageToggle';
 *   <ThemeLanguageToggle />
 */

import { Moon, Sun, Globe } from 'lucide-react';
import { useUI } from '../../context/useUI';

export default function ThemeLanguageToggle({ className = '' }) {
  const { theme, lang, toggleTheme, setLang, t } = useUI();

  const isDark = theme === 'dark';
  const isAr = lang === 'ar';

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {/* ── Theme toggle: Sun (light) / Moon (dark) ─────────────────────── */}
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={t('theme.toggle')}
        title={isDark ? t('theme.light') : t('theme.dark')}
        className="
          flex h-9 w-9 items-center justify-center rounded-xl
          border border-slate-200 bg-white
          text-slate-600 transition-all duration-200
          hover:border-slate-300 hover:bg-slate-50 hover:shadow-sm
          dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300
          dark:hover:border-slate-600 dark:hover:bg-slate-700
        "
      >
        {isDark ? (
          <Sun className="h-4 w-4 text-amber-400" />
        ) : (
          <Moon className="h-4 w-4 text-indigo-500" />
        )}
      </button>

      {/* ── Language toggle: AR ⇄ EN ─────────────────────────────────────── */}
      <button
        type="button"
        onClick={() => setLang(isAr ? 'en' : 'ar')}
        aria-label={t('language.toggle')}
        title={t('language.toggle')}
        className="
          flex h-9 items-center gap-1.5 rounded-xl
          border border-slate-200 bg-white px-3
          text-xs font-semibold text-slate-600 transition-all duration-200
          hover:border-slate-300 hover:bg-slate-50 hover:shadow-sm
          dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300
          dark:hover:border-slate-600 dark:hover:bg-slate-700
        "
      >
        <Globe className="h-3.5 w-3.5 shrink-0" />
        {/* Show the TARGET language (what you'll switch TO) */}
        <span>{isAr ? 'EN' : 'ع'}</span>
      </button>
    </div>
  );
}
