import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useStyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { desc } from 'drizzle-orm';
import { db, orders, type Order } from '@/db';
import { MONTHS } from '@/theme';
import { StatusBadge, EmptyState } from '@/components/ui/Badges';

function OrderCard({ order }: { order: Order }) {
  const { styles, theme } = useStyles(stylesheet);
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
      style={styles.card}
      activeOpacity={0.7}
      onPress={() => router.push({ pathname: '/(modals)/order-detail', params: { orderId: order.id } })}
    >
      <View style={[styles.cardAccent, { backgroundColor: accentColor }]} />
      <View style={styles.cardContent}>
        <View style={styles.cardTop}>
          <View>
            <Text style={styles.cardMonth}>{dateLabel}</Text>
            <Text style={styles.cardStore} numberOfLines={1}>
              {order.vendorName}{order.label ? ` · ${order.label}` : ''}
            </Text>
          </View>
          <StatusBadge status={order.status} />
        </View>
        <View style={styles.cardMeta}>
          {sentDate && (
            <View style={styles.metaItem}>
              <Ionicons name="send-outline" size={13} color={theme.colors.textMuted} />
              <Text style={styles.metaText}>Sent {sentDate}</Text>
            </View>
          )}
          {order.deliveredAt && (
            <View style={styles.metaItem}>
              <Ionicons name="checkmark-done-outline" size={13} color={theme.colors.success} />
              <Text style={[styles.metaText, { color: theme.colors.success }]}>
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
  const { styles } = useStyles(stylesheet);
  const insets = useSafeAreaInsets();
  const { data: allOrders = [] } = useLiveQuery(
    db.select().from(orders).orderBy(desc(orders.createdAt))
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>History</Text>
        <Text style={styles.headerSub}>{allOrders.length} order{allOrders.length !== 1 ? 's' : ''}</Text>
      </View>
      {allOrders.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you build and send your first monthly list, it'll appear here."
        />
      ) : (
        <FlashList
          data={allOrders}
          estimatedItemSize={100}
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
