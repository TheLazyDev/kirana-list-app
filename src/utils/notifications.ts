import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { AppSettings } from '@/types';

// Stable identifier so we can cancel the previous schedule before re-scheduling,
// without wiping unrelated notifications.
const REMINDER_ID = 'kirana-monthly-reminder';
const CHANNEL_ID = 'kirana-reminders';

// Android 8+ requires a notification channel before any notification will show.
// Safe to call repeatedly — setNotificationChannelAsync is idempotent.
export async function setupNotificationChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Monthly reminders',
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    lightColor: '#34D399',
  });
}

// Returns true if the OS has granted notification permission.
// On Android, requestPermissionsAsync is a no-op if already granted.
export async function requestNotificationPermission(): Promise<boolean> {
  const { status: existing } = await Notifications.getPermissionsAsync();
  if (existing === 'granted') return true;
  const { status } = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: true, allowSound: true },
  });
  return status === 'granted';
}

// Single source of truth for what gets scheduled. Call this whenever the
// reminder settings change (or on app launch). Cancels the previous schedule
// first, then schedules fresh if enabled.
export async function syncReminder(settings: AppSettings): Promise<void> {
  // Always cancel the existing schedule so we never end up with duplicates.
  await Notifications.cancelScheduledNotificationAsync(REMINDER_ID).catch(() => {});

  if (!settings.reminderEnabled) return;

  const { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') return;

  await Notifications.scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: {
      title: 'Kirana list reminder',
      body: 'Time to prepare your monthly kirana list.',
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
      day: settings.reminderDay,
      hour: settings.reminderHour,
      minute: 0,
      channelId: Platform.OS === 'android' ? CHANNEL_ID : undefined,
    },
  });
}
