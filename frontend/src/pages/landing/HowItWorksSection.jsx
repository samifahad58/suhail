import React from 'react';
import { Rocket, BarChart2, FileText } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useScrollFade } from './useScrollFade';

export default function HowItWorksSection() {
  const { t } = useUI();
  const { ref, isVisible } = useScrollFade();

  const steps = [
    {
      number: '01',
      icon: Rocket,
      iconColor: 'text-slate-300 dark:text-slate-600',
      title: t('landing.howItWorks.step1title'),
      desc: t('landing.howItWorks.step1desc'),
    },
    {
      number: '02',
      icon: BarChart2,
      iconColor: 'text-slate-300 dark:text-slate-600',
      title: t('landing.howItWorks.step2title'),
      desc: t('landing.howItWorks.step2desc'),
    },
    {
      number: '03',
      icon: FileText,
      iconColor: 'text-slate-300 dark:text-slate-600',
      title: t('landing.howItWorks.step3title'),
      desc: t('landing.howItWorks.step3desc'),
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
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            {t('landing.howItWorks.title')}
          </h2>
          <div className="w-16 h-1 bg-gradient-to-r from-[#D4A843] to-transparent rounded-full mx-auto mb-5" />
          <p className="text-lg text-slate-600 dark:text-slate-400">
            {t('landing.howItWorks.subtitle')}
          </p>
        </div>

        {/* 3 steps with connecting line */}
        <div className="relative grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Dashed connector line (desktop only) */}
          <div className="hidden md:block absolute top-6 start-[calc(16.67%+24px)] end-[calc(16.67%+24px)] border-t-2 border-dashed border-slate-200 dark:border-slate-700" />

          {steps.map((step, idx) => {
            const Icon = step.icon;
            return (
              <div
                key={idx}
                className="relative text-center p-6 rounded-2xl hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors duration-300"
              >
                {/* Number circle */}
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#0F2440] to-[#2E75B6] text-white font-bold text-lg flex items-center justify-center mx-auto shadow-lg shadow-blue-500/20">
                  {step.number}
                </div>
                {/* Muted icon below number */}
                <div className="flex items-center justify-center mt-4 mb-2">
                  <Icon className={`w-8 h-8 ${step.iconColor}`} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mt-4">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed max-w-xs mx-auto">
                  {step.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
