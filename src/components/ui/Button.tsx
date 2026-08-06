import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import * as Haptics from 'expo-haptics';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: object;
  icon?: React.ReactNode;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  icon,
}: ButtonProps) {
  const { styles, theme } = useStyles(stylesheet, { variant, size });

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress();
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      disabled={disabled || loading}
      activeOpacity={0.75}
      style={[
        styles.base,
        fullWidth && styles.fullWidth,
        (disabled || loading) && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          size="small"
          color={variant === 'primary' ? theme.colors.textOnPrimary : theme.colors.primary}
        />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, icon ? { marginLeft: theme.spacing.xs } : null]}>
            {label}
          </Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  fullWidth: { width: '100%' },
  disabled: { opacity: 0.4 },

  // ── Variants ────────────────────────────────────────────────────────────────
  variants: {
    variant: {
      primary: {
        backgroundColor: theme.colors.primary,
        borderColor: theme.colors.primary,
      },
      secondary: {
        backgroundColor: theme.colors.surfaceSecondary,
        borderColor: theme.colors.border,
      },
      ghost: {
        backgroundColor: 'transparent',
        borderColor: 'transparent',
      },
      danger: {
        backgroundColor: theme.colors.dangerBg,
        borderColor: theme.colors.danger,
      },
    },
    size: {
      sm: { height: 34, paddingHorizontal: theme.spacing.md },
      md: { height: 44, paddingHorizontal: theme.spacing.base },
      lg: { height: 52, paddingHorizontal: theme.spacing.xl },
    },
  },

  label: {
    fontWeight: theme.fontWeight.semibold,
    letterSpacing: 0.1,
    variants: {
      variant: {
        primary:   { color: theme.colors.textOnPrimary },
        secondary: { color: theme.colors.textPrimary },
        ghost:     { color: theme.colors.primary },
        danger:    { color: theme.colors.danger },
      },
      size: {
        sm:   { fontSize: theme.fontSize.sm },
        md:   { fontSize: theme.fontSize.base },
        lg:   { fontSize: theme.fontSize.md },
      },
    },
  },
}));

// Import useStyles here to keep it co-located
import { useStyles } from 'react-native-unistyles';
