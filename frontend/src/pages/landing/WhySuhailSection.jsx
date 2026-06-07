import React from 'react';
import { Star, Shield, Zap } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useScrollFade } from './useScrollFade';

export default function WhySuhailSection() {
  const { t } = useUI();
  const { ref, isVisible } = useScrollFade();

  const points = [
    {
      icon: Star,
      color: 'text-amber-500',
      bg: 'bg-amber-50 dark:bg-amber-900/20',
      title: t('landing.whySuhail.point1title'),
      desc: t('landing.whySuhail.point1desc'),
    },
    {
      icon: Shield,
      color: 'text-blue-600',
      bg: 'bg-blue-50 dark:bg-blue-900/20',
      title: t('landing.whySuhail.point2title'),
      desc: t('landing.whySuhail.point2desc'),
    },
    {
      icon: Zap,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50 dark:bg-emerald-900/20',
      title: t('landing.whySuhail.point3title'),
      desc: t('landing.whySuhail.point3desc'),
    },
  ];

  return (
    <section
      ref={ref}
      className={`py-20 md:py-28 lg:py-32 bg-white dark:bg-slate-950 transition-all duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-16">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-[#2E75B6] bg-blue-50 dark:bg-blue-900/20 px-3 py-1.5 rounded-full border border-blue-200 dark:border-blue-800 mb-4">
            {t('landing.whySuhail.label')}
          </span>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            {t('landing.whySuhail.title')}
          </h2>
          {/* Gold underline */}
          <div className="w-16 h-1 bg-gradient-to-r from-[#D4A843] to-transparent rounded-full mx-auto mt-4 mb-8" />
          <p className="text-lg text-slate-600 dark:text-slate-400 leading-relaxed max-w-2xl mx-auto text-center">
            {t('landing.whySuhail.text')}
          </p>
        </div>

        {/* 3 cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">
          {points.map((point, idx) => {
            const Icon = point.icon;
            return (
              <div
                key={idx}
                className="group p-6 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 hover:-translate-y-1 hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 transition-all duration-300 text-center"
              >
                <div
                  className={`w-12 h-12 rounded-xl ${point.bg} flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform duration-300`}
                >
                  <Icon className={`w-6 h-6 ${point.color}`} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                  {point.title}
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                  {point.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
