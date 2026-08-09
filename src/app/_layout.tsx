import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import * as Notifications from 'expo-notifications';
import { View, Text, StyleSheet as RNStyleSheet } from 'react-native';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { db } from '@/db';
import migrations from '@/db/migrations/migrations';
import { useSettings } from '@/store';
import { setupNotificationChannel, syncReminder } from '@/utils/notifications';

SplashScreen.preventAutoHideAsync();

// Required for notifications to be presented while the app is in the foreground.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

function MigrationGate({ children }: { children: React.ReactNode }) {
  const { success, error } = useMigrations(db, migrations);

  useEffect(() => {
    if (success) SplashScreen.hideAsync();
  }, [success]);

  if (error) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorTitle}>Migration failed</Text>
        <Text style={styles.errorMessage}>{error.message}</Text>
      </View>
    );
  }

  if (!success) return null;

  return <>{children}</>;
}

export default function RootLayout() {
  const settings = useSettings();

  // Set up the Android notification channel once, then keep the scheduled
  // reminder in sync with the persisted settings.
  useEffect(() => {
    setupNotificationChannel();
  }, []);

  useEffect(() => {
    syncReminder(settings);
  }, [settings.reminderEnabled, settings.reminderDay, settings.reminderHour]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        {/* dark content — matches dark theme bg */}
        <StatusBar style="light" />
        <MigrationGate>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen
              name="(modals)/add-item"
              options={{
                presentation: 'formSheet',
                sheetAllowedDetents: [0.75, 1],
                sheetGrabberVisible: true,
                sheetCornerRadius: 24,
              }}
            />
            <Stack.Screen
              name="(modals)/add-vendor"
              options={{
                presentation: 'formSheet',
                sheetAllowedDetents: [0.6, 1],
                sheetGrabberVisible: true,
                sheetCornerRadius: 24,
              }}
            />
            <Stack.Screen
              name="(modals)/order-detail"
              options={{
                presentation: 'card',
                animation: 'slide_from_right',
              }}
            />
          </Stack>
        </MigrationGate>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

// Plain RN StyleSheet for error state — shown before Unistyles initialises
const styles = RNStyleSheet.create({
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#2D0808',
  },
  errorTitle: { fontSize: 18, fontWeight: '600', color: '#F87171', marginBottom: 8 },
  errorMessage: { fontSize: 14, color: '#FCA5A5', textAlign: 'center' },
});
