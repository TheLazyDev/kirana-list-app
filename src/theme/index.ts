// Single import point for all theme-related concerns.
// Screens import from '@/theme', never from individual files.

export * from './tokens';

// Unistyles itself is imported from 'react-native-unistyles'.
// This re-export is just for convenience when you need StyleSheet in a file
// that already imports from @/theme — avoids a second import line.
export { StyleSheet, useStyles, createStyleSheet } from 'react-native-unistyles';
