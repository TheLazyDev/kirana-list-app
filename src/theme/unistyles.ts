import { StyleSheet } from 'react-native-unistyles';
import { FontSize, FontWeight, Spacing, Radius } from './tokens';

// ─── Dark Theme ───────────────────────────────────────────────────────────────
// Single theme — dark only. When you add light later, duplicate this object
// with swapped values and register it as `themes: { light: ..., dark: darkTheme }`.

const darkTheme = {
  colors: {
    // Brand
    primary:      '#34D399',   // emerald green
    primaryDark:  '#059669',
    primaryLight: '#064E3B',   // dark tint for backgrounds
    primaryMuted: '#6EE7B7',

    // Accent
    accent:      '#FB923C',
    accentLight: '#431407',

    // Backgrounds — layered dark surfaces
    bg:               '#0A0F0D',  // true dark base
    surface:          '#111816',  // card surface
    surfaceSecondary: '#1A2420',  // input fields, secondary surfaces
    surfaceElevated:  '#1F2D29',  // modals, elevated cards

    // Borders
    border:       '#1E3028',
    borderStrong: '#2D4A3E',

    // Text
    textPrimary:   '#F0FDF4',
    textSecondary: '#86EFAC',
    textMuted:     '#4ADE80',
    textFaint:     '#166534',
    textInverse:   '#0A0F0D',
    textOnPrimary: '#0A0F0D',

    // Semantic
    success:      '#22C55E',
    successBg:    '#052E16',
    warning:      '#F59E0B',
    warningBg:    '#1C1000',
    danger:       '#F87171',
    dangerBg:     '#2D0808',
    info:         '#38BDF8',
    infoBg:       '#082F49',

    // Tab bar
    tabActive:   '#34D399',
    tabInactive: '#4B5563',
    tabBg:       '#0D1512',
  },

  // Typography — exposed as functions for consistency
  fontSize:   FontSize,
  fontWeight: FontWeight,

  // Spacing — used in StyleSheet.create via theme.spacing.base etc.
  spacing: Spacing,

  // Border radius
  radius: Radius,

  // Shadows — green-tinted for the dark theme
  shadow: {
    sm: {
      shadowColor: '#34D399',
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.06,
      shadowRadius: 3,
      elevation: 2,
    },
    md: {
      shadowColor: '#34D399',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.10,
      shadowRadius: 8,
      elevation: 4,
    },
    lg: {
      shadowColor: '#34D399',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.15,
      shadowRadius: 16,
      elevation: 8,
    },
  },
} as const;

// ─── TypeScript augmentation ──────────────────────────────────────────────────
// Gives full autocomplete on theme.colors.*, theme.spacing.*, etc.
// everywhere StyleSheet.create((theme) => ...) is used.

type AppThemes = { dark: typeof darkTheme };

declare module 'react-native-unistyles' {
  export interface UnistylesThemes extends AppThemes {}
}

// ─── Configure Unistyles ──────────────────────────────────────────────────────
// Single theme → initialTheme, NOT adaptiveThemes (they are mutually exclusive).
// When you add a light theme later: remove initialTheme, add adaptiveThemes: true.

StyleSheet.configure({
  themes: { dark: darkTheme },
  settings: {
    initialTheme: 'dark',
  },
});
