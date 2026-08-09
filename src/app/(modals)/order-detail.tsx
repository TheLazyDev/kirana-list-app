import React, { useMemo, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';
import * as Haptics from 'expo-haptics';

import { CATEGORY_META, MONTHS, type Category } from '@/theme';
import { db, orders, vendors, type Item } from '@/db';
import { orderRepository } from '@/db/repositories/order.repository';
import { formatOrderMessage, orderProgress, copyOrderMessage, sendWhatsApp, formatQty } from '@/utils';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/ui/Badges';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { LabelModal } from '@/components/ui/LabelModal';

export default function OrderDetailScreen() {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const { orderId } = useLocalSearchParams<{ orderId: string }>();
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);

  // Pass orderId as a dep so useLiveQuery re-executes when the param changes;
  // without this, the internal useEffect runs only once (deps=[]) and the order stays stale.
  const { data: orderRows = [] } = useLiveQuery(
    db.query.orders.findMany({
      where: { id: orderId ?? '' },
      with: { items: true },
    }),
    [orderId]
  );
  const order = orderRows[0];

  // Re-execute when the order's vendorId resolves (order may load after first render).
  const { data: vendorRows = [] } = useLiveQuery(
    db.select().from(vendors).where(eq(vendors.id, order?.vendorId ?? '')),
    [order?.vendorId]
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
      <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
        <TouchableOpacity onPress={() => router.back()} style={stylesheet.backBtn}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <Text style={stylesheet.notFound}>Order not found</Text>
      </View>
    );
  }

  const handleResendViaWhatsApp = async () => {
    if (!vendor) return;
    setShowShareSheet(false);
    const sent = await sendWhatsApp(vendor.phone, formatOrderMessage(order, vendor));
    if (sent) {
      Alert.alert(
        'Sent via WhatsApp?',
        'Mark as sent only if you tapped Send in WhatsApp.',
        [
          { text: 'Not yet', style: 'cancel' },
          {
            text: 'Yes, mark as sent',
            onPress: async () => {
              await orderRepository.updateStatus(order.id, 'sent', { sentAt: Date.now() });
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            },
          },
        ]
      );
    } else {
      Alert.alert('WhatsApp not installed', 'Use "Copy to clipboard" to share manually.');
    }
  };

  const handleCopyToClipboard = async () => {
    if (!vendor) return;
    setShowShareSheet(false);
    await copyOrderMessage(formatOrderMessage(order, vendor));
    Alert.alert('Copied!', 'Paste into WhatsApp or any app to send.');
  };

  const handleMarkAsSent = async () => {
    await orderRepository.updateStatus(order.id, 'sent', { sentAt: Date.now() });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleRenameConfirm = async (label: string) => {
    await orderRepository.updateLabel(order.id, label);
    setShowRenameModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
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
    <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
      <View style={stylesheet.header}>
        <TouchableOpacity onPress={() => router.back()} style={stylesheet.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="arrow-back" size={22} color={theme.colors.textPrimary} />
        </TouchableOpacity>
        <View style={stylesheet.headerInfo}>
          <Text style={stylesheet.headerTitle}>
            {MONTHS[order.month]} {order.year}
            {order.label ? ` · ${order.label}` : ''}
          </Text>
          <Text style={stylesheet.headerSub}>{order.vendorName}</Text>
        </View>
        <StatusBadge status={order.status} />
      </View>

      {total > 0 && (
        <View style={stylesheet.progressSection}>
          <View style={stylesheet.progressTrack}>
            <View style={[stylesheet.progressFill, { width: `${percent}%` as `${number}%` }]} />
          </View>
          <Text style={stylesheet.progressLabel}>{checked}/{total} · {percent}% verified</Text>
        </View>
      )}

      <View style={stylesheet.metaRow}>
        <View style={stylesheet.metaItem}>
          <Ionicons name="list" size={14} color={theme.colors.textMuted} />
          <Text style={stylesheet.metaText}>{total} items</Text>
        </View>
        {order.sentAt && (
          <View style={stylesheet.metaItem}>
            <Ionicons name="send-outline" size={14} color={theme.colors.textMuted} />
            <Text style={stylesheet.metaText}>
              Sent {new Date(order.sentAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </Text>
          </View>
        )}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 160 }}>
        {Object.entries(grouped).map(([cat, catItems]) => {
          const meta = CATEGORY_META[cat as Category];
          return (
            <View key={cat} style={stylesheet.categorySection}>
              <View style={stylesheet.catHeader}>
                <View style={[stylesheet.catDot, { backgroundColor: meta.color }]} />
                <Text style={[stylesheet.catTitle, { color: meta.color }]}>{meta.label}</Text>
                <Text style={stylesheet.catCount}>{catItems.length}</Text>
              </View>
              {catItems.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={[stylesheet.itemRow, item.excluded && stylesheet.itemRowExcluded]}
                  activeOpacity={0.8}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    orderRepository.toggleItem(item.orderId, item.id, item.checked);
                  }}
                  onLongPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    orderRepository.toggleItemExcluded(item.orderId, item.id, item.excluded);
                  }}
                  delayLongPress={350}
                >
                  <View style={[stylesheet.itemCheck, item.checked && stylesheet.itemCheckActive]}>
                    {item.checked && <Ionicons name="checkmark" size={12} color={theme.colors.textOnPrimary} />}
                  </View>
                  <View style={stylesheet.itemInfo}>
                    <View style={stylesheet.itemNameRow}>
                      <Text style={[
                        stylesheet.itemName,
                        item.excluded && stylesheet.itemExcluded,
                        item.checked && stylesheet.itemChecked,
                      ]}>
                        {item.name}
                      </Text>
                      <Text style={stylesheet.itemQty}>{formatQty(item.quantity)} {item.unit}</Text>
                    </View>
                    {item.note ? <Text style={stylesheet.itemNote}>{item.note}</Text> : null}
                    {item.excluded ? (
                      <Text style={stylesheet.excludedLabel}>Not sending this month</Text>
                    ) : null}
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          );
        })}
        {order.notes ? (
          <View style={stylesheet.notesCard}>
            <Text style={stylesheet.notesLabel}>Notes</Text>
            <Text style={stylesheet.notesText}>{order.notes}</Text>
          </View>
        ) : null}
      </ScrollView>

      <View style={[stylesheet.footer, { paddingBottom: insets.bottom + 16 }]}>
        {order.status !== 'delivered' && (
          <View style={stylesheet.footerRow}>
            <Button label="Send" onPress={() => setShowShareSheet(true)} variant="secondary" size="sm"
              icon={<Ionicons name="share-outline" size={15} color={theme.colors.textSecondary} />}
              style={{ flex: 1 }}
            />
            {order.status === 'draft' && (
              <Button label="Mark as sent" size="sm" variant="secondary" style={{ flex: 1 }}
                onPress={handleMarkAsSent}
              />
            )}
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
        <Button
          label="Rename label"
          onPress={() => setShowRenameModal(true)}
          variant="secondary"
          fullWidth
          size="sm"
          icon={<Ionicons name="create-outline" size={15} color={theme.colors.textSecondary} />}
        />
        <Button label="Delete order" onPress={handleDelete} variant="danger" fullWidth size="sm" />
      </View>

      {/* Share order sheet */}
      <BottomSheet visible={showShareSheet} onClose={() => setShowShareSheet(false)} snapTo="50%">
        <View style={stylesheet.shareSheet}>
          <Text style={stylesheet.shareTitle}>Send order</Text>
          <TouchableOpacity style={stylesheet.shareOption} onPress={handleResendViaWhatsApp}>
            <Ionicons name="logo-whatsapp" size={22} color="#25D366" />
            <View style={stylesheet.shareOptionText}>
              <Text style={stylesheet.shareOptionLabel}>Send via WhatsApp</Text>
              <Text style={stylesheet.shareOptionDesc}>Opens WhatsApp with the message pre-filled</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity style={stylesheet.shareOption} onPress={handleCopyToClipboard}>
            <Ionicons name="copy-outline" size={22} color={theme.colors.textSecondary} />
            <View style={stylesheet.shareOptionText}>
              <Text style={stylesheet.shareOptionLabel}>Copy to clipboard</Text>
              <Text style={stylesheet.shareOptionDesc}>Paste into any app to send</Text>
            </View>
          </TouchableOpacity>
        </View>
      </BottomSheet>

      {/* Rename label modal */}
      <LabelModal
        visible={showRenameModal}
        mode="rename"
        initialLabel={order.label ?? ''}
        onConfirm={handleRenameConfirm}
        onCancel={() => setShowRenameModal(false)}
      />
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
  shareSheet: { paddingHorizontal: theme.spacing.base, paddingBottom: theme.spacing.md },
  shareTitle: { fontSize: theme.fontSize.lg, fontWeight: theme.fontWeight.semibold, color: theme.colors.textPrimary, marginBottom: theme.spacing.md },
  shareOption: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md, paddingVertical: theme.spacing.md, borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  shareOptionText: { flex: 1 },
  shareOptionLabel: { fontSize: theme.fontSize.base, fontWeight: theme.fontWeight.medium, color: theme.colors.textPrimary },
  shareOptionDesc: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
}));
