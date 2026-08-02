import { apiClient } from '@/lib/api-client';

export interface SystemBackup {
  id: string;
  fileName: string;
  size: string;
  type: string;
  status: string;
  createdAt: string;
}

export class BackupService {
  static async getBackups(): Promise<SystemBackup[]> {
    const response = await apiClient.get('/system/backups');
    return response.data;
  }

  static async triggerBackup(type: string = 'Manual'): Promise<SystemBackup> {
    const response = await apiClient.post('/system/backups');
    return response.data;
  }

  static async deleteBackup(id: string): Promise<boolean> {
    await apiClient.delete(`/system/backups/${id}`);
    return true;
  }
}
