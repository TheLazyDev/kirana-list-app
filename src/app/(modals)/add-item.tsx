import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { eq } from 'drizzle-orm';
import * as Haptics from 'expo-haptics';

import { type Category } from '@/theme';
import { db, orders, vendors } from '@/db';
import { orderRepository } from '@/db/repositories/order.repository';
import { useSettings } from '@/store';
import { getCurrentMonth, getCurrentYear, formatQty } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Field, UnitPicker, CategoryPicker } from '@/components/ui/FormFields';

export default function AddItemScreen() {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const { orderId, itemId } = useLocalSearchParams<{ orderId?: string; itemId?: string }>();

  const { data: orderRows = [] } = useLiveQuery(
    db.query.orders.findMany({
      where: { id: orderId ?? '' },
      with: { items: true },
    })
  );
  const order = orderRows[0];
  const existingItem = order?.items.find((i) => i.id === itemId);
  const isEdit = !!existingItem;

  // Quantity stored as a string while editing so the user can type freely.
  // Parsed to a float on save.
  const [name, setName] = useState('');
  const [quantityText, setQuantityText] = useState('1');
  const [unit, setUnit] = useState('kg');
  const [category, setCategory] = useState<Category>('Grains & Dal');
  const [note, setNote] = useState('');
  const [nameError, setNameError] = useState('');
  const [quantityError, setQuantityError] = useState('');

  useEffect(() => {
    if (existingItem) {
      setName(existingItem.name);
      setQuantityText(formatQty(existingItem.quantity));
      setUnit(existingItem.unit);
      setCategory(existingItem.category);
      setNote(existingItem.note ?? '');
    }
  }, [existingItem?.id]);

  // Fetch all vendors for the fallback case (no orderId passed)
  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );

  const handleQuantityChange = (text: string) => {
    // Allow digits and a single decimal point only
    const sanitised = text.replace(/[^0-9.]/g, '').replace(/(\..*)\./g, '$1');
    setQuantityText(sanitised);
    setQuantityError('');
  };

  const handleSave = async () => {
    let valid = true;

    if (!name.trim()) {
      setNameError('Item name is required');
      valid = false;
    }

    const parsed = parseFloat(quantityText);
    if (!quantityText.trim() || isNaN(parsed) || parsed <= 0) {
      setQuantityError('Enter a valid quantity greater than 0');
      valid = false;
    }

    if (!valid) return;

    // Round to 2 decimal places max
    const quantity = Math.round(parsed * 100) / 100;

    let targetOrderId = orderId;
    if (!targetOrderId) {
      const vendor = allVendors.find((v) => v.id === settings.defaultVendorId) ?? allVendors[0];
      if (!vendor) {
        Alert.alert('No store', 'Add a store in the Stores tab first.');
        return;
      }
      const draft = await orderRepository.createDraft(
        vendor.id, vendor.name, getCurrentMonth(), getCurrentYear()
      );
      targetOrderId = draft.id;
    }

    if (isEdit && itemId && targetOrderId) {
      await orderRepository.updateItem(targetOrderId, itemId, {
        name: name.trim(), quantity, unit, category,
        note: note.trim() || undefined,
      });
    } else if (targetOrderId) {
      await orderRepository.addItem(targetOrderId, {
        name: name.trim(), quantity, unit, category,
        note: note.trim() || undefined,
        lastQuantity: undefined,
      });
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[stylesheet.screen, { paddingTop: insets.top + 16 }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Header */}
      <View style={stylesheet.header}>
        <Text style={stylesheet.title}>{isEdit ? 'Edit item' : 'Add item'}</Text>
        <TouchableOpacity
          onPress={() => router.back()}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={24} color={theme.colors.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        style={stylesheet.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={stylesheet.content}
        keyboardShouldPersistTaps="handled"
      >
        <Field
          label="Item name"
          placeholder="e.g. Toor Dal, Rin Detergent"
          value={name}
          onChangeText={(t) => { setName(t); setNameError(''); }}
          error={nameError}
          autoFocus={!isEdit}
          autoCapitalize="words"
          returnKeyType="next"
        />

        {/* Quantity — plain text input, parsed on save */}
        <Field
          label="Quantity"
          placeholder="e.g. 1, 1.5, 0.25"
          value={quantityText}
          onChangeText={handleQuantityChange}
          error={quantityError}
          keyboardType="decimal-pad"
          returnKeyType="done"
        />

        <UnitPicker value={unit} onChange={setUnit} />
        <CategoryPicker value={category} onChange={setCategory} />

        <Field
          label="Note (optional)"
          placeholder="e.g. if packet is small then take two"
          value={note}
          onChangeText={setNote}
          autoCapitalize="sentences"
          returnKeyType="done"
        />
      </ScrollView>

      <View style={[stylesheet.footer, { paddingBottom: insets.bottom + 16 }]}>
        <Button
          label={isEdit ? 'Save changes' : 'Add to list'}
          onPress={handleSave}
          fullWidth
          size="lg"
        />
      </View>
    </KeyboardAvoidingView>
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
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  title: {
    fontSize: theme.fontSize.xl,
    fontWeight: theme.fontWeight.bold,
    color: theme.colors.textPrimary,
  },
  scroll: { flex: 1 },
  content: { padding: theme.spacing.base },
  footer: {
    backgroundColor: theme.colors.surface,
    paddingHorizontal: theme.spacing.base,
    paddingTop: theme.spacing.md,
    borderTopWidth: 1,
    borderTopColor: theme.colors.border,
  },
}));
