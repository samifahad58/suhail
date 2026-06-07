// Centralized theme and color utilities
export const ENTERPRISE_COLORS = {
  'Very High': 'bg-red-600 text-white',
  High: 'bg-orange-500 text-white',
  Moderate: 'bg-yellow-500 text-white',
  Minor: 'bg-green-500 text-white',
  'Very Low': 'bg-green-600 text-white',
};

export function getEnterpriseBadgeClass(level) {
  return ENTERPRISE_COLORS[level] || ENTERPRISE_COLORS['Moderate'];
}

// Exported for future theme expansion (CSS variables, palette tokens, etc.)
export const THEME = {
  primary: '#1D4ED8', // blue-700
  success: '#16A34A', // green-600
  warning: '#F59E0B', // yellow-500
  danger: '#DC2626', // red-600
};
