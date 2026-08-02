import { apiClient } from '@/lib/api-client';
import { PlatformSettings } from '../types/settings';

export class SettingsService {
  static async getSettings(): Promise<PlatformSettings> {
    const response = await apiClient.get('/system/settings');
    return response.data;
  }

  static async updateSettings(settings: Partial<PlatformSettings>): Promise<PlatformSettings> {
    const response = await apiClient.put('/system/settings', settings);
    return response.data;
  }
}
