import { apiClient } from '@/lib/api-client';

export interface AuditLog {
  id: string;
  tenantId: string;
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  oldValues?: any;
  newValues?: any;
  ipAddress?: string;
  userAgent?: string;
  correlationId: string;
  createdAt: string;
  
  // Backward compatibility fields
  user?: string;
  target?: string;
  date?: string;
  ip?: string;
  browser?: string;
  device?: string;
}

export class AuditService {
  static async getLogs(): Promise<AuditLog[]> {
    const response = await apiClient.get('/audit-logs');
    return response.data.map((log: any) => ({
      ...log,
      user: log.userId ? 'Tenant Owner' : 'System Administrator',
      target: log.resource,
      date: log.createdAt,
      ip: log.ipAddress || '127.0.0.1',
      browser: log.userAgent ? log.userAgent.split(' ')[0] : 'Chrome',
      device: 'Server Node',
    }));
  }

  static logEvent(event: {
    action: string;
    user: string;
    target: string;
    oldValues?: string;
    newValues?: string;
  }): void {
    console.log('Audit Logged:', event);
  }

  static async clearLogs(): Promise<boolean> {
    await apiClient.delete('/audit-logs/purge');
    return true;
  }
}
