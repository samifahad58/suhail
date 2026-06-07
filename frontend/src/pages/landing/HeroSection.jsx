import React, { useState, useEffect } from 'react';
import { Shield, CheckCircle, Globe, ArrowRight, ArrowLeft } from 'lucide-react';
import { useUI } from '../../context/useUI';
import SuhailLogo from '../../components/common/SuhailLogo';
import HeroIllustration from './illustrations/HeroIllustration';

export default function HeroSection() {
  const { t, isRtl } = useUI();
  const [show, setShow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setShow(true), 50);
    return () => clearTimeout(timer);
  }, []);

  const fadeClass = () =>
    `transition-all duration-700 ${show ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`;

  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[#0F2440]">
      {/* Subtle grid */}
      <svg
        className="absolute inset-0 w-full h-full opacity-[0.03]"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <defs>
          <pattern id="hero-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-grid)" />
      </svg>

      {/* Radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse at 50% 0%, rgba(46,117,182,0.2), transparent 60%)',
        }}
      />

      {/* Gradient orbs */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 rounded-full bg-blue-500/10 blur-3xl animate-pulse pointer-events-none" />
      <div
        className="absolute top-1/3 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none"
        style={{ background: 'rgba(212,168,67,0.08)' }}
      />

      {/* Content */}
      <div className="relative z-10 text-center max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-16">
        {/* Logo with glow */}
        <div
          className={`inline-flex items-center justify-center mb-8 ${fadeClass()}`}
          style={{ filter: 'drop-shadow(0 0 24px rgba(212,168,67,0.4))', transitionDelay: '0ms' }}
        >
          <SuhailLogo size={72} onDark={true} />
        </div>

        {/* Badge */}
        <div
          className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-[#D4A843]/40 bg-[#D4A843]/10 text-[#D4A843] text-sm font-medium mb-6 ${fadeClass()}`}
          style={{ transitionDelay: '0ms' }}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-[#D4A843] animate-pulse" />
          {t('landing.hero.badge')}
        </div>

        {/* Main title */}
        <h1
          className={`text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-white leading-tight tracking-tight mb-4 ${fadeClass()}`}
          style={{ transitionDelay: '150ms' }}
        >
          {t('landing.hero.title1')}
          <br />
          <span className="bg-gradient-to-r from-[#D4A843] via-amber-300 to-[#D4A843] bg-clip-text text-transparent">
            {t('landing.hero.title2')}
          </span>
        </h1>

        {/* Subtitle */}
        <p
          className={`text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed mb-10 ${fadeClass()}`}
          style={{ transitionDelay: '300ms' }}
        >
          {t('landing.hero.subtitle')}
        </p>

        {/* CTA Button */}
        <div className={fadeClass()} style={{ transitionDelay: '450ms' }}>
          <a
            href="/login"
            className="group inline-flex items-center gap-3 px-8 py-4 rounded-xl bg-gradient-to-r from-[#D4A843] to-amber-400 text-black font-bold text-lg shadow-xl shadow-[#D4A843]/20 hover:shadow-2xl hover:shadow-[#D4A843]/30 hover:-translate-y-0.5 transition-all duration-300"
          >
            {t('landing.hero.cta')}
            {isRtl ? (
              <ArrowLeft className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-1" />
            ) : (
              <ArrowRight className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-1" />
            )}
          </a>
          {/* Already have account */}
          <p className="mt-4 text-sm text-slate-400">
            {t('landing.hero.alreadyHaveAccount')}{' '}
            <a
              href="/login"
              className="text-slate-300 hover:text-white underline underline-offset-2 transition-colors duration-200"
            >
              {t('landing.nav.signIn')}
            </a>
          </p>
        </div>

        {/* Trust bar */}
        <div
          className={`flex flex-wrap items-center justify-center gap-6 md:gap-8 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl px-6 md:px-10 py-4 mt-12 mb-16 ${fadeClass()}`}
          style={{ transitionDelay: '600ms' }}
        >
          <div className="flex items-center gap-2.5 text-white/90 text-sm font-medium">
            <Shield className="w-4 h-4 text-[#D4A843] flex-shrink-0" />
            <span>{t('landing.hero.trust1')}</span>
          </div>
          <div className="flex items-center gap-2.5 text-white/90 text-sm font-medium">
            <CheckCircle className="w-4 h-4 text-[#D4A843] flex-shrink-0" />
            <span>{t('landing.hero.trust2')}</span>
          </div>
          <div className="flex items-center gap-2.5 text-white/90 text-sm font-medium">
            <Globe className="w-4 h-4 text-[#D4A843] flex-shrink-0" />
            <span>{t('landing.hero.trust3')}</span>
          </div>
        </div>

        {/* Dashboard illustration */}
        <div className={`${fadeClass()}`} style={{ transitionDelay: '750ms' }}>
          <HeroIllustration />
        </div>
      </div>

      <style>{`
        @keyframes float1 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(30px, -20px) scale(1.05); }
          66% { transform: translate(-20px, 15px) scale(0.95); }
        }
        @keyframes float2 {
          0%, 100% { transform: translate(0, 0) scale(1); }
          33% { transform: translate(-25px, 20px) scale(1.03); }
          66% { transform: translate(20px, -15px) scale(0.97); }
        }
      `}</style>
    </section>
  );
}
