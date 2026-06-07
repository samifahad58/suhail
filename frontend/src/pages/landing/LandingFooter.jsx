import React from 'react';
import { useUI } from '../../context/useUI';
import SuhailLogo from '../../components/common/SuhailLogo';

export default function LandingFooter() {
  const { t, lang } = useUI();

  const links = [
    { label: t('landing.footer.features'), href: '#pillars' },
    { label: t('landing.footer.partners'), href: '#partners' },
    { label: t('landing.footer.bookDemo'), href: '/login' },
  ];

  return (
    <footer className="bg-slate-950 text-slate-400">
      {/* Top section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row justify-between items-start gap-8">
          {/* Brand */}
          <div className="flex flex-col gap-4 max-w-xs">
            <div className="flex items-center gap-2">
              <SuhailLogo size={36} onDark={true} />
              <span className="font-bold text-white text-xl">
                {lang === 'ar' ? 'سهيل' : 'Suhail'}
              </span>
            </div>
            <p className="text-sm text-slate-400 leading-relaxed mt-2 max-w-xs">
              {t('landing.footer.tagline')}
            </p>
          </div>

          {/* Links column */}
          <div>
            <h4 className="text-sm font-semibold text-white mb-4">
              {t('landing.footer.col1title')}
            </h4>
            <ul className="space-y-2.5">
              {links.map((link, idx) => (
                <li key={idx}>
                  <a
                    href={link.href}
                    className="text-sm text-slate-400 hover:text-white transition-colors duration-200"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Bottom divider */}
      <div className="border-t border-slate-800 mt-10 pt-8 pb-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-xs text-slate-500">© 2026 Suhail</p>
          <p className="text-xs text-slate-500 flex items-center gap-1">
            {t('landing.footer.madeIn')}
          </p>
        </div>
      </div>
    </footer>
  );
}
