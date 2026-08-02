import { apiClient } from '@/lib/api-client';

export interface Permission {
  id: string;
  name: string;
  code: string;
  description?: string;
  createdAt: string;
}

export class PermissionService {
  static async getPermissions(): Promise<Permission[]> {
    const response = await apiClient.get('/permissions');
    return response.data;
  }
}
