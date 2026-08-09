import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, TouchableOpacity, Alert, TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { and, eq } from 'drizzle-orm';
import * as Haptics from 'expo-haptics';

import { CATEGORY_META, CATEGORIES, type Category } from '@/theme';
import { useSettings } from '@/store';
import { db, orders, vendors, type Item, type OrderWithItems } from '@/db';
import { orderRepository } from '@/db/repositories/order.repository';
import {
  formatOrderMessage, orderDisplayLabel, formatQty,
  monthLabel, getCurrentMonth, getCurrentYear, copyOrderMessage, sendWhatsApp,
} from '@/utils';

import { Button } from '@/components/ui/Button';
import { StatusBadge, CategoryPill, EmptyState } from '@/components/ui/Badges';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { CopyFromOrderSheet } from '@/components/ui/CopyFromOrderSheet';
import { LabelModal } from '@/components/ui/LabelModal';

// ─── Draft Switcher ───────────────────────────────────────────────────────────
// Pill selector shown when multiple drafts exist for the current month.

function DraftSwitcher({
  drafts,
  activeDraftId,
  onSelect,
  onDelete,
  onRename,
}: {
  drafts: OrderWithItems[];
  activeDraftId: string;
  onSelect: (id: string) => void;
  onDelete: (id: string) => void;
  onRename: (id: string) => void;
}) {
  const { theme } = useUnistyles();
  return (
    <View style={stylesheet.switcherRow}>
      <FlashList
        data={drafts}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ paddingLeft: 16, paddingRight: 8 }}
        keyExtractor={(d) => d.id}
        renderItem={({ item: draft }) => {
          const active = draft.id === activeDraftId;
          return (
            <View style={stylesheet.switcherPillWrapper}>
              <TouchableOpacity
                onPress={() => onSelect(draft.id)}
                onLongPress={() => onRename(draft.id)}
                delayLongPress={400}
                activeOpacity={0.85}
                style={[stylesheet.switcherPill, active && stylesheet.switcherPillActive]}
              >
                <Text style={[stylesheet.switcherText, active && stylesheet.switcherTextActive]}>
                  {draft.label ?? 'Default'}
                </Text>
                <Text style={[stylesheet.switcherCount, active && { color: theme.colors.primaryMuted }]}>
                  {draft.items.length}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => onDelete(draft.id)}
                style={stylesheet.switcherClose}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close-circle" size={16} color={theme.colors.danger} />
              </TouchableOpacity>
            </View>
          );
        }}
      />
    </View>
  );
}

// ─── Item Row ─────────────────────────────────────────────────────────────────
// Tap checkbox      → toggle delivery verification (checked)
// Long press row    → toggle excluded (struck off this month, kept for next)
// Note              → shown on second line as a caption below the item name

