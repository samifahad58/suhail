import React from 'react';
import { Globe, TrendingUp, Headphones, Star } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useScrollFade } from './useScrollFade';

export default function PartnersSection() {
  const { t } = useUI();
  const { ref, isVisible } = useScrollFade();

  const benefits = [
    {
      icon: Globe,
      title: t('landing.partners.b1title'),
      desc: t('landing.partners.b1desc'),
    },
    {
      icon: TrendingUp,
      title: t('landing.partners.b2title'),
      desc: t('landing.partners.b2desc'),
    },
    {
      icon: Headphones,
      title: t('landing.partners.b3title'),
      desc: t('landing.partners.b3desc'),
    },
    {
      icon: Star,
      title: t('landing.partners.b4title'),
      desc: t('landing.partners.b4desc'),
    },
  ];

  return (
    <section
      id="partners"
      ref={ref}
      className={`py-20 md:py-28 lg:py-32 bg-white dark:bg-slate-950 transition-all duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-br from-[#0F2440] to-[#1a3a5c] rounded-3xl p-8 md:p-12">
          {/* Header */}
          <div className="text-center mb-10">
            <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
              {t('landing.partners.question')}
            </h2>
            <div className="w-16 h-1 bg-gradient-to-r from-[#D4A843] to-transparent rounded-full mx-auto mb-6" />
            <p className="text-lg text-slate-300 max-w-xl mx-auto">
              {t('landing.partners.subtitle')}
            </p>
          </div>

          {/* 4 benefit cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
            {benefits.map((b, idx) => {
              const Icon = b.icon;
              return (
                <div
                  key={idx}
                  className="bg-white/10 border border-white/20 rounded-2xl p-6 hover:bg-white/15 transition-colors duration-300"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-10 h-10 rounded-lg bg-[#D4A843]/20 flex items-center justify-center flex-shrink-0">
                      <Icon className="w-5 h-5 text-[#D4A843]" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white mb-1">{b.title}</h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{b.desc}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CTA */}
          <div className="text-center mt-10">
            <a
              href="/login"
              className="inline-flex items-center px-8 py-4 rounded-xl bg-white text-[#0F2440] font-bold text-base hover:bg-[#D4A843] hover:text-black transition-colors duration-300 shadow-lg"
            >
              {t('landing.partners.cta')}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
