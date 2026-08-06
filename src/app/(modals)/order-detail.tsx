import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useStyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';
import * as Haptics from 'expo-haptics';

import { CATEGORY_META, MONTHS, type Category } from '@/theme';
import { db, orders, vendors, type Item } from '@/db';
import { orderRepository } from '@/db/repositories/order.repository';
import { formatOrderMessage, orderProgress, sendWhatsApp, formatQty } from '@/utils';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badges';

export default function OrderDetailScreen() {
  const { styles, theme } = useStyles(stylesheet);
  const insets = useSafeAreaInsets();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const { data: orderRows = [] } = useLiveQuery(
    db.query.orders.findMany({
      where: { id: orderId ?? '' },
      with: { items: true },
    })
  );
  const order = orderRows[0];

  const { data: vendorRows = [] } = useLiveQuery(
    db.select().from(vendors).where(eq(vendors.id, order?.vendorId ?? ''))
  );
  const vendor = vendorRows[0];

  const { total, checked, percent } = useMemo(
    () => (order ? orderProgress(order) : { total: 0, checked: 0, percent: 0 }),
    [order]
  );

  const grouped = useMemo(() => {
    if (!order) return {};
    return order.items.reduce<Record<string, Item[]>>((acc, item) => {
      if (!acc[item.category]) acc[item.category] = [];
      acc[item.category].push(item);
      return acc;
    }, {});
  }, [order?.items]);

  if (!order) {
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.notFound}>Order not found</Text>
      </View>
    );
  }

  const handleResend = async () => {
    if (!vendor) return;
    const sent = await sendWhatsApp(vendor.phone, formatOrderMessage(order, vendor));
    if (sent) {
      Alert.alert('Sent?', 'Mark as sent?', [
        { text: 'Not yet', style: 'cancel' },
        {
          text: 'Yes',
          onPress: async () => {
            await orderRepository.updateStatus(order.id, 'sent', { sentAt: Date.now() });
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]);
    }
  };

  const handleDelete = () => {
    Alert.alert('Delete order', 'This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await orderRepository.delete(order.id);
          router.back();
        },
      },
    ]);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle}>
            {MONTHS[order.month]} {order.year}
            {order.label ? ` · ${order.label}` : ''}
          </Text>
          <Text style={styles.headerSub}>{order.vendorName}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>

      {total > 0 && (
        <View style={styles.progressSection}>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${percent}%` as `${number}%` }]} />
          </View>
          <Text style={styles.progressLabel}>{checked}/{total} · {percent}% verified</Text>
        </View>
      )}

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <Ionicons name="list" size={14} color={theme.colors.textMuted} />
          <Text style={styles.metaText}>{total} items</Text>
        </View>
        {order.sentAt && (
          <View style={styles.metaItem}>
            <Ionicons name="send-outline" size={14} color={theme.colors.textMuted} />
            <Text style={styles.metaText}>
              Sent {new Date(order.sentAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 160 }}>
        {Object.entries(grouped).map(([cat, catItems]) => {
          const meta = CATEGORY_META[cat as Category];
          return (
            <View key={cat} style={styles.categorySection}>
              <View style={styles.catHeader}>
                <View style={[styles.catDot, { backgroundColor: meta.color }]} />
                <Text style={[styles.catTitle, { color: meta.color }]}>{meta.label}</Text>
                <Text style={styles.catCount}>{catItems.length}</Text>
              </View>
              {catItems.map((item) => (
                <View key={item.id} style={[styles.itemRow, item.excluded && styles.itemRowExcluded]}>
                  <View style={[styles.itemCheck, item.checked && styles.itemCheckActive]}>
                    {item.checked && <Ionicons name="checkmark" size={12} color={theme.colors.textOnPrimary} />}
                  </View>
                  <View style={styles.itemInfo}>
                    <View style={styles.itemNameRow}>
                      <Text style={[
                        styles.itemName,
                        item.excluded && styles.itemExcluded,
                        item.checked && styles.itemChecked,
                      ]}>
                        {item.name}
                      </Text>
                      <Text style={styles.itemQty}>{formatQty(item.quantity)} {item.unit}</Text>
                    </View>
                    {item.note ? <Text style={styles.itemNote}>{item.note}</Text> : null}
                    {item.excluded ? (
                      <Text style={styles.excludedLabel}>Not sending this month</Text>
                    ) : null}
                  </View>
                </View>
              ))}
            </View>
          );
        })}
        {order.notes ? (
          <View style={styles.notesCard}>
            <Text style={styles.notesLabel}>Notes</Text>
            <Text style={styles.notesText}>{order.notes}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
        {order.status !== 'delivered' && (
          <View style={styles.footerRow}>
            <Button label="Resend" onPress={handleResend} variant="secondary" size="sm"
              icon={<Ionicons name="logo-whatsapp" size={15} color={theme.colors.textSecondary} />}
              style={{ flex: 1 }}
            />
            {order.status !== 'partial' && (
              <Button label="Partial" size="sm" variant="secondary" style={{ flex: 1 }}
                onPress={() => orderRepository.updateStatus(order.id, 'partial')}
              />
            )}
            <Button label="Delivered" size="sm" style={{ flex: 1 }}
              onPress={async () => {
                await orderRepository.updateStatus(order.id, 'delivered', { deliveredAt: Date.now() });
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            />
          </View>
        )}
        <Button label="Delete order" onPress={handleDelete} variant="danger" fullWidth size="sm" />
      </View>
    </View>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: theme.spacing.base, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.md, gap: theme.spacing.md },
  backBtn: { width: 36, height: 36, borderRadius: theme.radius.full, backgroundColor: theme.colors.surface, alignItems: 'center', justifyContent: 'center', ...theme.shadow.sm },
  headerInfo: { flex: 1 },
  headerTitle: { fontSize: theme.fontSize.xl, fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  headerSub: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  notFound: { textAlign: 'center', color: theme.colors.textMuted, marginTop: 60, fontSize: theme.fontSize.base },
  progressSection: { paddingHorizontal: theme.spacing.base, marginBottom: theme.spacing.sm },
  progressTrack: { height: 5, borderRadius: theme.radius.full, backgroundColor: theme.colors.border, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: theme.colors.primary, borderRadius: theme.radius.full },
  progressLabel: { fontSize: theme.fontSize.xs, color: theme.colors.textMuted, marginTop: 4, textAlign: 'right' },
  metaRow: { flexDirection: 'row', gap: theme.spacing.base, paddingHorizontal: theme.spacing.base, marginBottom: theme.spacing.base },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: theme.fontSize.sm, color: theme.colors.textMuted },
  categorySection: { marginBottom: theme.spacing.base },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  catDot: { width: 8, height: 8, borderRadius: 4 },
  catTitle: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.semibold, textTransform: 'uppercase', letterSpacing: 0.5, flex: 1 },
  catCount: { fontSize: theme.fontSize.sm, color: theme.colors.textMuted, fontWeight: theme.fontWeight.medium },
  itemRow: { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, marginBottom: 6, gap: theme.spacing.sm, ...theme.shadow.sm },
  itemRowExcluded: { opacity: 0.5, borderWidth: 1, borderColor: theme.colors.border, borderStyle: 'dashed' },
  itemCheck: { width: 20, height: 20, borderRadius: 4, borderWidth: 2, borderColor: theme.colors.borderStrong, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  itemCheckActive: { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary },
  itemInfo: { flex: 1, gap: 2 },
  itemNameRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  itemName: { flex: 1, fontSize: theme.fontSize.base, fontWeight: theme.fontWeight.medium, color: theme.colors.textPrimary },
  itemExcluded: { textDecorationLine: 'line-through', color: theme.colors.textFaint },
  itemChecked: { textDecorationLine: 'line-through', color: theme.colors.textMuted },
  itemQty: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.semibold, color: theme.colors.textSecondary },
  itemNote: { fontSize: theme.fontSize.xs, color: theme.colors.textMuted, fontStyle: 'italic', lineHeight: 16 },
  excludedLabel: { fontSize: theme.fontSize.xs, color: theme.colors.warning, fontWeight: theme.fontWeight.medium },
  notesCard: { backgroundColor: theme.colors.surface, borderRadius: theme.radius.md, padding: theme.spacing.md, marginTop: theme.spacing.sm, ...theme.shadow.sm },
  notesLabel: { fontSize: theme.fontSize.xs, fontWeight: theme.fontWeight.semibold, color: theme.colors.textMuted, textTransform: 'uppercase', marginBottom: theme.spacing.xs },
  notesText: { fontSize: theme.fontSize.base, color: theme.colors.textSecondary },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: theme.colors.surface, paddingHorizontal: theme.spacing.base, paddingTop: theme.spacing.md, borderTopWidth: 1, borderTopColor: theme.colors.border, gap: theme.spacing.sm },
  footerRow: { flexDirection: 'row', gap: theme.spacing.sm },
}));
