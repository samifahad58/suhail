/**
 * GlobalSearch — T-505
 * Navbar search bar with dropdown results, keyboard navigation, Ctrl+K shortcut.
 * Supports light + dark mode.
 */
import { useState, useRef, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  X,
  Loader2,
  AlertTriangle,
  FileText,
  Shield,
  ClipboardCheck,
  AlertCircle,
  Server,
} from 'lucide-react';
import { searchAPI } from '../../services/api';
import { useUI } from '../../context/useUI';

/* ── constants ── */
const ICON_MAP = {
  AlertTriangle,
  FileText,
  Shield,
  ClipboardCheck,
  AlertCircle,
  Server,
};

const MODULE_BADGE = {
  risks: 'bg-red-100    text-red-700    dark:bg-red-900/30    dark:text-red-300',
  policies: 'bg-blue-100   text-blue-700   dark:bg-blue-900/30   dark:text-blue-300',
  controls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300',
  audit: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300',
  findings: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300',
  assets: 'bg-slate-100  text-slate-600  dark:bg-slate-700     dark:text-slate-300',
};

const MODULE_ICON_BG = {
  risks: 'bg-red-100    text-red-600    dark:bg-red-900/30    dark:text-red-400',
  policies: 'bg-blue-100   text-blue-600   dark:bg-blue-900/30   dark:text-blue-400',
  controls: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400',
  audit: 'bg-purple-100 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400',
  findings: 'bg-orange-100 text-orange-600 dark:bg-orange-900/30 dark:text-orange-400',
  assets: 'bg-slate-100  text-slate-500  dark:bg-slate-700     dark:text-slate-400',
};

/* ════════════════════════════════════════════════════════════════════════════
   COMPONENT
   ════════════════════════════════════════════════════════════════════════════ */
