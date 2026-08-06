// Expo Router entry must come first
import 'expo-router/entry';

// Unistyles config must be imported before any StyleSheet.create call.
// This file runs before any route is rendered, satisfying that requirement.
import './src/theme/unistyles';
