import { apiClient } from '@/lib/api-client';

export interface Role {
  id: string;
  name: string;
  code: string;
  description?: string;
  tenantId: string | null;
  isTemplate?: boolean;
  permissions: string[];
  users?: number;
  type?: 'Default' | 'Custom' | 'Template';
}

export class RoleService {
  static async getRoles(): Promise<Role[]> {
    const response = await apiClient.get('/roles');
    return (response.data || []).map((r: any) => ({
      id: r.id,
      name: r.name,
      code: r.code,
      description: r.description,
      tenantId: r.tenantId,
      isTemplate: Boolean(r.isTemplate),
      permissions: r.permissions || r.rolePermissions?.map((rp: any) => rp.permission?.code) || [],
      users: r.userRoles?.length || 0,
      type: r.isTemplate ? 'Template' : r.code === 'super_admin' || r.code === 'admin' ? 'Default' : 'Custom',
    }));
  }

  static async createRole(roleData: Omit<Role, 'id' | 'users'>): Promise<Role> {
    const response = await apiClient.post('/roles', {
      name: roleData.name,
      code: roleData.code,
      description: roleData.description,
      tenantId: roleData.tenantId || undefined,
      isTemplate: roleData.isTemplate,
      permissions: roleData.permissions,
    });
    const r = response.data;
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      description: r.description,
      tenantId: r.tenantId,
      permissions: roleData.permissions || [],
      users: 0,
      type: 'Custom',
    };
  }

  static async updateRole(id: string, updates: Partial<Role>): Promise<Role> {
    const response = await apiClient.put(`/roles/${id}`, {
      name: updates.name,
      description: updates.description,
      permissions: updates.permissions,
    });
    const r = response.data;
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      description: r.description,
      tenantId: r.tenantId,
      permissions: updates.permissions || [],
    };
  }

  static async deleteRole(id: string): Promise<boolean> {
    await apiClient.delete(`/roles/${id}`);
    return true;
  }

  static async cloneRole(id: string, newName: string, code: string, tenantId: string): Promise<Role> {
    const response = await apiClient.post(`/roles/${id}/clone`, {
      name: newName,
      code,
      tenantId,
    });
    const r = response.data;
    return {
      id: r.id,
      name: r.name,
      code: r.code,
      description: r.description,
      tenantId: r.tenantId,
      permissions: r.permissions || r.rolePermissions?.map((rp: any) => rp.permission?.code) || [],
      users: 0,
      type: 'Custom',
    };
  }
}
