import React from 'react';
import { Check, X } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useScrollFade } from './useScrollFade';

const Checkmark = () => <Check className="w-5 h-5 text-emerald-500 mx-auto" />;
const Cross = () => <X className="w-5 h-5 text-slate-300 dark:text-slate-600 mx-auto" />;

export default function ComparisonSection() {
  const { t } = useUI();
  const { ref, isVisible } = useScrollFade();

  const rows = [
    {
      label: t('landing.comparison.row1'),
      suhail: <Checkmark />,
      foreign: <Cross />,
      excel: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.partial')}
        </span>
      ),
    },
    {
      label: t('landing.comparison.row2'),
      suhail: <Checkmark />,
      foreign: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.requiresCustom')}
        </span>
      ),
      excel: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.buildItYourself')}
        </span>
      ),
    },
    {
      label: t('landing.comparison.row3'),
      suhail: <Checkmark />,
      foreign: <Cross />,
      excel: <Cross />,
    },
    {
      label: t('landing.comparison.row4'),
      suhail: (
        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {t('landing.comparison.fast')}
        </span>
      ),
      foreign: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.months')}
        </span>
      ),
      excel: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.instantManual')}
        </span>
      ),
    },
    {
      label: t('landing.comparison.row5'),
      suhail: <Checkmark />,
      foreign: <Checkmark />,
      excel: <Cross />,
    },
    {
      label: t('landing.comparison.row6'),
      suhail: (
        <div className="flex flex-col items-center gap-0.5">
          <Checkmark />
          <span className="text-xs text-emerald-600 dark:text-emerald-400">
            {t('landing.comparison.complete')}
          </span>
        </div>
      ),
      foreign: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.restricted')}
        </span>
      ),
      excel: <Checkmark />,
    },
    {
      label: t('landing.comparison.row7'),
      suhail: (
        <span className="text-sm font-medium text-emerald-600 dark:text-emerald-400">
          {t('landing.comparison.competitive')}
        </span>
      ),
      foreign: <span className="text-sm text-red-500">{t('landing.comparison.veryHigh')}</span>,
      excel: (
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {t('landing.comparison.freeHiddenCosts')}
        </span>
      ),
    },
  ];

  return (
    <section
      ref={ref}
      className={`py-20 md:py-28 lg:py-32 bg-slate-50 dark:bg-slate-900/50 transition-all duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            {t('landing.comparison.title')}
          </h2>
          <div className="w-16 h-1 bg-gradient-to-r from-[#D4A843] to-transparent rounded-full mx-auto mb-5" />
          <p className="text-lg text-slate-600 dark:text-slate-400">
            {t('landing.comparison.subtitle')}
          </p>
        </div>

        {/* Desktop table */}
        <div className="hidden md:block overflow-x-auto rounded-2xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-800">
                <th className="text-start py-4 px-5 text-sm font-semibold text-slate-700 dark:text-slate-300 w-2/5" />
                {/* Suhail column — highlighted */}
                <th className="text-center py-4 px-5 bg-blue-50 dark:bg-blue-950/50 border-t-4 border-[#2E75B6]">
                  <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
                    {t('landing.comparison.colSuhail')}
                  </span>
                  <span className="inline-flex items-center text-xs bg-[#D4A843] text-black font-bold px-2 py-0.5 rounded-full ms-2">
                    ★
                  </span>
                </th>
                <th className="text-center py-4 px-5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t('landing.comparison.colForeign')}
                </th>
                <th className="text-center py-4 px-5 text-sm font-semibold text-slate-700 dark:text-slate-300">
                  {t('landing.comparison.colExcel')}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, idx) => (
                <tr
                  key={idx}
                  className="border-b border-slate-200 dark:border-slate-800 last:border-0 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                >
                  <td className="py-4 px-5 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/50">
                    {row.label}
                  </td>
                  <td className="py-4 px-5 text-center bg-blue-50/50 dark:bg-blue-950/20">
                    {row.suhail}
                  </td>
                  <td className="py-4 px-5 text-center">{row.foreign}</td>
                  <td className="py-4 px-5 text-center">{row.excel}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile cards */}
        <div className="md:hidden space-y-6">
          {/* Suhail card */}
          <div className="rounded-2xl border-2 border-[#2E75B6] overflow-hidden">
            <div className="bg-blue-50 dark:bg-blue-950/50 py-3 px-5 flex items-center justify-center gap-2">
              <span className="text-sm font-bold text-blue-700 dark:text-blue-300">
                {t('landing.comparison.colSuhail')}
              </span>
              <span className="text-xs bg-[#D4A843] text-black font-bold px-2 py-0.5 rounded-full">
                ★
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-3 px-5 bg-white dark:bg-slate-900"
                >
                  <span className="text-sm text-slate-600 dark:text-slate-400">{row.label}</span>
                  <div>{row.suhail}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Foreign card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 py-3 px-5 text-center">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('landing.comparison.colForeign')}
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-3 px-5 bg-white dark:bg-slate-900"
                >
                  <span className="text-sm text-slate-600 dark:text-slate-400">{row.label}</span>
                  <div>{row.foreign}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Excel card */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
            <div className="bg-slate-100 dark:bg-slate-800 py-3 px-5 text-center">
              <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                {t('landing.comparison.colExcel')}
              </span>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((row, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between py-3 px-5 bg-white dark:bg-slate-900"
                >
                  <span className="text-sm text-slate-600 dark:text-slate-400">{row.label}</span>
                  <div>{row.excel}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
