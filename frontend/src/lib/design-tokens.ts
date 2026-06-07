/**
 * Design tokens — semantic colors for status / priority / risk.
 *
 * Values are Tailwind className fragments split into light + dark
 * variants. Consume via `useSemanticColor(type, value)` which composes
 * the fragments into ready-to-use className strings.
 *
 *   const { badge } = useSemanticColor('status', 'compliant');
 *   <span className={`... ${badge}`}>...</span>
 */

import { useMemo } from 'react';

export type SemanticType = 'status' | 'priority' | 'risk' | 'freshness';

export type StatusValue = 'compliant' | 'partial' | 'not_compliant';
export type PriorityValue = 'high' | 'medium' | 'low';
export type RiskValue = 'critical' | 'high' | 'medium' | 'low';
export type FreshnessValue =
  | 'fresh'
  | 'expiring_soon'
  | 'needs_review'
  | 'expired'
  | 'none';
export type SemanticValue =
  | StatusValue | PriorityValue | RiskValue | FreshnessValue | string;

export type ColorScheme = {
  bg: string;
  text: string;
  border: string;
  hoverBg: string;
};

export type ThemedColors = {
  light: ColorScheme;
  dark: ColorScheme;
};

export type SemanticPalette = Record<string, ThemedColors>;

export const semanticColors: Record<SemanticType, SemanticPalette> = {
  status: {
    compliant: {
      light: {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        hoverBg: 'hover:bg-emerald-100',
      },
      dark: {
        bg: 'dark:bg-emerald-500/10',
        text: 'dark:text-emerald-300',
        border: 'dark:border-emerald-500/30',
        hoverBg: 'dark:hover:bg-emerald-500/15',
      },
    },
    partial: {
      light: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        hoverBg: 'hover:bg-amber-100',
      },
      dark: {
        bg: 'dark:bg-amber-500/10',
        text: 'dark:text-amber-300',
        border: 'dark:border-amber-500/30',
        hoverBg: 'dark:hover:bg-amber-500/15',
      },
    },
    not_compliant: {
      light: {
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        hoverBg: 'hover:bg-red-100',
      },
      dark: {
        bg: 'dark:bg-red-500/10',
        text: 'dark:text-red-300',
        border: 'dark:border-red-500/30',
        hoverBg: 'dark:hover:bg-red-500/15',
      },
    },
  },

  priority: {
    high: {
      light: {
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        hoverBg: 'hover:bg-red-100',
      },
      dark: {
        bg: 'dark:bg-red-500/15',
        text: 'dark:text-red-300',
        border: 'dark:border-red-500/25',
        hoverBg: 'dark:hover:bg-red-500/20',
      },
    },
    medium: {
      light: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        hoverBg: 'hover:bg-amber-100',
      },
      dark: {
        bg: 'dark:bg-amber-500/15',
        text: 'dark:text-amber-300',
        border: 'dark:border-amber-500/25',
        hoverBg: 'dark:hover:bg-amber-500/20',
      },
    },
    low: {
      light: {
        bg: 'bg-slate-100',
        text: 'text-slate-600',
        border: 'border-slate-200',
        hoverBg: 'hover:bg-slate-200',
      },
      dark: {
        bg: 'dark:bg-slate-500/15',
        text: 'dark:text-slate-300',
        border: 'dark:border-slate-500/25',
        hoverBg: 'dark:hover:bg-slate-500/20',
      },
    },
  },

  freshness: {
    fresh: {
      light: {
        bg: 'bg-sky-50',
        text: 'text-sky-700',
        border: 'border-sky-200',
        hoverBg: 'hover:bg-sky-100',
      },
      dark: {
        bg: 'dark:bg-sky-500/10',
        text: 'dark:text-sky-300',
        border: 'dark:border-sky-500/30',
        hoverBg: 'dark:hover:bg-sky-500/15',
      },
    },
    expiring_soon: {
      light: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        hoverBg: 'hover:bg-amber-100',
      },
      dark: {
        bg: 'dark:bg-amber-500/10',
        text: 'dark:text-amber-300',
        border: 'dark:border-amber-500/30',
        hoverBg: 'dark:hover:bg-amber-500/15',
      },
    },
    needs_review: {
      light: {
        bg: 'bg-violet-50',
        text: 'text-violet-700',
        border: 'border-violet-200',
        hoverBg: 'hover:bg-violet-100',
      },
      dark: {
        bg: 'dark:bg-violet-500/10',
        text: 'dark:text-violet-300',
        border: 'dark:border-violet-500/30',
        hoverBg: 'dark:hover:bg-violet-500/15',
      },
    },
    expired: {
      light: {
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        hoverBg: 'hover:bg-red-100',
      },
      dark: {
        bg: 'dark:bg-red-500/10',
        text: 'dark:text-red-300',
        border: 'dark:border-red-500/30',
        hoverBg: 'dark:hover:bg-red-500/15',
      },
    },
    none: {
      // Neutral slate — control has no evidence yet (not necessarily bad
      // unless the control claims compliance; the row UI surfaces that
      // separately).
      light: {
        bg: 'bg-white',
        text: 'text-slate-600',
        border: 'border-slate-200',
        hoverBg: 'hover:bg-slate-50',
      },
      dark: {
        bg: 'dark:bg-slate-800/40',
        text: 'dark:text-slate-400',
        border: 'dark:border-slate-700/60',
        hoverBg: 'dark:hover:bg-white/10',
      },
    },
  },

  risk: {
    critical: {
      light: {
        bg: 'bg-red-100',
        text: 'text-red-800',
        border: 'border-red-300',
        hoverBg: 'hover:bg-red-200',
      },
      dark: {
        bg: 'dark:bg-red-500/20',
        text: 'dark:text-red-200',
        border: 'dark:border-red-500/40',
        hoverBg: 'dark:hover:bg-red-500/25',
      },
    },
    high: {
      light: {
        bg: 'bg-red-50',
        text: 'text-red-700',
        border: 'border-red-200',
        hoverBg: 'hover:bg-red-100',
      },
      dark: {
        bg: 'dark:bg-red-500/15',
        text: 'dark:text-red-300',
        border: 'dark:border-red-500/25',
        hoverBg: 'dark:hover:bg-red-500/20',
      },
    },
    medium: {
      light: {
        bg: 'bg-amber-50',
        text: 'text-amber-700',
        border: 'border-amber-200',
        hoverBg: 'hover:bg-amber-100',
      },
      dark: {
        bg: 'dark:bg-amber-500/15',
        text: 'dark:text-amber-300',
        border: 'dark:border-amber-500/25',
        hoverBg: 'dark:hover:bg-amber-500/20',
      },
    },
    low: {
      light: {
        bg: 'bg-emerald-50',
        text: 'text-emerald-700',
        border: 'border-emerald-200',
        hoverBg: 'hover:bg-emerald-100',
      },
      dark: {
        bg: 'dark:bg-emerald-500/15',
        text: 'dark:text-emerald-300',
        border: 'dark:border-emerald-500/25',
        hoverBg: 'dark:hover:bg-emerald-500/20',
      },
    },
  },
};

