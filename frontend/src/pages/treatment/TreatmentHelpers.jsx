/* eslint-disable react-refresh/only-export-components */
// Shared constants for TreatmentPlansPage sub-components

export const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed', 'Cancelled', 'Rejected'];
export const STRATEGY_OPTIONS = ['Mitigate', 'Accept', 'Transfer', 'Avoid'];
export const PRIORITY_OPTIONS = ['critical', 'high', 'medium', 'low'];

export const STATUS_COLORS = {
  Pending: 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300',
  'In Progress': 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900 dark:text-yellow-300',
  Completed: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  Cancelled: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
  Rejected: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300',
};

export const STRATEGY_COLORS = {
  Mitigate: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300',
  Accept: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300',
  Transfer: 'bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300',
  Avoid: 'bg-red-100 text-red-700 dark:bg-red-900 dark:text-red-300',
};

export const PRIORITY_COLORS = {
  critical:
    'bg-red-100 text-red-700 border border-red-300 dark:bg-red-900 dark:text-red-300 dark:border-red-700',
  high: 'bg-orange-100 text-orange-700 border border-orange-300 dark:bg-orange-900 dark:text-orange-300 dark:border-orange-700',
  medium:
    'bg-yellow-100 text-yellow-700 border border-yellow-300 dark:bg-yellow-900 dark:text-yellow-300 dark:border-yellow-700',
  low: 'bg-green-100 text-green-700 border border-green-300 dark:bg-green-900 dark:text-green-300 dark:border-green-700',
};

export const PIE_COLORS = ['#3b82f6', '#22c55e', '#a855f7', '#ef4444'];
export const BAR_COLORS = {
  Pending: '#9ca3af',
  'In Progress': '#eab308',
  Completed: '#22c55e',
  Cancelled: '#ef4444',
  Rejected: '#f43f5e',
};

export const Badge = ({ value, colorMap }) => (
  <span
    className={`px-2 py-1 rounded-full text-xs font-medium ${colorMap[value] || 'bg-gray-100 text-gray-700'}`}
  >
    {value}
  </span>
);
