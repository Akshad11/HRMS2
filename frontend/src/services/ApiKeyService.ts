import { apiClient } from '@/lib/api-client';

export interface ApiKey {
  id: string;
  name: string;
  secretMask: string;
  scopes: string[];
  status: 'Active' | 'Revoked';
  createdAt: string;
  rawKey?: string;
}

export class ApiKeyService {
  static async getKeys(): Promise<ApiKey[]> {
    const response = await apiClient.get('/system/api-keys');
    return response.data;
  }

  static async createKey(name: string, scopes: string[]): Promise<ApiKey> {
    const response = await apiClient.post('/system/api-keys', { name, scopes });
    return response.data;
  }

  static async revokeKey(id: string): Promise<void> {
    await apiClient.delete(`/system/api-keys/${id}`);
  }
}
