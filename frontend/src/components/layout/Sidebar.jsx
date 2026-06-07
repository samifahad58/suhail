import React from 'react';
import { Shield, LayoutDashboard, ClipboardList, BookOpen, BarChart3 } from 'lucide-react';
import { useBranding } from '../../context/BrandingContext';

/**
 * Sidebar – CRMS main navigation (NFCRM modules)
 * Dashboard, Register, Library, Reports per project scope.
 */
const NAV_ITEMS = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'register', label: 'سجل المخاطر', icon: ClipboardList },
  { id: 'library', label: 'مكتبة التهديدات', icon: BookOpen },
  { id: 'reports', label: 'التقارير', icon: BarChart3 },
];

function Sidebar({ activeTab, onTabChange }) {
  const { branding } = useBranding();

  return (
    <aside
      className="flex w-64 shrink-0 flex-col border-l border-slate-700/50 bg-slate-900 py-8 px-5"
      aria-label="التنقل الرئيسي"
    >
      <div className="mb-10 flex items-center gap-3">
        {branding.organization_logo ? (
          <img
            src={branding.organization_logo}
            alt="Organization Logo"
            className="h-8 w-8 object-contain rounded"
          />
        ) : (
          <Shield className="h-8 w-8 text-sky-400" aria-hidden />
        )}
        <span className="text-lg font-bold text-slate-100">
          {branding.organization_name || 'سهيل'}
        </span>
      </div>
      <nav className="flex flex-1 flex-col gap-1" role="navigation">
        {NAV_ITEMS.map(({ id, label, icon }) => {
          const Icon = icon;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-right text-sm font-medium transition-colors ${
                activeTab === id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      <div className="mt-auto pt-4 text-center text-xs text-slate-500">NFCRM-1:2025 · NCA-ECC</div>
    </aside>
  );
}

export default Sidebar;
