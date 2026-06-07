import React from 'react';
import { AlertTriangle, Shield, FileSearch, BookOpen, Check } from 'lucide-react';
import { useUI } from '../../context/useUI';
import { useScrollFade } from './useScrollFade';
import RiskIllustration from './illustrations/RiskIllustration';
import ComplianceIllustration from './illustrations/ComplianceIllustration';
import AuditIllustration from './illustrations/AuditIllustration';
import GovernanceIllustration from './illustrations/GovernanceIllustration';

function PillarCard({
  icon: Icon,
  iconColor,
  iconBg,
  checkColor,
  hoverBorder,
  title,
  subtitle,
  features,
  Illustration,
}) {
  return (
    <div
      className={`group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 flex flex-col hover:-translate-y-1 hover:shadow-xl hover:${hoverBorder} transition-all duration-300`}
    >
      {/* Illustration preview */}
      <div className="mb-5 overflow-hidden rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 flex items-center justify-center">
        <Illustration />
      </div>
      {/* Icon + Title */}
      <div className="flex items-center gap-3 mb-2">
        <div
          className={`w-10 h-10 rounded-xl ${iconBg} flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform duration-300`}
        >
          <Icon className={`w-5 h-5 ${iconColor}`} />
        </div>
        <h3 className="text-xl font-bold text-slate-900 dark:text-white">{title}</h3>
      </div>
      <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-5 leading-relaxed">
        {subtitle}
      </p>
      <ul className="space-y-3 mt-auto">
        {features.map((f, i) => (
          <li key={i} className="flex items-start gap-2.5">
            <Check className={`w-4 h-4 ${checkColor} flex-shrink-0 mt-0.5`} />
            <span className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{f}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function PillarsSection() {
  const { t } = useUI();
  const { ref, isVisible } = useScrollFade();

  const pillars = [
    {
      icon: AlertTriangle,
      iconColor: 'text-rose-600',
      iconBg: 'bg-rose-100 dark:bg-rose-900/30',
      checkColor: 'text-rose-500',
      hoverBorder: 'border-rose-200 dark:border-rose-800/50',
      Illustration: RiskIllustration,
      title: t('landing.pillars.risk.title'),
      subtitle: t('landing.pillars.risk.subtitle'),
      features: [
        t('landing.pillars.risk.f1'),
        t('landing.pillars.risk.f2'),
        t('landing.pillars.risk.f3'),
        t('landing.pillars.risk.f4'),
        t('landing.pillars.risk.f5'),
      ],
    },
    {
      icon: Shield,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-100 dark:bg-blue-900/30',
      checkColor: 'text-blue-500',
      hoverBorder: 'border-blue-200 dark:border-blue-800/50',
      Illustration: ComplianceIllustration,
      title: t('landing.pillars.compliance.title'),
      subtitle: t('landing.pillars.compliance.subtitle'),
      features: [
        t('landing.pillars.compliance.f1'),
        t('landing.pillars.compliance.f2'),
        t('landing.pillars.compliance.f3'),
        t('landing.pillars.compliance.f4'),
        t('landing.pillars.compliance.f5'),
      ],
    },
    {
      icon: FileSearch,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-100 dark:bg-purple-900/30',
      checkColor: 'text-purple-500',
      hoverBorder: 'border-purple-200 dark:border-purple-800/50',
      Illustration: AuditIllustration,
      title: t('landing.pillars.audit.title'),
      subtitle: t('landing.pillars.audit.subtitle'),
      features: [
        t('landing.pillars.audit.f1'),
        t('landing.pillars.audit.f2'),
        t('landing.pillars.audit.f3'),
        t('landing.pillars.audit.f4'),
        t('landing.pillars.audit.f5'),
      ],
    },
    {
      icon: BookOpen,
      iconColor: 'text-emerald-600',
      iconBg: 'bg-emerald-100 dark:bg-emerald-900/30',
      checkColor: 'text-emerald-500',
      hoverBorder: 'border-emerald-200 dark:border-emerald-800/50',
      Illustration: GovernanceIllustration,
      title: t('landing.pillars.governance.title'),
      subtitle: t('landing.pillars.governance.subtitle'),
      features: [
        t('landing.pillars.governance.f1'),
        t('landing.pillars.governance.f2'),
        t('landing.pillars.governance.f3'),
        t('landing.pillars.governance.f4'),
        t('landing.pillars.governance.f5'),
      ],
    },
  ];

  return (
    <section
      id="pillars"
      ref={ref}
      className={`py-20 md:py-28 lg:py-32 bg-slate-50 dark:bg-slate-900/50 transition-all duration-700 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-14">
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-slate-900 dark:text-white mb-4">
            {t('landing.pillars.title')}
          </h2>
          <div className="w-16 h-1 bg-gradient-to-r from-[#D4A843] to-transparent rounded-full mx-auto mb-5" />
          <p className="text-lg text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
            {t('landing.pillars.subtitle')}
          </p>
        </div>

        {/* 4 cards grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {pillars.map((pillar, idx) => (
            <PillarCard key={idx} {...pillar} />
          ))}
        </div>
      </div>
    </section>
  );
}
