import { Injectable } from '@nestjs/common';
import { AuditRepository } from './audit.repository';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class AuditService {
  constructor(
    private readonly auditRepo: AuditRepository,
    private readonly db: DatabaseService,
  ) {}

  async log(params: {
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
  }): Promise<void> {
    await this.auditRepo.create(params);
  }

  async findAll() {
    return this.auditRepo.findAll({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findByTenant(tenantId: string) {
    return this.db.auditLog.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findSuperAdminLogs(userId?: string) {
    const superAdmins = await this.db.user.findMany({
      where: {
        userRoles: { some: { role: { code: 'super_admin' } } },
      },
      select: { id: true, email: true, isRootSeed: true },
    });

    const superAdminIds = superAdmins.map((u) => u.id);
    const emailMap = new Map(superAdmins.map((u) => [u.id, u.email]));

    const logs = await this.db.auditLog.findMany({
      where: {
        userId: userId ? userId : { in: superAdminIds },
      },
      orderBy: { createdAt: 'desc' },
      take: 300,
    });

    return logs.map((log) => ({
      ...log,
      actorEmail: (log.userId && emailMap.get(log.userId)) || 'System',
    }));
  }

  async purge() {
    return this.db.auditLog.deleteMany({});
  }
}