function ItemRow({
  item, orderId, onEdit,
}: {
  item: Item; orderId: string; onEdit: () => void;
}) {
  const { theme } = useUnistyles();
  const meta = CATEGORY_META[item.category];

  const deltaDir =
    item.lastQuantity != null && item.lastQuantity !== item.quantity
      ? item.quantity > item.lastQuantity ? 'up' : 'down'
      : null;

  const handleToggleExcluded = useCallback(async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    await orderRepository.toggleItemExcluded(item.orderId, item.id, item.excluded);
  }, [item.orderId, item.id, item.excluded]);

  const handleDelete = useCallback(() => {
    Alert.alert('Remove item', `Remove "${item.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove', style: 'destructive',
        onPress: () => orderRepository.deleteItem(orderId, item.id),
      },
    ]);
  }, [item.id, item.name, orderId]);

  return (
    <TouchableOpacity
      onLongPress={handleToggleExcluded}
      delayLongPress={350}
      activeOpacity={0.85}
      style={[
        stylesheet.itemRow,
        item.excluded && stylesheet.itemRowExcluded,
      ]}
    >
      {/* Delivery checkbox — display only in draft; checked during delivery via order-detail */}
      <View style={stylesheet.checkbox} />

      {/* Category colour bar */}
      <View style={[stylesheet.colorBar, { backgroundColor: item.excluded ? theme.colors.borderStrong : meta.color }]} />

      {/* Item info */}
      <View style={stylesheet.itemInfo}>
        {/* Name row */}
        <View style={stylesheet.itemNameRow}>
          <Text
            style={[
              stylesheet.itemName,
              item.excluded && stylesheet.itemNameExcluded,
            ]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          <Text style={stylesheet.itemQty}>{formatQty(item.quantity)} {item.unit}</Text>
          {deltaDir && (
            <Ionicons
              name={deltaDir === 'up' ? 'trending-up' : 'trending-down'}
              size={13}
              color={deltaDir === 'up' ? theme.colors.warning : theme.colors.success}
              style={{ marginLeft: 2 }}
            />
          )}
        </View>

        {/* Note — second line, shown only when present */}
        {item.note ? (
          <Text style={[stylesheet.itemNote, item.excluded && stylesheet.itemNoteExcluded]} numberOfLines={2}>
            {item.note}
          </Text>
        ) : null}
        {item.excluded ? (
          <Text style={stylesheet.excludedLabel}>Not sending this month</Text>
        ) : null}
      </View>

      <CategoryPill category={item.category} />

      <TouchableOpacity onPress={onEdit} style={stylesheet.iconBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="pencil" size={15} color={theme.colors.textMuted} />
      </TouchableOpacity>
      <TouchableOpacity onPress={handleDelete} style={stylesheet.iconBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Ionicons name="trash-outline" size={15} color={theme.colors.danger} />
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

// ─── Vendor Picker Sheet ──────────────────────────────────────────────────────
// Opens from the tappable vendor eyebrow when multiple stores exist.

function VendorPickerSheet({
  visible,
  vendors: vendorList,
  activeVendorId,
  onSelect,
  onClose,
}: {
  visible: boolean;
  vendors: import('@/db').Vendor[];
  activeVendorId: string | null;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const { theme } = useUnistyles();
  return (
    <BottomSheet visible={visible} onClose={onClose} snapTo="50%">
      <Text style={stylesheet.sheetTitle}>Switch store</Text>
      <FlashList
        data={vendorList}
        keyExtractor={(v) => v.id}
        renderItem={({ item }) => {
          const active = item.id === activeVendorId;
          return (
            <TouchableOpacity
              onPress={() => { onSelect(item.id); onClose(); }}
              style={stylesheet.vendorPickerRow}
            >
              <Text style={[stylesheet.vendorPickerName, active && { color: theme.colors.primary }]}>
                {item.name}
              </Text>
              {active && (
                <Ionicons name="checkmark" size={18} color={theme.colors.primary} />
              )}
            </TouchableOpacity>
          );
        }}
      />
    </BottomSheet>
  );
}

// ─── Home Screen ──────────────────────────────────────────────────────────────
export default function HomeScreen() {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const month = getCurrentMonth();
  const year = getCurrentYear();

  const [activeDraftId, setActiveDraftId] = useState<string | null>(null);
  const [activeVendorId, setActiveVendorId] = useState<string | null>(null);
  const [showNewListModal, setShowNewListModal] = useState(false);
  const [showVendorPicker, setShowVendorPicker] = useState(false);
  const [showCopySheet, setShowCopySheet] = useState(false);
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [showRenameModal, setShowRenameModal] = useState(false);
  const [renameTargetId, setRenameTargetId] = useState<string | null>(null);
  const [pastOrders, setPastOrders] = useState<OrderWithItems[]>([]);
  const [activeFilter, setActiveFilter] = useState<Category | 'All'>('All');
  const [search, setSearch] = useState('');

  // Live vendor query
  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );

  // Initialise / guard activeVendorId whenever the vendor list changes
  useEffect(() => {
    const preferred = settings.defaultVendorId ?? allVendors[0]?.id ?? null;
    const stillExists = allVendors.some((v) => v.id === activeVendorId);
    if (!stillExists) setActiveVendorId(preferred);
  }, [allVendors]);

  const vendor = allVendors.find((v) => v.id === activeVendorId) ?? allVendors[0];

  // Live drafts query — ALL drafts for this vendor+month.
  // Pass vendor?.id as a dep so useLiveQuery re-executes when the active vendor changes;
  // without this, the internal useEffect runs only once (deps=[]) and drafts stay stale.
  const { data: drafts = [] } = useLiveQuery(
    vendor
      ? db.query.orders.findMany({
          where: { vendorId: vendor.id, month, year, status: 'draft' },
          with: { items: true },
          orderBy: { createdAt: 'desc' },
        })
      : db.query.orders.findMany({
          with: { items: true },
          orderBy: { createdAt: 'desc' },
        }),
    [vendor?.id]
  );

  // Resolve the active draft — default to first in list when drafts load
  const activeDraft = useMemo(() => {
    if (drafts.length === 0) return null;
    if (activeDraftId) {
      const found = drafts.find((d) => d.id === activeDraftId);
      if (found) return found;
    }
    // fallback to first draft
    return drafts[0];
  }, [drafts, activeDraftId]);

  const filteredItems = useMemo(() => {
    if (!activeDraft) return [];
    return activeDraft.items.filter((item) => {
      const matchCat = activeFilter === 'All' || item.category === activeFilter;
      const matchSearch = search.trim() === '' || item.name.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [activeDraft, activeFilter, search]);

  // ── Handlers ────────────────────────────────────────────────────────────────

  const handleCreateNewList = async (label: string) => {
    if (!vendor) return;
    const newDraft = await orderRepository.createDraft(vendor.id, vendor.name, month, year, label);
    setActiveDraftId(newDraft.id);
    setShowNewListModal(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleOpenRename = (draftId: string) => {
    setRenameTargetId(draftId);
    setShowRenameModal(true);
  };

  const handleRenameConfirm = async (label: string) => {
    if (!renameTargetId) return;
    await orderRepository.updateLabel(renameTargetId, label);
    setShowRenameModal(false);
    setRenameTargetId(null);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleDeleteDraft = (draftId: string) => {
    const draft = drafts.find((d) => d.id === draftId);
    if (!draft) return;
    const title = draft.label
      ? `Delete "${draft.label}"?`
      : 'Delete this list?';
    const body = `This list has ${draft.items.length} item${draft.items.length === 1 ? '' : 's'} and cannot be undone.`;
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await orderRepository.delete(draftId);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        },
      },
    ]);
  };

  const handleAddItem = async () => {
    if (!vendor) return;
    let draft = activeDraft;
    if (!draft) {
      // No drafts yet — create first one without a label
      draft = await orderRepository.createDraft(vendor.id, vendor.name, month, year);
      setActiveDraftId(draft.id);
    }
    router.push({ pathname: '/(modals)/add-item', params: { orderId: draft.id } });
  };

  const handleCopyFromPreviousOrder = async () => {
    if (!activeDraft || !vendor) return;
    const past = await orderRepository.findPastOrders(vendor.id, activeDraft.id);
    if (past.length === 0) {
      Alert.alert('No previous orders', 'There are no previous orders to copy from.');
      return;
    }
    setPastOrders(past);
    setShowCopySheet(true);
  };

  const handleOrderSelected = async (order: OrderWithItems) => {
    if (!activeDraft) return;
    setShowCopySheet(false);
    await orderRepository.copyItemsFromOrder(order.id, activeDraft.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  const handleSend = () => {
    if (!activeDraft || !vendor) return;
    setShowShareSheet(true);
  };

  const handleSendViaWhatsApp = async () => {
    if (!activeDraft || !vendor) return;
    setShowShareSheet(false);
    // Reset draft-mode checked state before sending — delivery verification
    // starts fresh once the order has actually been sent and items arrive.
    await orderRepository.resetItemsChecked(activeDraft.id);
    const sent = await sendWhatsApp(vendor.phone, formatOrderMessage(activeDraft, vendor));
    if (sent) {
      Alert.alert(
        'Sent via WhatsApp?',
        'Mark as sent only if you tapped Send in WhatsApp.',
        [
          { text: 'Not yet', style: 'cancel' },
          {
            text: 'Yes, mark as sent',
            onPress: async () => {
              await orderRepository.updateStatus(activeDraft.id, 'sent', { sentAt: Date.now() });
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
    if (!activeDraft || !vendor) return;
    setShowShareSheet(false);
    await orderRepository.resetItemsChecked(activeDraft.id);
    await copyOrderMessage(formatOrderMessage(activeDraft, vendor));
    Alert.alert('Copied!', 'Paste into WhatsApp or any app to send.');
  };

  // ── Render ──────────────────────────────────────────────────────────────────

  if (allVendors.length === 0) {
    return (
      <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
        <View style={stylesheet.header}>
          <Text style={stylesheet.headerTitle}>KiranaList</Text>
        </View>
        <EmptyState
          title="Add your first store"
          description="Go to the Stores tab to add your general store, then come back to build your monthly list."
        >
          <Button label="Go to Stores" onPress={() => router.push('/(tabs)/stores')} style={{ marginTop: 16 }} />
        </EmptyState>
      </View>
    );
  }

  return (
    <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={stylesheet.header}>
        <View>
          {allVendors.length > 1 ? (
            <TouchableOpacity
              onPress={() => setShowVendorPicker(true)}
              style={stylesheet.vendorChip}
              hitSlop={{ top: 8, bottom: 8, left: 0, right: 8 }}
            >
              <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
              <Ionicons name="chevron-down" size={12} color={theme.colors.textMuted} />
            </TouchableOpacity>
          ) : (
            <Text style={stylesheet.headerEyebrow}>{vendor?.name}</Text>
          )}
          <Text style={stylesheet.headerTitle}>{monthLabel(month, year)}</Text>
        </View>
        {activeDraft && <StatusBadge status={activeDraft.status} />}
      </View>

      {/* Draft switcher — only shown when 2+ drafts exist */}
      {drafts.length > 1 && activeDraft && (
        <DraftSwitcher
          drafts={drafts}
          activeDraftId={activeDraft.id}
          onSelect={setActiveDraftId}
          onDelete={handleDeleteDraft}
          onRename={handleOpenRename}
        />
      )}

      {/* Active draft label — shown for single drafts (long-press to rename) */}
      {activeDraft && drafts.length === 1 && (
        <TouchableOpacity
          onLongPress={() => handleOpenRename(activeDraft.id)}
          delayLongPress={400}
          activeOpacity={0.85}
          style={stylesheet.labelRow}
        >
          <Ionicons name="home-outline" size={13} color={theme.colors.textMuted} />
          <Text style={stylesheet.labelText}>{activeDraft.label ?? 'Default'}</Text>
        </TouchableOpacity>
      )}

      {/* Progress bar removed — checked = delivery verification, not applicable to drafts.
          Delivery progress is shown in order-detail once the order has been sent. */}

      {/* Actions */}
      <View style={stylesheet.actionRow}>
        <Button
          label="Add item"
          onPress={handleAddItem}
          size="sm"
          icon={<Ionicons name="add" size={16} color={theme.colors.textOnPrimary} />}
          style={{ flex: 1 }}
        />
        <Button
          label="Past order"
          onPress={handleCopyFromPreviousOrder}
          variant="secondary"
          size="sm"
          disabled={!activeDraft}
          icon={<Ionicons name="copy-outline" size={15} color={theme.colors.textSecondary} />}
          style={{ flex: 1 }}
        />
        <Button
          label="Send"
          onPress={handleSend}
          variant={activeDraft?.status === 'sent' ? 'secondary' : 'primary'}
          size="sm"
          disabled={!activeDraft || activeDraft.items.length === 0}
          icon={<Ionicons name="logo-whatsapp" size={15} color={activeDraft?.status === 'sent' ? theme.colors.textSecondary : theme.colors.textOnPrimary} />}
          style={{ flex: 1 }}
        />
      </View>

      {/* New list button — shown whenever a store is available */}
      <TouchableOpacity onPress={() => setShowNewListModal(true)} style={stylesheet.newListBtn}>
        <Ionicons name="add-circle-outline" size={18} color={theme.colors.primary} />
        <Text style={stylesheet.newListText}>Create new list for this month</Text>
      </TouchableOpacity>

      {/* Delete draft — shown only when exactly one draft exists (multi-draft delete uses × on chips) */}
      {drafts.length === 1 && activeDraft && (
        <TouchableOpacity
          onPress={() => handleDeleteDraft(activeDraft.id)}
          style={stylesheet.deleteDraftBtn}
        >
          <Ionicons name="trash-outline" size={16} color={theme.colors.danger} />
          <Text style={stylesheet.deleteDraftText}>Delete this draft</Text>
        </TouchableOpacity>
      )}

      {/* Search */}
      {activeDraft && (
        <View style={stylesheet.searchRow}>
          <Ionicons name="search" size={16} color={theme.colors.textFaint} style={{ marginLeft: 12 }} />
          <TextInput
            style={stylesheet.searchInput}
            placeholder="Search items..."
            placeholderTextColor={theme.colors.textFaint}
            value={search}
            onChangeText={setSearch}
          />
          {search !== '' && (
            <TouchableOpacity onPress={() => setSearch('')} style={{ paddingRight: 12 }}>
              <Ionicons name="close-circle" size={16} color={theme.colors.textFaint} />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Category filter */}
      {activeDraft && (
        <FlashList
          data={['All', ...CATEGORIES] as (Category | 'All')[]}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
          keyExtractor={(item) => item}
          renderItem={({ item: cat }) => {
            const active = activeFilter === cat;
            const meta = cat !== 'All' ? CATEGORY_META[cat as Category] : null;
            return (
              <TouchableOpacity
                onPress={() => setActiveFilter(cat as Category | 'All')}
                style={[
                  stylesheet.filterChip,
                  active && { backgroundColor: meta?.bg ?? theme.colors.primaryLight, borderColor: meta?.color ?? theme.colors.primary },
                ]}
              >
                <Text style={[
                  stylesheet.filterChipText,
                  active && { color: meta?.color ?? theme.colors.primary, fontWeight: '600' },
                ]}>
                  {cat}
                </Text>
              </TouchableOpacity>
            );
          }}
        />
      )}

      {/* Items */}
      {!activeDraft || activeDraft.items.length === 0 ? (
        <EmptyState
          title={drafts.length === 0 ? 'No list yet' : search ? 'No results' : 'No items yet'}
          description={
            drafts.length === 0
              ? 'Create a new list above or tap "Add item" to get started.'
              : search
              ? 'Try a different search term.'
              : 'Tap "Add item" to start building this list, or copy from a previous order.'
          }
        />
      ) : (
        <FlashList
          data={filteredItems}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              orderId={activeDraft.id}
              onEdit={() => router.push({
                pathname: '/(modals)/add-item',
                params: { orderId: activeDraft.id, itemId: item.id },
              })}
            />
          )}
        />
      )}

      {/* New list modal */}
      <LabelModal
        visible={showNewListModal}
        mode="create"
        onConfirm={handleCreateNewList}
        onCancel={() => setShowNewListModal(false)}
      />

      {/* Rename label modal */}
      <LabelModal
        visible={showRenameModal}
        mode="rename"
        initialLabel={drafts.find((d) => d.id === renameTargetId)?.label ?? ''}
        onConfirm={handleRenameConfirm}
        onCancel={() => {
          setShowRenameModal(false);
          setRenameTargetId(null);
        }}
      />

      {/* Copy from previous order sheet */}
      <CopyFromOrderSheet
        visible={showCopySheet}
        onClose={() => setShowCopySheet(false)}
        orders={pastOrders}
        onSelect={handleOrderSelected}
      />

      {/* Vendor picker sheet */}
      <VendorPickerSheet
        visible={showVendorPicker}
        vendors={allVendors}
        activeVendorId={activeVendorId}
        onSelect={(id) => {
          setActiveVendorId(id);
          setActiveDraftId(null);
        }}
        onClose={() => setShowVendorPicker(false)}
      />

      {/* Share order sheet */}
      <BottomSheet visible={showShareSheet} onClose={() => setShowShareSheet(false)} snapTo="50%">
        <View style={stylesheet.shareSheet}>
          <Text style={stylesheet.shareTitle}>Send order</Text>
          <TouchableOpacity style={stylesheet.shareOption} onPress={handleSendViaWhatsApp}>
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
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },

  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.base,
    paddingTop: theme.spacing.md,
    paddingBottom: theme.spacing.sm,
  },
  headerEyebrow: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  headerTitle: {
    fontSize: theme.fontSize['2xl'],
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textPrimary,
    marginTop: 2,
  },

  // Draft switcher
  switcherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: theme.spacing.sm,
  },
  switcherPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginRight: theme.spacing.xs,
  },
  switcherPillActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  switcherText: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textSecondary,
  },
  switcherTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
  switcherCount: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textFaint,
    fontWeight: theme.fontWeight.medium,
  },
  switcherPillWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: theme.spacing.xs,
  },
  switcherClose: {
    marginLeft: -4,
    padding: 2,
  },
  // Label row (single draft with label)
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: theme.spacing.base,
    marginBottom: theme.spacing.sm,
  },
  labelText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textMuted,
    fontWeight: theme.fontWeight.medium,
  },

  // Actions
  actionRow: {
    flexDirection: 'row',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.base,
    marginBottom: theme.spacing.sm,
  },

  // New list button (empty state prompt)
  newListBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    marginHorizontal: theme.spacing.base,
    marginBottom: theme.spacing.sm,
    borderRadius: theme.radius.lg,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    borderStyle: 'dashed',
  },
  newListText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.medium,
  },
  deleteDraftBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.sm,
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.sm,
    marginBottom: theme.spacing.sm,
  },
  deleteDraftText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.danger,
    fontWeight: theme.fontWeight.medium,
  },

  // Search
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.border,
    marginHorizontal: theme.spacing.base,
    marginBottom: theme.spacing.sm,
    height: 40,
    gap: theme.spacing.sm,
    ...theme.shadow.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: theme.fontSize.base,
    color: theme.colors.textPrimary,
    height: '100%',
  },

  // Filter chips
  filterChip: {
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surface,
    marginRight: theme.spacing.xs,
  },
  filterChipText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
  },

  // Item rows
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    padding: theme.spacing.md,
    gap: theme.spacing.sm,
    ...theme.shadow.sm,
  },
  itemRowExcluded: {
    opacity: 0.5,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderStyle: 'dashed',
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: theme.radius.sm,
    borderWidth: 2,
    borderColor: theme.colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorBar: { width: 3, height: 36, borderRadius: 2 },
  itemInfo: { flex: 1, gap: 3 },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemName: {
    flex: 1,
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textPrimary,
  },
  itemNameExcluded: {
    textDecorationLine: 'line-through',
    color: theme.colors.textFaint,
  },
  itemQty: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
  },
  // Note shown as a second-line caption below the item name
  itemNote: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textMuted,
    fontStyle: 'italic',
    lineHeight: 16,
  },
  itemNoteExcluded: {
    color: theme.colors.textFaint,
  },
  excludedLabel: { fontSize: theme.fontSize.xs, color: theme.colors.warning, fontWeight: theme.fontWeight.medium },
  iconBtn: { padding: 4 },

  // ── Vendor Picker Sheet ─────────────────────────────────────────────────────
  sheetTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textPrimary,
    paddingHorizontal: theme.spacing.base,
    paddingBottom: theme.spacing.md,
  },
  vendorPickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  vendorPickerName: {
    fontSize: theme.fontSize.base,
    color: theme.colors.textPrimary,
    fontWeight: theme.fontWeight.medium,
  },

  // ── Header vendor chip (tappable when multiple vendors) ─────────────────────
  vendorChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },

  // ── Share order sheet ────────────────────────────────────────────────────────
  shareSheet: {
    paddingHorizontal: theme.spacing.base,
    paddingBottom: theme.spacing.md,
  },
  shareTitle: {
    fontSize: theme.fontSize.lg,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textPrimary,
    marginBottom: theme.spacing.md,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing.md,
    paddingVertical: theme.spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  shareOptionText: {
    flex: 1,
  },
  shareOptionLabel: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.medium,
    color: theme.colors.textPrimary,
  },
  shareOptionDesc: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
    marginTop: 2,
  },
}));
