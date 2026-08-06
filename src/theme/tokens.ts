// ─── Design Tokens ────────────────────────────────────────────────────────────
// Raw values shared across themes and used outside of StyleSheet.create.
// Import these for non-style code (e.g. category metadata, icon colors).

export const FontSize = {
  xs:   11,
  sm:   13,
  base: 15,
  md:   16,
  lg:   18,
  xl:   20,
  '2xl': 24,
  '3xl': 28,
  '4xl': 32,
} as const;

export const FontWeight = {
  regular:  '400' as const,
  medium:   '500' as const,
  semibold: '600' as const,
  bold:     '700' as const,
};

export const Spacing = {
  xs:   4,
  sm:   8,
  md:   12,
  base: 16,
  lg:   20,
  xl:   24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 56,
} as const;

export const Radius = {
  sm:   6,
  md:   10,
  lg:   14,
  xl:   18,
  '2xl': 24,
  full: 9999,
} as const;

// ─── Category Metadata ────────────────────────────────────────────────────────
// These are used both in styles and in non-style contexts (message formatters,
// category pickers), so they live in tokens rather than the theme.

export type Category =
  | 'Cleaning'
  | 'Kitchen'
  | 'Grains & Dal'
  | 'Spices'
  | 'Personal Care'
  | 'Other';

export const CATEGORIES: Category[] = [
  'Cleaning',
  'Kitchen',
  'Grains & Dal',
  'Spices',
  'Personal Care',
  'Other',
];

export const CATEGORY_META: Record<
  Category,
  { label: string; color: string; bg: string; icon: string }
> = {
  'Cleaning':      { label: 'Cleaning',     color: '#818CF8', bg: '#1E1B4B', icon: 'sparkles'  },
  'Kitchen':       { label: 'Kitchen',      color: '#FCD34D', bg: '#1C1500', icon: 'flame'      },
  'Grains & Dal':  { label: 'Grains & Dal', color: '#34D399', bg: '#022C22', icon: 'leaf'       },
  'Spices':        { label: 'Spices',       color: '#F87171', bg: '#2D0808', icon: 'fire'       },
  'Personal Care': { label: 'Personal Care',color: '#F472B6', bg: '#2D0A1E', icon: 'heart'      },
  'Other':         { label: 'Other',        color: '#94A3B8', bg: '#1E293B', icon: 'cube'       },
};

export const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December',
];

export const UNITS = [
  'kg', 'g', 'litre', 'ml',
  'packet', 'bottle', 'bar', 'piece',
  'dozen', 'box', 'pouch', 'sachet',
];
