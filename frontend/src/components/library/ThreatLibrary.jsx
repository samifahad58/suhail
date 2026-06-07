import React from 'react';
import { Plus, Save } from 'lucide-react';
import { useUI } from '../../context/useUI';

/**
 * ThreatLibrary – Reusable threat templates mapped to ECC Control IDs (NCA-ECC).
 */
const CATEGORIES = ['Infrastructure', 'Data Security', 'Access Management'];

function ThreatLibrary({ library, newLibEntry, onNewLibEntryChange, onAddToLibrary }) {
  const { t } = useUI();
  const handleSubmit = (e) => {
    e.preventDefault();
    onAddToLibrary();
  };

  return (
    <div className="flex flex-col gap-6">
      <section
        className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-700/50 dark:bg-slate-900/50"
        aria-labelledby="add-threat-heading"
      >
        <h2
          id="add-threat-heading"
          className="mb-4 flex items-center gap-2 text-base font-semibold text-slate-900 dark:text-slate-100"
        >
          <Plus className="h-4 w-4" aria-hidden />
          {t('library.addThreat')}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              placeholder={t('library.threatName')}
              value={newLibEntry.threat}
              onChange={(e) => onNewLibEntryChange({ ...newLibEntry, threat: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              aria-label={t('library.threatName')}
            />
            <input
              type="text"
              placeholder={t('library.controlRef')}
              value={newLibEntry.control}
              onChange={(e) => onNewLibEntryChange({ ...newLibEntry, control: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500"
              aria-label={t('library.controlRef')}
            />
            <select
              value={newLibEntry.category}
              onChange={(e) => onNewLibEntryChange({ ...newLibEntry, category: e.target.value })}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 outline-none focus:ring-2 focus:ring-sky-500 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100"
              aria-label={t('library.category')}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={!newLibEntry.threat?.trim() || !newLibEntry.control?.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Save className="h-4 w-4" aria-hidden />
              {t('library.addToLibrary')}
            </button>
          </div>
        </form>
      </section>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-700/50 dark:bg-slate-900/50">
        <div className="overflow-x-auto">
          <table
            className="w-full min-w-[500px] border-collapse text-right"
            role="grid"
            aria-label={t('library.title')}
          >
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 dark:border-slate-700/50 dark:bg-slate-800/50">
                <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {t('risks.id')}
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {t('risks.threat')}
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {t('library.category')}
                </th>
                <th className="px-4 py-3 text-xs font-semibold uppercase text-slate-500 dark:text-slate-400">
                  {t('library.controlRef')}
                </th>
              </tr>
            </thead>
            <tbody>
              {library.map((l) => (
                <tr
                  key={l.id}
                  className="border-b border-slate-200 hover:bg-slate-50 dark:border-slate-700/30 dark:hover:bg-slate-800/30"
                >
                  <td className="px-4 py-3 font-mono text-xs text-slate-500 dark:text-slate-400">
                    {l.id}
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-800 dark:text-slate-200">
                    {l.threat}
                  </td>
                  <td className="px-4 py-3 text-slate-600 dark:text-slate-300">{l.category}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full border border-sky-500/40 bg-sky-500/20 px-2 py-0.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                      {l.control}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default ThreatLibrary;
