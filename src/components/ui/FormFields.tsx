import React, { useState } from 'react';
import {
  View, Text, TextInput as RNTextInput,
  TouchableOpacity, ScrollView, TextInputProps, ViewStyle,
} from 'react-native';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { CATEGORIES, CATEGORY_META, UNITS, type Category } from '@/theme';

// ─── Labelled TextInput ───────────────────────────────────────────────────────
interface FieldProps extends TextInputProps {
  label: string;
  error?: string;
  containerStyle?: ViewStyle;
}

export function Field({ label, error, containerStyle, ...props }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const { theme } = useUnistyles();

  return (
    <View style={[fieldStylesheet.container, containerStyle]}>
      <Text style={fieldStylesheet.label}>{label}</Text>
      <RNTextInput
        style={[
          fieldStylesheet.input,
          focused && fieldStylesheet.inputFocused,
          error ? fieldStylesheet.inputError : null,
        ]}
        placeholderTextColor={theme.colors.textFaint}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        {...props}
      />
      {error ? <Text style={fieldStylesheet.error}>{error}</Text> : null}
    </View>
  );
}

const fieldStylesheet = StyleSheet.create((theme) => ({
  container: { marginBottom: theme.spacing.base },
  label: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  input: {
    height: 48,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSecondary,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.textPrimary,
  },
  inputFocused: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceElevated,
  },
  inputError: { borderColor: theme.colors.danger },
  error: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.danger,
    marginTop: theme.spacing.xs,
  },
}));

// ─── Unit Pill Picker ─────────────────────────────────────────────────────────
// Shows preset units as pills. If the current value isn't in the preset list,
// or the user taps "Custom", a text input is revealed for free-form entry.

const CUSTOM_SENTINEL = '__custom__';

export function UnitPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (unit: string) => void;
}) {
  const { theme } = useUnistyles();
  const isCustom = !UNITS.includes(value);
  const [showCustom, setShowCustom] = useState(isCustom);
  const [customValue, setCustomValue] = useState(isCustom ? value : '');

  const handlePresetSelect = (u: string) => {
    setShowCustom(false);
    onChange(u);
  };

  const handleCustomToggle = () => {
    setShowCustom(true);
    // Don't clear the custom value if already typing one
  };

  const handleCustomChange = (text: string) => {
    setCustomValue(text);
    if (text.trim()) onChange(text.trim());
  };

  return (
    <View style={unitStylesheet.container}>
      <Text style={unitStylesheet.label}>Unit</Text>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={unitStylesheet.row}
        keyboardShouldPersistTaps="handled"
      >
        {UNITS.map((u) => (
          <TouchableOpacity
            key={u}
            onPress={() => handlePresetSelect(u)}
            style={[unitStylesheet.pill, !showCustom && value === u && unitStylesheet.pillActive]}
          >
            <Text style={[unitStylesheet.pillText, !showCustom && value === u && unitStylesheet.pillTextActive]}>
              {u}
            </Text>
          </TouchableOpacity>
        ))}
        {/* Custom pill — always shown at the end */}
        <TouchableOpacity
          onPress={handleCustomToggle}
          style={[unitStylesheet.pill, showCustom && unitStylesheet.pillActive]}
        >
          <Ionicons
            name="pencil-outline"
            size={12}
            color={showCustom ? theme.colors.primary : theme.colors.textSecondary}
            style={{ marginRight: 4 }}
          />
          <Text style={[unitStylesheet.pillText, showCustom && unitStylesheet.pillTextActive]}>
            Custom
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* Custom unit text input — shown when Custom is active */}
      {showCustom && (
        <RNTextInput
          style={[unitStylesheet.customInput, customValue.trim() && unitStylesheet.customInputFilled]}
          placeholder="e.g. lts, pcs, bundle, strip..."
          placeholderTextColor={theme.colors.textFaint}
          value={customValue}
          onChangeText={handleCustomChange}
          autoFocus
          autoCapitalize="none"
          returnKeyType="done"
        />
      )}
    </View>
  );
}

const unitStylesheet = StyleSheet.create((theme) => ({
  container: { marginBottom: theme.spacing.base },
  label: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.xs,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  row: { gap: theme.spacing.xs, paddingVertical: theme.spacing.xs },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.md,
    paddingVertical: theme.spacing.xs,
    borderRadius: theme.radius.full,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSecondary,
  },
  pillActive: {
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.primaryLight,
  },
  pillText: {
    fontSize: theme.fontSize.sm,
    color: theme.colors.textSecondary,
  },
  pillTextActive: {
    color: theme.colors.primary,
    fontWeight: theme.fontWeight.semibold,
  },
  customInput: {
    marginTop: theme.spacing.sm,
    height: 44,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.primary,
    backgroundColor: theme.colors.surfaceSecondary,
    paddingHorizontal: theme.spacing.md,
    fontSize: theme.fontSize.base,
    color: theme.colors.textPrimary,
  },
  customInputFilled: {
    backgroundColor: theme.colors.primaryLight,
  },
}));

// ─── Category Picker ──────────────────────────────────────────────────────────
export function CategoryPicker({
  value,
  onChange,
}: {
  value: Category;
  onChange: (cat: Category) => void;
}) {
  return (
    <View style={catStylesheet.container}>
      <Text style={catStylesheet.label}>Category</Text>
      <View style={catStylesheet.grid}>
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const active = value === cat;
          return (
            <TouchableOpacity
              key={cat}
              onPress={() => onChange(cat)}
              style={[
                catStylesheet.card,
                active && {
                  backgroundColor: meta.bg,
                  borderColor: meta.color,
                },
              ]}
            >
              <Text style={catStylesheet.cardLabel}>{meta.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const catStylesheet = StyleSheet.create((theme) => ({
  container: { marginBottom: theme.spacing.base },
  label: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textSecondary,
    marginBottom: theme.spacing.sm,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing.sm,
  },
  card: {
    width: '30%',
    paddingVertical: theme.spacing.sm,
    paddingHorizontal: theme.spacing.xs,
    borderRadius: theme.radius.md,
    borderWidth: 1.5,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.surfaceSecondary,
    alignItems: 'center',
  },
  cardLabel: {
    fontSize: theme.fontSize.xs,
    color: theme.colors.textSecondary,
    fontWeight: theme.fontWeight.medium,
    textAlign: 'center',
  },
}));
