import { Injectable, ForbiddenException, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class BackupService {
  constructor(private readonly db: DatabaseService) {}

  async exportTenantData(tenantId: string, adminUserId: string) {
    if (!tenantId) throw new BadRequestException('Tenant context missing');

    const [
      tenant,
      departments,
      designations,
      branches,
      employees,
      attendances,
      leaveRequests,
      timesheets,
      assets,
      shifts,
      holidays,
    ] = await Promise.all([
      this.db.tenant.findUnique({ where: { id: tenantId } }),
      this.db.department.findMany({ where: { tenantId } }),
      this.db.designation.findMany({ where: { tenantId } }),
      this.db.branch.findMany({ where: { tenantId } }),
      this.db.employee.findMany({ where: { tenantId } }),
      this.db.attendance.findMany({ where: { tenantId } }),
      this.db.leaveRequest.findMany({ where: { tenantId } }),
      this.db.timesheet.findMany({ where: { tenantId } }),
      this.db.asset.findMany({ where: { tenantId } }),
      this.db.shift.findMany({ where: { tenantId } }),
      this.db.holiday.findMany({ where: { tenantId } }),
    ]);

    const backupPayload = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      tenantId,
      tenantName: tenant?.name || 'Unknown',
      data: {
        departments,
        designations,
        branches,
        shifts,
        holidays,
        employees,
        attendances,
        leaveRequests,
        timesheets,
        assets,
      },
    };

    // Log Audit Event
    try {
      await (this.db.auditLog as any).create({
        data: {
          tenantId,
          userId: adminUserId,
          action: 'TENANT_BACKUP_EXPORT',
          resource: 'Tenant',
          resourceId: tenantId,
          correlationId: `backup-${Date.now()}`,
          newValues: { exportedAt: backupPayload.exportedAt },
        },
      });
    } catch (e) {
      // Audit log non-blocking fallback
    }

    return backupPayload;
  }

  async restoreTenantData(tenantId: string, adminUserId: string, backupFileJson: any, confirmPassword?: string) {
    if (!tenantId) throw new BadRequestException('Tenant context missing');

    // 1. Re-verify Tenant Admin password if provided
    if (confirmPassword) {
      const adminUser = await this.db.user.findUnique({ where: { id: adminUserId } });
      if (!adminUser) throw new UnauthorizedException('Admin user record not found');
      const isPasswordValid = await bcrypt.compare(confirmPassword, adminUser.passwordHash);
      if (!isPasswordValid) throw new ForbiddenException('Invalid password confirmation. Restore aborted.');
    }

    // 2. Validate Snapshot Metadata
    if (!backupFileJson || typeof backupFileJson !== 'object') {
      throw new BadRequestException('Invalid backup JSON payload.');
    }

    if (backupFileJson.tenantId && backupFileJson.tenantId !== tenantId) {
      throw new BadRequestException('Backup snapshot tenant ID does not match current tenant context.');
    }

    const data = backupFileJson.data || backupFileJson;
    const {
      departments = [],
      designations = [],
      branches = [],
      shifts = [],
      holidays = [],
      employees = [],
      attendances = [],
      leaveRequests = [],
      timesheets = [],
      assets = [],
    } = data;

    // 3. Execute database operations safely
    try {
      // Purge existing transactional data for this tenant
      await (this.db as any).attendance.deleteMany({ where: { tenantId } });
      await (this.db as any).leaveRequest.deleteMany({ where: { tenantId } });
      await (this.db as any).timesheet.deleteMany({ where: { tenantId } });
      await (this.db as any).asset.deleteMany({ where: { tenantId } });

      // Restore core metadata & entities
      if (departments.length) {
        await (this.db as any).department.createMany({ data: departments.map((d: any) => ({ ...d, tenantId })), skipDuplicates: true });
      }
      if (designations.length) {
        await (this.db as any).designation.createMany({ data: designations.map((d: any) => ({ ...d, tenantId })), skipDuplicates: true });
      }
      if (branches.length) {
        await (this.db as any).branch.createMany({ data: branches.map((b: any) => ({ ...b, tenantId })), skipDuplicates: true });
      }
      if (shifts.length) {
        await (this.db as any).shift.createMany({ data: shifts.map((s: any) => ({ ...s, tenantId })), skipDuplicates: true });
      }
      if (holidays.length) {
        await (this.db as any).holiday.createMany({ data: holidays.map((h: any) => ({ ...h, tenantId })), skipDuplicates: true });
      }
      if (employees.length) {
        await (this.db as any).employee.createMany({ data: employees.map((e: any) => ({ ...e, tenantId })), skipDuplicates: true });
      }

      // Restore transactional logs
      if (attendances.length) {
        await (this.db as any).attendance.createMany({ data: attendances.map((a: any) => ({ ...a, tenantId })), skipDuplicates: true });
      }
      if (leaveRequests.length) {
        await (this.db as any).leaveRequest.createMany({ data: leaveRequests.map((l: any) => ({ ...l, tenantId })), skipDuplicates: true });
      }
      if (timesheets.length) {
        await (this.db as any).timesheet.createMany({ data: timesheets.map((t: any) => ({ ...t, tenantId })), skipDuplicates: true });
      }
      if (assets.length) {
        await (this.db as any).asset.createMany({ data: assets.map((ast: any) => ({ ...ast, tenantId })), skipDuplicates: true });
      }
    } catch (err: any) {
      throw new BadRequestException(`Restore failed: ${err.message || err}`);
    }

    // Log Audit Event
    try {
      await (this.db.auditLog as any).create({
        data: {
          tenantId,
          userId: adminUserId,
          action: 'TENANT_BACKUP_RESTORE',
          resource: 'Tenant',
          resourceId: tenantId,
          correlationId: `restore-${Date.now()}`,
          newValues: { restoredAt: new Date().toISOString() },
        },
      });
    } catch (e) {
      // Audit log non-blocking fallback
    }

    return { success: true, message: 'Tenant data successfully restored.' };
  }

  async getBackupHistory(tenantId: string) {
    if (!tenantId) return [];

    try {
      return await this.db.auditLog.findMany({
        where: {
          tenantId,
          action: { in: ['TENANT_BACKUP_EXPORT', 'TENANT_BACKUP_RESTORE'] },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      });
    } catch (e) {
      return [];
    }
  }
}
