import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BottomSheet } from './BottomSheet';
import { StatusBadge } from './Badges';
import { monthLabel } from '@/utils';
import type { OrderWithItems } from '@/db/schema';

interface Props {
  visible: boolean;
  onClose: () => void;
  orders: OrderWithItems[];
  onSelect: (order: OrderWithItems) => void;
}

export function CopyFromOrderSheet({ visible, onClose, orders, onSelect }: Props) {
  // Group orders by year, newest year first; within each year orders are
  // already sorted newest-first from the repository query.
  const sections = useMemo(() => {
    const byYear: Record<number, OrderWithItems[]> = {};
    for (const o of orders) {
      (byYear[o.year] ??= []).push(o);
    }
    return Object.keys(byYear)
      .map(Number)
      .sort((a, b) => b - a)
      .map((year) => ({ year, data: byYear[year] }));
  }, [orders]);

  return (
    <BottomSheet visible={visible} onClose={onClose} snapTo="75%">
      <Text style={stylesheet.heading}>Copy from previous order</Text>
      {sections.map(({ year, data }) => (
        <View key={year}>
          <Text style={stylesheet.yearHeader}>{year}</Text>
          {data.map((order) => (
            <TouchableOpacity
              key={order.id}
              style={stylesheet.row}
              onPress={() => onSelect(order)}
              activeOpacity={0.7}
            >
              <View style={stylesheet.rowMain}>
                <Text style={stylesheet.rowTitle}>
                  {monthLabel(order.month, order.year)} · {order.items.length} items
                </Text>
                {order.label ? (
                  <Text style={stylesheet.rowLabel}>{order.label}</Text>
                ) : null}
              </View>
              <StatusBadge status={order.status} />
            </TouchableOpacity>
          ))}
        </View>
      ))}
    </BottomSheet>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  heading: {
    fontSize: theme.fontSize.md,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  yearHeader: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: theme.spacing.sm,
    marginBottom: theme.spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: theme.spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    gap: theme.spacing.sm,
  },
  rowMain: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textPrimary,
  },
  rowLabel: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
  },
}));
