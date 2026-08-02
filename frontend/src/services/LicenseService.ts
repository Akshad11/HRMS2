import { apiClient } from '@/lib/api-client';

export interface LicensePlan {
  id: string;
  name: string;
  price: string;
  maxTenants: number;
  maxUsers: number;
  maxStorageGb: number;
  features: string[];
  activeTenants: number;
}

export class LicenseService {
  static async getPlans(): Promise<LicensePlan[]> {
    const response = await apiClient.get('/system/plans');
    return (response.data || []).map((p: any) => ({
      id: p.id,
      name: p.name,
      price: p.price || '$0/mo',
      maxTenants: p.maxTenants || 10,
      maxUsers: p.maxUsers || 100,
      maxStorageGb: p.maxStorageGb || 50,
      features: Array.isArray(p.features) ? p.features : [],
      activeTenants: p.activeTenants || p._count?.tenants || 0,
    }));
  }

  static async updatePlanLimits(id: string, updates: Partial<LicensePlan>): Promise<LicensePlan> {
    const response = await apiClient.put(`/system/plans/${id}`, updates);
    const p = response.data;
    return {
      id: p.id,
      name: p.name,
      price: p.price || '$0/mo',
      maxTenants: p.maxTenants || 10,
      maxUsers: p.maxUsers || 100,
      maxStorageGb: p.maxStorageGb || 50,
      features: Array.isArray(p.features) ? p.features : updates.features || [],
      activeTenants: p.activeTenants || 0,
    };
  }

  static async createCustomPlan(planData: Omit<LicensePlan, 'id' | 'activeTenants'>): Promise<LicensePlan> {
    const response = await apiClient.post('/system/plans', planData);
    const p = response.data;
    return {
      id: p.id,
      name: p.name,
      price: p.price || '$0/mo',
      maxTenants: p.maxTenants || 10,
      maxUsers: p.maxUsers || 100,
      maxStorageGb: p.maxStorageGb || 50,
      features: Array.isArray(p.features) ? p.features : planData.features || [],
      activeTenants: 0,
    };
  }
}
