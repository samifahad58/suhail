import React, { useState, useEffect } from 'react';
import { ArrowUp } from 'lucide-react';
import LandingNavbar from './landing/LandingNavbar';
import HeroSection from './landing/HeroSection';
import WhySuhailSection from './landing/WhySuhailSection';
import PillarsSection from './landing/PillarsSection';
import HowItWorksSection from './landing/HowItWorksSection';
import ComparisonSection from './landing/ComparisonSection';
import PartnersSection from './landing/PartnersSection';
import LandingFooter from './landing/LandingFooter';

export default function LandingPage() {
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => setShowScrollTop(window.scrollY > 500);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-white">
      <LandingNavbar />
      <HeroSection />
      <WhySuhailSection />
      <PillarsSection />
      <HowItWorksSection />
      <ComparisonSection />
      <PartnersSection />
      <LandingFooter />

      <button
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-6 end-6 z-50 w-10 h-10 rounded-full bg-[#D4A843] hover:bg-amber-400 text-black flex items-center justify-center shadow-lg hover:shadow-xl hover:scale-110 transition-all duration-300 ${
          showScrollTop ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-label="Back to top"
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </div>
  );
}
