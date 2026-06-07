// Shared config (TYPES constant) for the GRC Calendar feature
import { ClipboardList, FileText, Shield } from 'lucide-react';

export const TYPES = {
  treatment: {
    color: '#f59e0b',
    darkColor: '#fbbf24',
    overdue: '#ef4444',
    bgLight: 'bg-amber-50 border-amber-200 text-amber-800',
    bgDark: 'dark:bg-amber-900/20 dark:border-amber-700 dark:text-amber-200',
    dot: 'bg-amber-400',
    icon: ClipboardList,
  },
  policy: {
    color: '#3b82f6',
    darkColor: '#60a5fa',
    overdue: '#ef4444',
    bgLight: 'bg-blue-50 border-blue-200 text-blue-800',
    bgDark: 'dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-200',
    dot: 'bg-blue-400',
    icon: FileText,
  },
  risk: {
    color: '#8b5cf6',
    darkColor: '#a78bfa',
    overdue: '#ef4444',
    bgLight: 'bg-violet-50 border-violet-200 text-violet-800',
    bgDark: 'dark:bg-violet-900/20 dark:border-violet-700 dark:text-violet-200',
    dot: 'bg-violet-400',
    icon: Shield,
  },
};