export default function GlobalSearch() {
  const { t, isRtl } = useUI();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [moduleFilter, setModuleFilter] = useState('');

  const inputRef = useRef(null);
  const wrapperRef = useRef(null);
  const debounceRef = useRef(null);

  /* ── search ── */
  const doSearch = useCallback(async (q, mod) => {
    if (!q || q.length < 2) {
      setResults([]);
      setIsOpen(false);
      return;
    }
    setLoading(true);
    try {
      const resp = await searchAPI.search(q, mod);
      const list = resp.data?.results ?? [];
      setResults(list);
      setIsOpen(true);
    } catch {
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    setSelectedIndex(-1);
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => doSearch(val, moduleFilter), 300);
  };

  /* ── keyboard navigation ── */
  const handleKeyDown = (e) => {
    if (!isOpen) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      handleSelect(results[selectedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
      inputRef.current?.blur();
    }
  };

  /* ── Ctrl+K global shortcut ── */
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, []);

  /* ── click outside to close ── */
  useEffect(() => {
    const handler = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* ── navigation on select ── */
  const handleSelect = (result) => {
    setIsOpen(false);
    setQuery('');
    navigate(result.url);
  };

  const handleClear = () => {
    setQuery('');
    setResults([]);
    setIsOpen(false);
    inputRef.current?.focus();
  };

  const handleModuleFilter = (mod) => {
    setModuleFilter(mod);
    doSearch(query, mod);
  };

  /* ── group results by module for filter tabs ── */
  const groupedModules = results.reduce((acc, r) => {
    if (!acc[r.module]) acc[r.module] = { label: r.module_label, count: 0 };
    acc[r.module].count++;
    return acc;
  }, {});

  /* ── render ── */
  const dropdownSide = isRtl ? 'right-0' : 'left-0';

  return (
    <div
      className="relative"
      ref={wrapperRef}
      role="search"
      aria-label={t('search.label') || 'البحث الشامل'}
    >
      {/* Input */}
      <div className="relative flex items-center">
        <Search
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400 ${isRtl ? 'right-3' : 'left-3'}`}
        />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label={t('search.placeholder') || 'بحث...'}
          aria-expanded={isOpen}
          aria-controls="global-search-listbox"
          aria-autocomplete="list"
          aria-activedescendant={selectedIndex >= 0 ? `search-option-${selectedIndex}` : undefined}
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => results.length > 0 && setIsOpen(true)}
          placeholder={t('search.placeholder') || 'بحث... (Ctrl+K)'}
          className={`
            h-9 w-56 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800
            placeholder-slate-400 outline-none transition
            focus:border-sky-400 focus:bg-white focus:ring-2 focus:ring-sky-400/20
            dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200
            dark:placeholder-slate-500
            dark:focus:border-sky-500 dark:focus:bg-slate-900
            ${isRtl ? 'pr-9' : 'pl-9'}
            ${query ? (isRtl ? 'pl-8' : 'pr-8') : ''}
          `}
        />
        {loading && (
          <Loader2
            aria-hidden="true"
            className={`pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-slate-400 ${isRtl ? 'left-2.5' : 'right-2.5'}`}
          />
        )}
        {!loading && query && (
          <button
            onClick={handleClear}
            aria-label={t('search.clear') || 'مسح البحث'}
            className={`absolute top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 ${isRtl ? 'left-2' : 'right-2'}`}
          >
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && (
        <div
          id="global-search-listbox"
          role="listbox"
          aria-label={t('search.results') || 'نتائج البحث'}
          className={`absolute top-full z-50 mt-2 w-[22rem] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800 ${dropdownSide}`}
        >
          {/* Live region for result count */}
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {!loading && results.length > 0
              ? `${results.length} ${t('search.resultsFound') || 'نتيجة'}`
              : !loading && query.length >= 2
                ? t('search.noResults') || 'لا توجد نتائج'
                : ''}
          </div>
          {/* Module filter tabs */}
          {results.length > 0 && (
            <div className="flex gap-1 overflow-x-auto border-b border-slate-100 p-2 dark:border-slate-700">
              <FilterTab
                label={`${t('search.all') || 'الكل'} (${results.length})`}
                active={!moduleFilter}
                onClick={() => handleModuleFilter('')}
              />
              {Object.entries(groupedModules).map(([mod, info]) => (
                <FilterTab
                  key={mod}
                  label={`${info.label} (${info.count})`}
                  active={moduleFilter === mod}
                  onClick={() => handleModuleFilter(mod)}
                />
              ))}
            </div>
          )}

          {/* Body */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 py-6 text-sm text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" />
              {t('search.searching') || 'جاري البحث...'}
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              {t('search.noResults') || 'لا توجد نتائج'}{' '}
              <span className="font-medium">
                {'"'}
                {query}
                {'"'}
              </span>
            </div>
          ) : (
            <ul role="listbox" className="max-h-80 overflow-y-auto py-1">
              {results.map((result, idx) => {
                const Icon = ICON_MAP[result.icon] ?? Search;
                const iconBg = MODULE_ICON_BG[result.module] ?? MODULE_ICON_BG.assets;
                const badge = MODULE_BADGE[result.module] ?? MODULE_BADGE.assets;
                const isSelected = idx === selectedIndex;

                return (
                  <li
                    key={`${result.module}-${result.id}`}
                    id={`search-option-${idx}`}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      onClick={() => handleSelect(result)}
                      aria-label={`${result.title} — ${result.module_label}`}
                      className={`flex w-full items-start gap-3 px-3 py-2.5 text-start transition
                        ${
                          isSelected
                            ? 'bg-sky-50 dark:bg-sky-900/20'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-700/50'
                        }`}
                    >
                      {/* Icon */}
                      <div
                        aria-hidden="true"
                        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${iconBg}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </div>

                      {/* Text */}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-100">
                          {result.title}
                        </p>
                        {result.subtitle && (
                          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                            {result.subtitle}
                          </p>
                        )}
                        <span
                          aria-hidden="true"
                          className={`mt-1 inline-block rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${badge}`}
                        >
                          {result.module_label}
                        </span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {/* Footer hint */}
          {results.length > 0 && (
            <div className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 dark:border-slate-700">
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 text-[10px] text-slate-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-400">
                ↑↓
              </kbd>
              <span className="text-[10px] text-slate-400">للتنقل</span>
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 text-[10px] text-slate-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-400">
                Enter
              </kbd>
              <span className="text-[10px] text-slate-400">للانتقال</span>
              <kbd className="rounded border border-slate-200 bg-slate-100 px-1 py-0.5 text-[10px] text-slate-500 dark:border-slate-600 dark:bg-slate-700 dark:text-slate-400">
                Esc
              </kbd>
              <span className="text-[10px] text-slate-400">للإغلاق</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function FilterTab({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`shrink-0 rounded-md px-2 py-1 text-[11px] font-medium transition ${
        active
          ? 'bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-300'
          : 'text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-200'
      }`}
    >
      {label}
    </button>
  );
}
