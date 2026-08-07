import React, { useState } from 'react';
import {
  View, Text, TouchableOpacity, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import * as Haptics from 'expo-haptics';

import { vendorRepository } from '@/db/repositories/vendor.repository';
import { useSettingsStore } from '@/store';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/FormFields';
import { type MessageFormat } from '@/db';

const FORMAT_OPTIONS: { value: MessageFormat; label: string; desc: string }[] = [
  { value: 'grouped',  label: 'Grouped',  desc: 'Organised by category' },
  { value: 'simple',   label: 'Simple',   desc: 'Plain bullet list' },
  { value: 'numbered', label: 'Numbered', desc: 'Numbered list' },
];

export default function AddVendorScreen() {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const { updateSettings } = useSettingsStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [format, setFormat] = useState<MessageFormat>('grouped');
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});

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
    const newVendor = await vendorRepository.create({
      name: name.trim(),
      phone: phone.trim(),
      messageFormat: format,
    });
    // Set as default if this is the first vendor
    const all = await vendorRepository.findAll();
    if (all.length === 1) updateSettings({ defaultVendorId: newVendor.id });
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <View style={[stylesheet.screen, { paddingTop: insets.top + theme.spacing.md }]}>
      <View style={stylesheet.header}>
        <Text style={stylesheet.title}>Add store</Text>
        <TouchableOpacity onPress={() => router.back()} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[stylesheet.content, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Field
          label="Store name"
          placeholder="e.g. Ramesh General Store"
          value={name}
          onChangeText={(t) => { setName(t); setErrors((e) => ({ ...e, name: undefined })); }}
          error={errors.name}
          autoCapitalize="words"
          autoFocus
        />
        <Field
          label="WhatsApp number"
          placeholder="9876543210"
          value={phone}
          onChangeText={(t) => { setPhone(t); setErrors((e) => ({ ...e, phone: undefined })); }}
          error={errors.phone}
          keyboardType="phone-pad"
          maxLength={10}
        />

        <Text style={stylesheet.formatLabel}>Message format</Text>
        <View style={stylesheet.formatRow}>
          {FORMAT_OPTIONS.map((f) => (
            <TouchableOpacity
              key={f.value}
              onPress={() => setFormat(f.value)}
              style={[stylesheet.formatCard, format === f.value && stylesheet.formatCardActive]}
            >
              <Text style={[stylesheet.formatName, format === f.value && { color: theme.colors.primary }]}>
                {f.label}
              </Text>
              <Text style={stylesheet.formatDesc}>{f.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={[stylesheet.footer, { paddingBottom: insets.bottom + theme.spacing.base }]}>
        <Button label="Add store" onPress={handleSave} fullWidth size="lg" />
      </View>
    </View>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing.base,
    paddingBottom: theme.spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.border,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textPrimary,
  },
  content: { padding: theme.spacing.base },
  formatLabel: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  formatRow: { flexDirection: 'row', gap: theme.spacing.sm },
  formatCard: {
    flex: 1,
    padding: theme.spacing.sm,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSecondary,
    gap: 3,
  },
  formatCardActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  formatName: {
    fontSize: theme.fontSize.sm,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
  },
  formatDesc: { fontSize: theme.fontSize.xs, color: theme.colors.textMuted },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.base,
    paddingTop: theme.spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.border,
  },
}));
