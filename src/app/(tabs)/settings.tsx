import React from 'react';
import { View, Text, Switch, TouchableOpacity, ScrollView, Alert, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useLiveQuery } from 'drizzle-orm/expo-sqlite';
import { db, vendors } from '@/db';
import { useSettings, useSettingsStore } from '@/store';
import { requestNotificationPermission } from '@/utils/notifications';

function SectionTitle({ title }: { title: string }) {
  return <Text style={stylesheet.sectionTitle}>{title}</Text>;
}

function SettingRow({
  icon, label, sub, right, onPress, last,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  sub?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const { theme } = useUnistyles();
  const Inner = (
    <View style={[stylesheet.row, !last && stylesheet.rowBorder]}>
      <View style={stylesheet.rowIcon}>
        <Ionicons name={icon} size={18} color={theme.colors.primary} />
      </View>
      <View style={stylesheet.rowText}>
        <Text style={stylesheet.rowLabel}>{label}</Text>
        {sub ? <Text style={stylesheet.rowSub}>{sub}</Text> : null}
      </View>
      {right ?? (onPress ? <Ionicons name="chevron-forward" size={16} color={theme.colors.textFaint} /> : null)}
    </View>
  );
  if (onPress) return <TouchableOpacity activeOpacity={0.6} onPress={onPress}>{Inner}</TouchableOpacity>;
  return Inner;
}

export default function SettingsScreen() {
  const { theme } = useUnistyles();
  const insets = useSafeAreaInsets();
  const settings = useSettings();
  const { updateSettings } = useSettingsStore();

  const { data: allVendors = [] } = useLiveQuery(
    db.select().from(vendors).orderBy(vendors.createdAt)
  );

  const maxDay = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();

  const adjustDay = (delta: number) => {
    const next = Math.min(maxDay, Math.max(1, settings.reminderDay + delta));
    updateSettings({ reminderDay: next });
  };

  const adjustHour = (delta: number) => {
    const next = Math.min(21, Math.max(7, settings.reminderHour + delta));
    updateSettings({ reminderHour: next });
  };

  const hourLabel = (h: number) => {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h;
    return `${h12}:00 ${suffix}`;
  };

  const toggleReminder = async (v: boolean) => {
    if (!v) {
      updateSettings({ reminderEnabled: false });
      return;
    }
    const granted = await requestNotificationPermission();
    if (!granted) {
      Alert.alert(
        'Notifications blocked',
        'Enable notifications for KiranaList in Settings to receive monthly reminders.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }
    updateSettings({ reminderEnabled: true });
  };

  return (
    <ScrollView
      style={[stylesheet.screen, { paddingTop: insets.top }]}
      contentContainerStyle={{ paddingBottom: insets.bottom + 80 }}
    >
      <View style={stylesheet.header}>
        <Text style={stylesheet.headerTitle}>Settings</Text>
      </View>

      <SectionTitle title="Monthly reminder" />
      <View style={stylesheet.card}>
        <SettingRow
          icon="notifications-outline"
          label="Enable reminder"
          sub="Get reminded to prepare your list"
          right={
            <Switch
              value={settings.reminderEnabled}
              onValueChange={toggleReminder}
              trackColor={{ false: theme.colors.border, true: theme.colors.primaryMuted }}
              thumbColor={settings.reminderEnabled ? theme.colors.primary : theme.colors.textFaint}
            />
          }
        />
        {settings.reminderEnabled && (
          <>
            <SettingRow
              icon="calendar-outline"
              label="Remind on day"
              sub={`Day of the month (max ${maxDay})`}
              right={
                <View style={stylesheet.stepper}>
                  <TouchableOpacity onPress={() => adjustDay(-1)} style={stylesheet.stepBtn}>
                    <Ionicons name="remove" size={18} color={theme.colors.primary} />
                  </TouchableOpacity>
                  <Text style={stylesheet.stepValue}>{settings.reminderDay}</Text>
                  <TouchableOpacity onPress={() => adjustDay(1)} style={stylesheet.stepBtn}>
                    <Ionicons name="add" size={18} color={theme.colors.primary} />
                  </TouchableOpacity>
                </View>
              }
            />
            <SettingRow
              icon="time-outline"
              label="Reminder time"
              right={
                <View style={stylesheet.stepper}>
                  <TouchableOpacity onPress={() => adjustHour(-1)} style={stylesheet.stepBtn}>
                    <Ionicons name="remove" size={18} color={theme.colors.primary} />
                  </TouchableOpacity>
                  <Text style={[stylesheet.stepValue, { minWidth: 64 }]}>{hourLabel(settings.reminderHour)}</Text>
                  <TouchableOpacity onPress={() => adjustHour(1)} style={stylesheet.stepBtn}>
                    <Ionicons name="add" size={18} color={theme.colors.primary} />
                  </TouchableOpacity>
                </View>
              }
              last
            />
          </>
        )}
      </View>

      <SectionTitle title="Default store" />
      <View style={stylesheet.card}>
        {allVendors.length === 0 ? (
          <SettingRow icon="storefront-outline" label="No stores added" sub="Add a store in the Stores tab" last />
        ) : (
          allVendors.map((v, i) => (
            <SettingRow
              key={v.id}
              icon={settings.defaultVendorId === v.id ? 'star' : 'star-outline'}
              label={v.name}
              sub={v.phone}
              onPress={() => updateSettings({ defaultVendorId: v.id })}
              right={settings.defaultVendorId === v.id
                ? <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                : null
              }
              last={i === allVendors.length - 1}
            />
          ))
        )}
      </View>

      {/* <SectionTitle title="Premium — coming soon" />
      <View style={[stylesheet.card, stylesheet.premiumCard]}>
        <View style={stylesheet.premiumHeader}>
          <Ionicons name="sparkles" size={20} color={theme.colors.accent} />
          <Text style={stylesheet.premiumTitle}>KiranaList Pro</Text>
        </View>
        {[
          'Smart quantity suggestions from your history',
          'Price per item + monthly spend tracking',
          'Multiple list templates (festive, wedding, hostel)',
          'PDF / Excel export',
          'Spending trends chart (12-month view)',
          'Google Drive backup',
          'WhatsApp delivery confirmation',
        ].map((feat, i) => (
          <View key={i} style={stylesheet.premiumRow}>
            <Ionicons name="checkmark-circle" size={16} color={theme.colors.accent} />
            <Text style={stylesheet.premiumFeat}>{feat}</Text>
          </View>
        ))}
      </View> */}

      <SectionTitle title="App" />
      <View style={stylesheet.card}>
        <SettingRow icon="information-circle-outline" label="Version" sub="1.0.0 — open source, MIT" last />
      </View>
    </ScrollView>
  );
}

const stylesheet = StyleSheet.create((theme) => ({
  screen: { flex: 1, backgroundColor: theme.colors.bg },
  header: { paddingHorizontal: theme.spacing.base, paddingTop: theme.spacing.md, paddingBottom: theme.spacing.base },
  headerTitle: { fontSize: theme.fontSize['2xl'], fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  sectionTitle: {
    fontSize: theme.fontSize.xs,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textFaint,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: theme.spacing.base,
    marginTop: theme.spacing.lg,
    marginBottom: theme.spacing.xs,
  },
  card: {
    marginHorizontal: theme.spacing.base,
    backgroundColor: theme.colors.surface,
    borderRadius: theme.radius.lg,
    overflow: 'hidden',
    ...theme.shadow.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing.base,
    paddingVertical: theme.spacing.md,
    gap: theme.spacing.md,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
  },
  rowIcon: {
    width: 34,
    height: 34,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: { flex: 1 },
  rowLabel: { fontSize: theme.fontSize.base, fontWeight: theme.fontWeight.medium, color: theme.colors.textPrimary },
  rowSub: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, marginTop: 2 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  stepBtn: {
    width: 30,
    height: 30,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontSize: theme.fontSize.base,
    fontWeight: theme.fontWeight.semibold,
    color: theme.colors.textPrimary,
    textAlign: 'center',
    minWidth: 28,
  },
  premiumCard: {
    borderWidth: 1.5,
    borderColor: theme.colors.accent,
    backgroundColor: theme.colors.accentLight,
    padding: theme.spacing.base,
    gap: theme.spacing.sm,
  },
  premiumHeader: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.xs },
  premiumTitle: { fontSize: theme.fontSize.base, fontWeight: theme.fontWeight.bold, color: theme.colors.textPrimary },
  premiumRow: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.sm },
  premiumFeat: { fontSize: theme.fontSize.sm, color: theme.colors.textSecondary, flex: 1, lineHeight: 20 },
}));
