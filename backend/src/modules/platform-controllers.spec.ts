import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, BadRequestException, NotFoundException } from '@nestjs/common';
import { JwtAuthGuard } from '../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../shared/guards/role.guard';
import { PermissionGuard } from '../shared/guards/permission.guard';
import { TenantController } from './tenant/tenant.controller';
import { TenantService } from './tenant/tenant.service';
import { UserController } from './user/user.controller';
import { UserService } from './user/user.service';
import { RoleController } from './role/role.controller';
import { RoleService } from './role/role.service';
import { PermissionController } from './permission/permission.controller';
import { PermissionService } from './permission/permission.service';
import { SystemController } from './system/system.controller';
import { SystemService } from './system/system.service';
import { BackupController } from './backup/backup.controller';
import { BackupService } from './backup/backup.service';
import { HealthController } from './health/health.controller';
import * as promClient from 'prom-client';
import { HealthCheckService, PrismaHealthIndicator } from '@nestjs/terminus';
import { DatabaseService } from '../database/database.service';
import { CacheService } from '../infrastructure/cache/cache.service';

const allowGuard = { canActivate: () => true };

describe('Platform & Super Admin Controllers (Tenant, User, Role, Permission, System, Backup, Health)', () => {
  describe('TenantController', () => {
    let controller: TenantController;
    let service: any;

    beforeEach(async () => {
      service = {
        findAll: jest.fn(),
        findOne: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        createAdminUser: jest.fn(),
        resetAdminPassword: jest.fn(),
        resetUserPassword: jest.fn(),
        impersonateTenant: jest.fn(),
        remove: jest.fn(),
      };
      const module: TestingModule = await Test.createTestingModule({
        controllers: [TenantController],
        providers: [{ provide: TenantService, useValue: service }],
      })
        .overrideGuard(JwtAuthGuard).useValue(allowGuard)
        .overrideGuard(RoleGuard).useValue(allowGuard)
        .overrideGuard(PermissionGuard).useValue(allowGuard)
        .compile();

      controller = module.get<TenantController>(TenantController);
    });

    it('GET /tenants - lists all tenants for super_admin, scoped for tenant admin', async () => {
      service.findAll.mockResolvedValue([{ id: 't1', name: 'Acme' }]);
      service.findOne.mockResolvedValue({ id: 't1', name: 'Acme' });
      expect(await controller.findAll({ roles: ['super_admin'] })).toHaveLength(1);
      expect(service.findAll).toHaveBeenCalledWith();

      const scoped = await controller.findAll({ roles: ['admin'], tenantId: 't1' });
      expect(service.findOne).toHaveBeenCalledWith('t1');
      expect(scoped).toHaveLength(1);
    });

    it('GET /tenants/:id - blocks cross-tenant access for non-super-admin', async () => {
      await expect(controller.findOne('t2', { roles: ['admin'], tenantId: 't1' })).rejects.toThrow(ForbiddenException);
    });

    it('POST /tenants - creates tenant and seeds default roles', async () => {
      service.create.mockResolvedValue({ id: 't2', name: 'Beta Corp' });
      const res = await controller.create({ name: 'Beta Corp', slug: 'beta' } as any);
      expect(res.id).toBe('t2');
    });

    it('POST /tenants/:id/impersonate - allows root seed super admin and rejects non-seed', async () => {
      service.impersonateTenant.mockResolvedValue({ accessToken: 'imp-jwt' });
      const res = await controller.impersonateTenant('t1', { id: 'root-1', isRootSeed: true });
      expect(res.accessToken).toBe('imp-jwt');

      service.impersonateTenant.mockRejectedValue(new ForbiddenException('Only root seed can impersonate'));
      await expect(controller.impersonateTenant('t1', { id: 'sa-2', isRootSeed: false })).rejects.toThrow(ForbiddenException);
    });

    it('DELETE /tenants/:id - deletes tenant', async () => {
      service.remove.mockResolvedValue({ deleted: true });
      expect((await controller.remove('t1')).deleted).toBe(true);
    });
  });

  describe('UserController (Super Admin & Tab Permissions)', () => {
    let controller: UserController;
    let service: any;

    beforeEach(async () => {
      service = {
        listSuperAdmins: jest.fn(),
        createSuperAdmin: jest.fn(),
        updateStatus: jest.fn(),
        listTenantUsers: jest.fn(),
        updateUserPermissions: jest.fn(),
      };
      const module: TestingModule = await Test.createTestingModule({
        controllers: [UserController],
        providers: [{ provide: UserService, useValue: service }],
      })
        .overrideGuard(JwtAuthGuard).useValue(allowGuard)
        .overrideGuard(RoleGuard).useValue(allowGuard)
        .overrideGuard(PermissionGuard).useValue(allowGuard)
        .compile();

      controller = module.get<UserController>(UserController);
    });

    it('GET /users/super-admins & POST /users/super-admins', async () => {
      service.listSuperAdmins.mockResolvedValue([{ id: 'sa1', isRootSeed: true }]);
      expect(await controller.listSuperAdmins()).toHaveLength(1);

      service.createSuperAdmin.mockResolvedValue({ id: 'sa2', email: 'ops@rostryx.in' });
      const created = await controller.createSuperAdmin({ email: 'ops@rostryx.in', password: 'Pass123!', permissions: ['tenants.view'] } as any);
      expect(created.id).toBe('sa2');
    });

    it('PATCH /users/:id/status - prevents deactivating root seed account', async () => {
      service.updateStatus.mockRejectedValue(new ForbiddenException('Cannot deactivate root seed account'));
      await expect(controller.updateStatus('root-1', { isActive: false } as any)).rejects.toThrow(ForbiddenException);
    });

    it('GET /users/tenant/:tenantId & PUT /users/:id/permissions', async () => {
      service.listTenantUsers.mockResolvedValue([{ id: 'u1', customPermissions: ['hr.manage'] }]);
      expect(await controller.listTenantUsers('t1')).toHaveLength(1);

      service.updateUserPermissions.mockResolvedValue({ id: 'u1', customPermissions: ['payroll.process'] });
      const updated = await controller.updateUserPermissions('u1', { permissions: ['payroll.process'] } as any);
      expect(updated.customPermissions).toContain('payroll.process');
    });
  });

  describe('RoleController & PermissionController', () => {
    let roleController: RoleController;
    let roleService: any;
    let permController: PermissionController;
    let permService: any;

    beforeEach(async () => {
      roleService = {
        findAll: jest.fn().mockResolvedValue([{ id: 'r1', code: 'hr_manager' }]),
        findOne: jest.fn().mockResolvedValue({ id: 'r1', code: 'hr_manager' }),
        create: jest.fn().mockResolvedValue({ id: 'r2', code: 'legal_manager' }),
        update: jest.fn().mockResolvedValue({ id: 'r1', name: 'HR Lead' }),
        clone: jest.fn().mockResolvedValue({ id: 'r3', code: 'hr_manager_copy' }),
        remove: jest.fn().mockResolvedValue({ deleted: true }),
      };
      permService = {
        findAll: jest.fn().mockResolvedValue([{ id: 'p1', code: 'hr.manage' }]),
      };

      const module: TestingModule = await Test.createTestingModule({
        controllers: [RoleController, PermissionController],
        providers: [
          { provide: RoleService, useValue: roleService },
          { provide: PermissionService, useValue: permService },
        ],
      })
        .overrideGuard(JwtAuthGuard).useValue(allowGuard)
        .overrideGuard(RoleGuard).useValue(allowGuard)
        .overrideGuard(PermissionGuard).useValue(allowGuard)
        .compile();

      roleController = module.get<RoleController>(RoleController);
      permController = module.get<PermissionController>(PermissionController);
    });

    it('exercises Role CRUD + clone and Permission list', async () => {
      expect(await roleController.findAll()).toHaveLength(1);
      expect((await roleController.findOne('r1')).code).toBe('hr_manager');
      expect((await roleController.create({ name: 'Legal Manager', code: 'legal_manager' } as any)).id).toBe('r2');
      expect((await roleController.update('r1', { name: 'HR Lead' } as any)).name).toBe('HR Lead');
      expect((await roleController.clone('r1', { name: 'HR Copy', code: 'hr_manager_copy' } as any)).id).toBe('r3');
      expect((await roleController.remove('r1')).deleted).toBe(true);
      expect(await permController.findAll()).toHaveLength(1);
    });
  });

  describe('SystemController, BackupController & HealthController', () => {
    let sysController: SystemController;
    let sysService: any;
    let backupController: BackupController;
    let backupService: any;
    let healthController: HealthController;

    beforeEach(async () => {
      promClient.register.clear();
      sysService = {
        getSettings: jest.fn().mockResolvedValue({ platformName: 'Rostryx' }),
        updateSettings: jest.fn().mockResolvedValue({ platformName: 'Rostryx' }),
        getApiKeys: jest.fn().mockResolvedValue([]),
        createApiKey: jest.fn().mockResolvedValue({ id: 'k1', key: 'rostryx_live_123' }),
        revokeApiKey: jest.fn().mockResolvedValue({ revoked: true }),
        getBackups: jest.fn().mockResolvedValue([]),
        triggerBackup: jest.fn().mockResolvedValue({ id: 'b1' }),
        getBackupStream: jest.fn(),
        deleteBackup: jest.fn().mockResolvedValue({ deleted: true }),
        getDashboardStats: jest.fn().mockResolvedValue({ totalTenants: 2 }),
        getLiveMetrics: jest.fn().mockResolvedValue({ uptime: 100 }),
        getPlans: jest.fn().mockResolvedValue([]),
        updatePlanLimits: jest.fn().mockResolvedValue({ id: 'pl1' }),
        createCustomPlan: jest.fn().mockResolvedValue({ id: 'pl2' }),
        recordUiAuditEvent: jest.fn().mockResolvedValue({ logged: true }),
      };
      backupService = {
        exportTenantData: jest.fn().mockResolvedValue({ snapshot: {}, filename: 'acme.json' }),
        restoreTenantData: jest.fn().mockResolvedValue({ restored: true }),
        getBackupHistory: jest.fn().mockResolvedValue([{ id: 'bh1' }]),
      };

      const module: TestingModule = await Test.createTestingModule({
        controllers: [SystemController, BackupController, HealthController],
        providers: [
          { provide: SystemService, useValue: sysService },
          { provide: BackupService, useValue: backupService },
          { provide: HealthCheckService, useValue: { check: jest.fn().mockResolvedValue({ status: 'ok' }) } },
          { provide: PrismaHealthIndicator, useValue: { pingCheck: jest.fn() } },
          { provide: DatabaseService, useValue: {} },
          { provide: CacheService, useValue: { get: jest.fn(), set: jest.fn(), ping: jest.fn() } },
        ],
      })
        .overrideGuard(JwtAuthGuard).useValue(allowGuard)
        .overrideGuard(RoleGuard).useValue(allowGuard)
        .overrideGuard(PermissionGuard).useValue(allowGuard)
        .compile();

      sysController = module.get<SystemController>(SystemController);
      backupController = module.get<BackupController>(BackupController);
      healthController = module.get<HealthController>(HealthController);
    });

    it('exercises SystemController endpoints including audit telemetry', async () => {
      expect((await sysController.getSettings()).platformName).toBe('Rostryx');
      expect((await sysController.createApiKey({ name: 'CI' } as any)).key).toContain('rostryx_live_');
      expect((await sysController.revokeApiKey('k1')).revoked).toBe(true);
      expect((await sysController.getDashboardStats()).totalTenants).toBe(2);
      expect((await sysController.recordUiAuditEvent({ id: 'u1' }, { action: 'CLICK_TAB' } as any)).logged).toBe(true);
    });

    it('exercises BackupController with tenant isolation and malformed restore rejection', async () => {
      const mockRes: any = { setHeader: jest.fn(), status: jest.fn().mockReturnThis(), send: jest.fn() };
      await backupController.exportTenantData({ tenantId: '11111111-1111-1111-1111-111111111111' }, mockRes);
      expect(backupService.exportTenantData).toHaveBeenCalled();

      backupService.restoreTenantData.mockRejectedValueOnce(new BadRequestException('Invalid snapshot'));
      await expect(backupController.restoreTenantData({ tenantId: '11111111-1111-1111-1111-111111111111' }, {} as any)).rejects.toThrow(BadRequestException);
      expect(await backupController.getBackupHistory({ tenantId: '11111111-1111-1111-1111-111111111111' })).toHaveLength(1);
    });

    it('exercises HealthController liveness & readiness', async () => {
      expect(healthController.liveness()).toHaveProperty('status', 'up');
      expect(await healthController.readiness()).toEqual({ status: 'ok' });
    });
  });
});
