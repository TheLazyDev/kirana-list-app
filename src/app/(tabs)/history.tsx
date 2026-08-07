import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { desc } from 'drizzle-orm';
import { db, orders, type Order } from '@/db';
import { MONTHS } from '@/theme';
import { StatusBadge, EmptyState } from '@/components/ui/Badges';

function OrderCard({ order }: { order: Order }) {
  const { theme } = useUnistyles();
  const dateLabel = `${MONTHS[order.month].slice(0, 3)} ${order.year}`;
  const sentDate = order.sentAt
    ? new Date(order.sentAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
    : null;
  const accentColor = {
    delivered: theme.colors.success,
    sent:      theme.colors.primary,
    partial:   theme.colors.warning,
    draft:     theme.colors.borderStrong,
  }[order.status];

  return (
    <TouchableOpacity
      style={stylesheet.card}
      activeOpacity={0.7}
      onPress={() => router.push({ pathname: '/(modals)/order-detail', params: { orderId: order.id } })}
    >
      <View style={[stylesheet.cardAccent, { backgroundColor: accentColor }]} />
      <View style={stylesheet.cardContent}>
        <View style={stylesheet.cardTop}>
          <View>
            <Text style={stylesheet.cardMonth}>{dateLabel}</Text>
            <Text style={stylesheet.cardStore} numberOfLines={1}>
              {order.vendorName}{order.label ? ` · ${order.label}` : ''}
            </Text>
          </View>
          <StatusBadge status={order.status} />
        </View>
        <View style={stylesheet.cardMeta}>
          {sentDate && (
            <View style={stylesheet.metaItem}>
              <Ionicons name="send-outline" size={13} color={theme.colors.textMuted} />
              <Text style={stylesheet.metaText}>Sent {sentDate}</Text>
            </View>
          )}
          {order.deliveredAt && (
            <View style={stylesheet.metaItem}>
              <Ionicons name="checkmark-done-outline" size={13} color={theme.colors.success} />
              <Text style={[stylesheet.metaText, { color: theme.colors.success }]}>
                Delivered {new Date(order.deliveredAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={18} color={theme.colors.textFaint} />
    </TouchableOpacity>
  );
}

export default function HistoryScreen() {
  const insets = useSafeAreaInsets();
  const { data: allOrders = [] } = useLiveQuery(
    db.select().from(orders).orderBy(desc(orders.createdAt))
  );

  return (
    <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
      <View style={stylesheet.header}>
        <Text style={stylesheet.headerTitle}>History</Text>
        <Text style={stylesheet.headerSub}>{allOrders.length} order{allOrders.length !== 1 ? 's' : ''}</Text>
      </View>
      {allOrders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you build and send your first monthly list, it'll appear here."
        />
      ) : (
        <FlashList
          data={allOrders}
          keyExtractor={(o) => o.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => <OrderCard order={item} />}
        />
      )}
    </View>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: theme.spacing.base, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.base },
  headerTitle: { fontSize: theme.fontSize['2xl'], fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  headerSub: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    ...theme.shadow.sm,
  },
  cardAccent: { width: 4, alignSelf: 'stretch' },
  cardContent: { flex: 1, padding: theme.spacing.md, gap: theme.spacing.sm },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  cardMonth: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  cardStore: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
  cardMeta: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
}));
