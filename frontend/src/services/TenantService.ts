import { apiClient } from '@/lib/api-client';

export interface TenantUserRaw {
  id: string;
  email: string;
  isActive: boolean;
  createdAt: string;
  userRoles?: Array<{
    role: {
      name: string;
      code: string;
    };
  }>;
}

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  domain?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  plan?: string;
  maxUsers?: number;
  maxStorageGb?: number;
  usersData?: TenantUserRaw[];
  _count?: {
    users?: number;
    roles?: number;
    auditLogs?: number;
  };
  // backward-compatible / computed fields
  created?: string;
  subdomain?: string;
  status?: 'Active' | 'Trial' | 'Suspended';
  storageLimitGb?: number;
  storageUsedGb?: number;
  storage?: string;
  users?: number;
  adminCount?: number;
  employeeCount?: number;
  companyEmail?: string;
  licenseExpiry?: string;
}

export class TenantService {
  static async getTenants(): Promise<Tenant[]> {
    const response = await apiClient.get('/tenants');
    return (response.data || []).map((t: any) => ({
      ...t,
      plan: t.plan || 'Enterprise',
      maxUsers: t.maxUsers || 100,
      maxStorageGb: t.maxStorageGb || 50,
      created: new Date(t.createdAt).toISOString().split('T')[0],
      users: t._count?.users ?? t.users?.length ?? 0,
      storageUsedGb: t.storageUsedGb ?? 2.4,
      storage: `${t.storageUsedGb ?? 2.4} GB`,
    }));
  }

  static async getTenant(id: string): Promise<Tenant | null> {
    const response = await apiClient.get(`/tenants/${id}`);
    const data = response.data;
    const usersList: TenantUserRaw[] = data.users || [];

    // Count ALL created users (including Admins & Employees)
    const totalUsersCount = data._count?.users ?? usersList.length ?? 0;

    // Count Admins vs Employees
    let adminCount = 0;
    let employeeCount = 0;
    usersList.forEach((u) => {
      const isUserAdmin = u.userRoles?.some((ur) => ur.role?.code === 'admin' || ur.role?.code === 'super_admin');
      if (isUserAdmin) {
        adminCount++;
      } else {
        employeeCount++;
      }
    });

    return {
      ...data,
      plan: data.plan || 'Enterprise',
      maxUsers: data.maxUsers || 100,
      maxStorageGb: data.maxStorageGb || 50,
      created: new Date(data.createdAt).toISOString().split('T')[0],
      users: totalUsersCount,
      adminCount,
      employeeCount,
      usersData: usersList,
      storageUsedGb: data.storageUsedGb ?? 2.4,
      storage: `${data.storageUsedGb ?? 2.4} GB`,
    };
  }

  static async createTenant(tenantData: Omit<Tenant, 'id' | 'created' | 'storageUsedGb' | 'storage' | 'createdAt'>): Promise<Tenant> {
    const response = await apiClient.post('/tenants', tenantData);
    return response.data;
  }

  static async updateTenant(id: string, updates: Partial<Tenant>): Promise<Tenant> {
    const response = await apiClient.put(`/tenants/${id}`, updates);
    return response.data;
  }

  static async createTenantAdmin(tenantId: string, adminData: { email: string; password?: string }): Promise<any> {
    const response = await apiClient.post(`/tenants/${tenantId}/admin`, adminData);
    return response.data;
  }

  static async resetTenantAdminPassword(
    tenantId: string,
    data: { userId?: string; email?: string; password?: string }
  ): Promise<{ success: boolean; message: string; email: string; userId?: string; temporaryPassword?: string }> {
    const response = await apiClient.post(`/tenants/${tenantId}/reset-admin-password`, data);
    return response.data;
  }

  static async impersonateTenant(id: string): Promise<{
    accessToken: string;
    refreshToken: string;
    tenant: { id: string; name: string; slug: string };
    adminEmail: string;
    impersonatedBy: string;
  }> {
    const response = await apiClient.post(`/tenants/${id}/impersonate`);
    return response.data;
  }

  static async deleteTenant(id: string): Promise<boolean> {
    await apiClient.delete(`/tenants/${id}`);
    return true;
  }
}
