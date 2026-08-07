import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Alert } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FlashList } from '@shopify/flash-list';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import * as Haptics from 'expo-haptics';

import { db, vendors, type Vendor, type MessageFormat } from '@/db';
import { vendorRepository } from '@/db/repositories/vendor.repository';
import { useSettings, useSettingsStore } from '@/store';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/Badges';
import { BottomSheet } from '@/components/ui/BottomSheet';
import { Field } from '@/components/ui/FormFields';

const FORMAT_OPTIONS: { value: MessageFormat; label: string; desc: string }[] = [
  { value: 'grouped',  label: 'Grouped',  desc: 'By category' },
  { value: 'simple',   label: 'Simple',   desc: 'Bullet list' },
  { value: 'numbered', label: 'Numbered', desc: 'Numbered list' },
];

function VendorCard({
  vendor, isDefault, onSetDefault, onEdit, onDelete,
}: {
  vendor: Vendor; isDefault: boolean;
  onSetDefault: () => void; onEdit: () => void; onDelete: () => void;
}) {
  const { theme } = useUnistyles();
  const initials = vendor.name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  return (
    <View style={[stylesheet.card, isDefault && stylesheet.cardDefault]}>
      <View style={[stylesheet.avatar, isDefault && stylesheet.avatarDefault]}>
        <Text style={[stylesheet.avatarText, isDefault && stylesheet.avatarTextDefault]}>{initials}</Text>
      </View>
      <View style={stylesheet.cardInfo}>
        <View style={stylesheet.nameRow}>
          <Text style={stylesheet.cardName}>{vendor.name}</Text>
          {isDefault && (
            <View style={stylesheet.defaultBadge}>
              <Text style={stylesheet.defaultBadgeText}>Default</Text>
            </View>
          )}
        </View>
        <Text style={stylesheet.cardPhone}>{vendor.phone}</Text>
        <Text style={stylesheet.cardFormat}>{vendor.messageFormat} format</Text>
      </View>
      <View style={stylesheet.cardActions}>
        {!isDefault && (
          <TouchableOpacity onPress={onSetDefault} style={stylesheet.iconBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
            <Ionicons name="star-outline" size={18} color={theme.colors.warning} />
          </TouchableOpacity>
        )}
        <TouchableOpacity onPress={onEdit} style={stylesheet.iconBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Ionicons name="pencil-outline" size={18} color={theme.colors.textSecondary} />
        </TouchableOpacity>
        <TouchableOpacity onPress={onDelete} style={stylesheet.iconBtn} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
          <Ionicons name="trash-outline" size={18} color={theme.colors.danger} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

function VendorSheet({
  visible, editing, onClose,
}: {
  visible: boolean; editing?: Vendor; onClose: () => void;
}) {
  const { theme } = useUnistyles();
  const { updateSettings } = useSettingsStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [format, setFormat] = useState<MessageFormat>('grouped');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

  React.useEffect(() => {
    if (visible) {
      setName(editing?.name ?? '');
      setPhone(editing?.phone ?? '');
      setFormat(editing?.messageFormat ?? 'grouped');
      setErrors({});
    }
  }, [visible, editing]);

  const validate = () => {
    const e: typeof errors = {};
    if (!name.trim()) e.name = 'Store name is required';
    if (!phone.trim()) e.phone = 'Phone number is required';
    else if (!/^[6-9]\d{9}$/.test(phone.replace(/\s/g, '')))
      e.phone = 'Enter a valid 10-digit Indian mobile number';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    if (editing) {
      await vendorRepository.update(editing.id, { name: name.trim(), phone: phone.trim(), messageFormat: format });
    } else {
      const newVendor = await vendorRepository.create({ name: name.trim(), phone: phone.trim(), messageFormat: format });
      const all = await vendorRepository.findAll();
      if (all.length === 1) updateSettings({ defaultVendorId: newVendor.id });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose} snapTo="75%">
      <Text style={stylesheet.sheetTitle}>{editing ? 'Edit store' : 'Add store'}</Text>
      <Field label="Store name" placeholder="e.g. Ramesh General Store" value={name}
        onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: undefined })); }}
        error={errors.name} autoCapitalize="words" autoFocus={!editing}
      />
      <Field label="WhatsApp number" placeholder="9876543210" value={phone}
        onChangeText={(t) => { setPhone(t); setErrors((e) => ({ ...e, phone: undefined })); }}
        error={errors.phone} keyboardType="phone-pad" maxLength={10}
      />
      <Text style={stylesheet.formatLabel}>Message format</Text>
      <View style={stylesheet.formatRow}>
        {FORMAT_OPTIONS.map((f) => (
          <TouchableOpacity
            key={f.value}
            onPress={() => setFormat(f.value)}
            style={[stylesheet.formatCard, format === f.value && stylesheet.formatCardActive]}
          >
            <Text style={[stylesheet.formatName, format === f.value && { color: theme.colors.primary }]}>{f.label}</Text>
            <Text style={stylesheet.formatDesc}>{f.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Button label={editing ? 'Save changes' : 'Add store'} onPress={handleSave} fullWidth style={{ marginTop: 20 }} />
    </BottomSheet>
  );
}

export default function StoresScreen() {
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const { updateSettings } = useSettingsStore();
  const [sheet, setSheet] = useState<{ visible: boolean; editing?: Vendor }>({ visible: false });

  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );

  const handleDelete = (vendor: Vendor) => {
    Alert.alert('Delete store', `Remove ${vendor.name}? Past orders will be kept.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive',
        onPress: async () => {
          await vendorRepository.delete(vendor.id);
          if (settings.defaultVendorId === vendor.id) updateSettings({ defaultVendorId: undefined });
        },
      },
    ]);
  };

  return (
    <View style={[stylesheet.screen, { paddingTop: insets.top }]}>
      <View style={stylesheet.header}>
        <View>
          <Text style={stylesheet.headerTitle}>Stores</Text>
          <Text style={stylesheet.headerSub}>{allVendors.length} store{allVendors.length !== 1 ? 's' : ''}</Text>
        </View>
        <Button label="Add store" size="sm" onPress={() => setSheet({ visible: true })}
          icon={<Ionicons name="add" size={16} color="#0A0F0D" />}
        />
      </View>

      {allVendors.length === 0 ? (
        <EmptyState title="No stores yet" description="Add your general store's name and WhatsApp number to get started.">
          <Button label="Add your first store" onPress={() => setSheet({ visible: true })} style={{ marginTop: 16 }} />
        </EmptyState>
      ) : (
        <FlashList
          data={allVendors}
          keyExtractor={(v) => v.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: insets.bottom + 80 }}
          ItemSeparatorComponent={() => <View style={{ height: 8 }} />}
          renderItem={({ item }) => (
            <VendorCard
              vendor={item}
              isDefault={settings.defaultVendorId === item.id}
              onSetDefault={() => updateSettings({ defaultVendorId: item.id })}
              onEdit={() => setSheet({ visible: true, editing: item })}
              onDelete={() => handleDelete(item)}
            />
          )}
        />
      )}

      <VendorSheet visible={sheet.visible} editing={sheet.editing} onClose={() => setSheet({ visible: false })} />
    </View>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', paddingHorizontal: theme.spacing.base, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.base },
  headerTitle: { fontSize: theme.fontSize['2xl'], fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  headerSub: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: theme.colors.surface, borderRadius: theme.radius.lg, padding: theme.spacing.md, gap: theme.spacing.md, borderWidth: 1.5, borderColor: 'transparent', ...theme.shadow.sm },
  cardDefault: { borderColor: theme.colors.primary },
  avatar: { width: 46, height: 46, borderRadius: theme.radius.full, backgroundColor: theme.colors.surfaceSecondary, alignItems: 'center', justifyContent: 'center' },
  avatarDefault: { backgroundColor: theme.colors.primaryLight },
  avatarText: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.bold, color: theme.colors.textSecondary },
  avatarTextDefault: { color: theme.colors.primary },
  cardInfo: { flex: 1, gap: 3 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  cardName: { fontSize: theme.fontSize.md, fontWeight: theme.fontWeight.semibold, color: theme.colors.textPrimary },
  defaultBadge: { backgroundColor: theme.colors.primaryLight, paddingHorizontal: 8, paddingVertical: 2, borderRadius: theme.radius.full },
  defaultBadgeText: { fontSize: theme.fontSize.xs, color: theme.colors.primary, fontWeight: theme.fontWeight.semibold },
  cardPhone: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary },
  cardFormat: { fontSize: theme.fontSize.xs, color: theme.colors.textMuted, textTransform: 'capitalize' },
  cardActions: { gap: theme.spacing.xs },
  iconBtn: { padding: 4 },
  sheetTitle: { fontSize: theme.fontSize.xl, fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary, marginBottom: theme.spacing.lg },
  formatLabel: { fontSize: theme.fontSize.xs, fontWeight: theme.fontWeight.semibold, color: theme.colors.textSecondary, marginBottom: theme.spacing.sm, textTransform: 'uppercase', letterSpacing: 0.6 },
  formatRow: { flexDirection: 'row', gap: theme.spacing.sm },
  formatCard: { flex: 1, padding: theme.spacing.sm, borderRadius: theme.radius.md, borderWidth: 1.5, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSecondary, gap: 3 },
  formatCardActive: { borderColor: theme.colors.primary, backgroundColor: theme.colors.primaryLight },
  formatName: { fontSize: theme.fontSize.sm, fontWeight: theme.fontWeight.semibold, color: theme.colors.textSecondary },
  formatDesc: { fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
}));
