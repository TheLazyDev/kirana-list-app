import React, { useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import * as Haptics from 'expo-haptics';

import { Colors, FontSize, FontWeight, Spacing } from '@/theme';
import { useStore } from '@/store';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/FormFields';
import type { Vendor } from '@/types';

type MessageFormat = Vendor['messageFormat'];

export default function AddVendorScreen() {
  const insets = useSafeAreaInsets();
  const { addVendor, updateSettings } = useStore();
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

  const handleSave = () => {
    if (!validate()) return;
    // addVendor returns void; we'll set default after via selector
    useStore.getState().addVendor({
      name: name.trim(),
      phone: phone.trim(),
      messageFormat: format,
    });
    // Set as default if first vendor
    const vendors = useStore.getState().vendors;
    if (vendors.length === 1) {
      updateSettings({ defaultVendorId: vendors[0].id });
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  const formats: { value: MessageFormat; label: string; desc: string }[] = [
    { value: 'grouped',  label: 'Grouped',  desc: 'Organised by category' },
    { value: 'simple',   label: 'Simple',   desc: 'Plain bullet list' },
    { value: 'numbered', label: 'Numbered', desc: 'Numbered list' },
  ];

  return (
    <View style={[styles.screen, { paddingTop: insets.top + Spacing.md }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Add store</Text>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="close" size={24} color={Colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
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

        <Text style={styles.formatLabel}>Message format</Text>
        <View style={styles.formatGrid}>
          {formats.map((f) => (
            <TouchableOpacity
              key={f.value}
              onPress={() => setFormat(f.value)}
              style={[styles.formatCard, format === f.value && styles.formatCardActive]}
            >
              <Text style={[styles.formatName, format === f.value && { color: Colors.primary }]}>
                {f.label}
              </Text>
              <Text style={styles.formatDesc}>{f.desc}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.base }]}>
        <Button label="Add store" onPress={handleSave} fullWidth size="lg" />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.surface },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing.base,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
  },
  title: { fontSize: FontSize.xl, fontWeight: FontWeight.bold, color: Colors.textPrimary },
  content: { padding: Spacing.base },
  formatLabel: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.textSecondary,
    marginBottom: Spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  formatGrid: { flexDirection: 'row', gap: Spacing.sm },
  formatCard: {
    flex: 1,
    padding: Spacing.sm,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: Colors.border,
    backgroundColor: Colors.surfaceSecondary,
    gap: 3,
  },
  formatCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primaryLight },
  formatName: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.textSecondary },
  formatDesc: { fontSize: FontSize.xs, color: Colors.textMuted },
  footer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
});
