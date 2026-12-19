import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { PlatformSettings } from '../types/settings';
import { DEFAULT_SETTINGS } from './defaultSettings';
import { SettingsService } from '../services/SettingsService';

interface SettingsState {
  settings: PlatformSettings;
  isLoadingSettings: boolean;
  fetchSettings: () => Promise<void>;
  updateSettings: (updater: (prev: PlatformSettings) => PlatformSettings) => void;
  updateSettingGroup: <K extends keyof PlatformSettings>(
    group: K,
    updates: Partial<PlatformSettings[K]>
  ) => Promise<void>;
  resetSettings: () => Promise<void>;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set, get) => ({
      settings: DEFAULT_SETTINGS,
      isLoadingSettings: false,
      fetchSettings: async () => {
        const { user } = await import('@/stores/useUserStore').then((m) => m.useUserStore.getState());
        if (user && user.role !== 'super_admin') {
          return;
        }
        set({ isLoadingSettings: true });
        try {
          const remote = await SettingsService.getSettings();
          if (remote && remote.branding) {
            set({ settings: { ...DEFAULT_SETTINGS, ...remote } });
          }
        } catch (err) {
          console.error('Failed to sync settings from server:', err);
        } finally {
          set({ isLoadingSettings: false });
        }
      },
      updateSettings: (updater) => {
        const nextSettings = updater(get().settings);
        set({ settings: nextSettings });
        SettingsService.updateSettings(nextSettings).catch(console.error);
      },
      updateSettingGroup: async (group, updates) => {
        const current = get().settings;
        const nextGroup = {
          ...current[group],
          ...updates,
        };
        const nextSettings = {
          ...current,
          [group]: nextGroup,
        };
        set({ settings: nextSettings });
        try {
          await SettingsService.updateSettings(nextSettings);
        } catch (err) {
          console.error('Failed to sync updated group settings to server:', err);
        }
      },
      resetSettings: async () => {
        set({ settings: DEFAULT_SETTINGS });
        try {
          await SettingsService.updateSettings(DEFAULT_SETTINGS);
        } catch (err) {
          console.error('Failed to reset settings on server:', err);
        }
      },
    }),
    {
      name: 'rostryx-admin-settings',
      merge: (persistedState: any, currentState: SettingsState) => {
        const settings = {
          ...DEFAULT_SETTINGS,
          ...(persistedState?.settings || {}),
          branding: { ...DEFAULT_SETTINGS.branding, ...(persistedState?.settings?.branding || {}) },
          security: { ...DEFAULT_SETTINGS.security, ...(persistedState?.settings?.security || {}) },
          storage: { ...DEFAULT_SETTINGS.storage, ...(persistedState?.settings?.storage || {}) },
          monitoring: { ...DEFAULT_SETTINGS.monitoring, ...(persistedState?.settings?.monitoring || {}) },
          notifications: { ...DEFAULT_SETTINGS.notifications, ...(persistedState?.settings?.notifications || {}) },
          mail: { ...DEFAULT_SETTINGS.mail, ...(persistedState?.settings?.mail || {}) },
          licenseDefaults: { ...DEFAULT_SETTINGS.licenseDefaults, ...(persistedState?.settings?.licenseDefaults || {}) },
          localization: { ...DEFAULT_SETTINGS.localization, ...(persistedState?.settings?.localization || {}) },
          featureFlags: { ...DEFAULT_SETTINGS.featureFlags, ...(persistedState?.settings?.featureFlags || {}) },
        };
        return {
          ...currentState,
          ...persistedState,
          settings,
        };
      },
    }
  )
);
