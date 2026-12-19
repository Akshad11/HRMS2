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
    const response = await apiClient.post('/system/backups', { type });
    return response.data;
  }

  static async downloadBackup(id: string, fileName: string): Promise<void> {
    const response = await apiClient.get(`/system/backups/${id}/download`, {
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([response.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', fileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  }

  static async deleteBackup(id: string): Promise<boolean> {
    await apiClient.delete(`/system/backups/${id}`);
    return true;
  }
}