export type UseSemanticColorResult = {
  /** bg + text + border for both themes — no hover. Use for static badges. */
  badge: string;
  /** badge + hover variants for both themes. Use for buttons / selects. */
  interactive: string;
  /** Raw tokens if the caller needs to pick individual fragments. */
  tokens: ThemedColors | null;
};

const EMPTY_RESULT: UseSemanticColorResult = { badge: '', interactive: '', tokens: null };

export function useSemanticColor(
  type: SemanticType,
  value: SemanticValue | null | undefined,
): UseSemanticColorResult {
  return useMemo(() => {
    if (!value) return EMPTY_RESULT;
    const tokens = semanticColors[type]?.[value as string];
    if (!tokens) return EMPTY_RESULT;
    const { light, dark } = tokens;
    const badge = [
      light.bg, light.text, light.border,
      dark.bg, dark.text, dark.border,
    ].join(' ');
    const interactive = [
      light.bg, light.text, light.border, light.hoverBg,
      dark.bg, dark.text, dark.border, dark.hoverBg,
    ].join(' ');
    return { badge, interactive, tokens };
  }, [type, value]);
}

/**
 * Aggregate worst-case freshness across a list of evidence items.
 * Worst → expired/none, then expiring_soon, then needs_review, then fresh.
 * `none` is returned when the array is empty — i.e. the control has no
 * evidence at all and should be flagged red.
 */
export function aggregateFreshness(
  items: Array<{ freshness_status?: string | null } | null | undefined>,
): FreshnessValue {
  if (!items || items.length === 0) return 'none';
  const ranks: Record<string, number> = {
    fresh: 0,
    needs_review: 1,
    expiring_soon: 2,
    expired: 3,
    none: 4,
  };
  let worst: FreshnessValue = 'fresh';
  for (const item of items) {
    const v = (item?.freshness_status ?? 'fresh') as FreshnessValue;
    if ((ranks[v] ?? 0) > (ranks[worst] ?? 0)) worst = v;
  }
  return worst;
}

export const FRESHNESS_LABELS_AR: Record<FreshnessValue, string> = {
  fresh: 'حديث',
  expiring_soon: 'قارب على الانتهاء',
  needs_review: 'يحتاج مراجعة',
  expired: 'منتهي',
  none: 'لا يوجد دليل',
};
