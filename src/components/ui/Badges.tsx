import React from 'react';
import { View, Text } from 'react-native';
import { StyleSheet, useStyles } from 'react-native-unistyles';
import { CATEGORY_META, type Category } from '@/theme';
import type { OrderStatus } from '@/types';

// ─── Category Pill ────────────────────────────────────────────────────────────
export function CategoryPill({ category }: { category: Category }) {
  const { styles } = useStyles(pillStylesheet, { category });
  return (
    <View style={styles.pill}>
      <Text style={styles.text}>{CATEGORY_META[category].label}</Text>
    </View>
  );
}

const pillStylesheet = StyleSheet.create((_theme) => ({
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
    variants: {
      category: Object.fromEntries(
        Object.entries(CATEGORY_META).map(([key, meta]) => [
          key,
          { backgroundColor: meta.bg },
        ])
      ) as Record<Category, { backgroundColor: string }>,
    },
  },
  text: {
    fontSize: 11,
    fontWeight: '600' as const,
    letterSpacing: 0.2,
    variants: {
      category: Object.fromEntries(
        Object.entries(CATEGORY_META).map(([key, meta]) => [
          key,
          { color: meta.color },
        ])
      ) as Record<Category, { color: string }>,
    },
  },
}));

// ─── Status Badge ─────────────────────────────────────────────────────────────
export function StatusBadge({ status }: { status: OrderStatus }) {
  const { styles } = useStyles(statusStylesheet, { status });
  const labels: Record<OrderStatus, string> = {
    draft: 'Draft', sent: 'Sent', partial: 'Partial', delivered: 'Delivered',
  };
  return (
    <View style={styles.pill}>
      <View style={styles.dot} />
      <Text style={styles.text}>{labels[status]}</Text>
    </View>
  );
}

const statusStylesheet = StyleSheet.create((theme) => ({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: 'flex-start',
    variants: {
      status: {
        draft:     { backgroundColor: theme.colors.surfaceSecondary },
        sent:      { backgroundColor: theme.colors.primaryLight },
        partial:   { backgroundColor: theme.colors.warningBg },
        delivered: { backgroundColor: theme.colors.successBg },
      },
    },
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 5,
    variants: {
      status: {
        draft:     { backgroundColor: theme.colors.textFaint },
        sent:      { backgroundColor: theme.colors.primary },
        partial:   { backgroundColor: theme.colors.warning },
        delivered: { backgroundColor: theme.colors.success },
      },
    },
  },
  text: {
    fontSize: 11,
    fontWeight: '600' as const,
    letterSpacing: 0.2,
    variants: {
      status: {
        draft:     { color: theme.colors.textMuted },
        sent:      { color: theme.colors.primary },
        partial:   { color: theme.colors.warning },
        delivered: { color: theme.colors.success },
      },
    },
  },
}));

// ─── Empty State ──────────────────────────────────────────────────────────────
interface EmptyStateProps {
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export function EmptyState({ title, description, children }: EmptyStateProps) {
  const { styles } = useStyles(emptyStylesheet);
  return (
    <View style={styles.container}>
      <Text style={styles.title}>{title}</Text>
      {description ? <Text style={styles.desc}>{description}</Text> : null}
      {children}
    </View>
  );
}

const emptyStylesheet = StyleSheet.create((theme) => ({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: theme.spacing['4xl'],
    paddingHorizontal: theme.spacing.xl,
    gap: theme.spacing.sm,
  },
  title: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
  },
  desc: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
  },
}));
