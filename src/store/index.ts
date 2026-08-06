import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { mmkvStorage } from './storage';
import type { AppSettings } from '@/types';

// ─── Settings Store ───────────────────────────────────────────────────────────
// Zustand now only manages app settings — small, flat, perfect for MMKV.
// Orders and vendors live in SQLite via Drizzle (src/db/).

interface SettingsStore {
  settings: AppSettings;
  updateSettings: (changes: Partial<AppSettings>) => void;
}

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      settings: {
        reminderEnabled: false,
        reminderDay: 25,
        reminderHour: 10,
        defaultVendorId: undefined,
        onboardingDone: false,
      },
      updateSettings: (changes) =>
        set((s) => ({ settings: { ...s.settings, ...changes } })),
    }),
    {
      name: 'kiranaList-settings',
      storage: createJSONStorage(() => mmkvStorage),
    }
  )
);

export const useSettings = () => useSettingsStore((s) => s.settings);
