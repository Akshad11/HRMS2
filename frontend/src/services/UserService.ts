import { apiClient } from '@/lib/api-client';

export interface SuperAdminUser {
  id: string;
  email: string;
  isActive: boolean;
  isRootSeed: boolean;
  customPermissions?: string[] | null;
  createdAt: string;
}

export class UserService {
  static async getProfile() {
    const response = await apiClient.get('/auth/me');
    return response.data;
  }

  static async listSuperAdmins(): Promise<SuperAdminUser[]> {
    const response = await apiClient.get('/users/super-admins');
    return response.data || [];
  }

  static async createSuperAdmin(data: {
    email: string;
    password: string;
    customPermissions?: string[];
  }): Promise<SuperAdminUser> {
    const response = await apiClient.post('/users/super-admins', data);
    return response.data;
  }

  static async updateUserStatus(id: string, isActive: boolean): Promise<SuperAdminUser> {
    const response = await apiClient.patch(`/users/${id}/status`, { isActive });
    return response.data;
  }

  static async listTenantUsers(tenantId: string): Promise<any[]> {
    const response = await apiClient.get(`/users/tenant/${tenantId}`);
    return response.data || [];
  }

  static async updateUserPermissions(id: string, permissions: string[]): Promise<any> {
    const response = await apiClient.put(`/users/${id}/permissions`, { permissions });
    return response.data;
  }
}
