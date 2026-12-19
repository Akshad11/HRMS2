import { Injectable, NotFoundException, BadRequestException, ConflictException, ForbiddenException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { CacheKeys } from '../../infrastructure/cache/keys/cache-keys';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';

@Injectable()
export class TenantService {
  constructor(
    private readonly db: DatabaseService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    private readonly cacheService: CacheService,
  ) {}

  async findAll() {
    return this.db.tenant.findMany({
      where: { deletedAt: null },
      include: {
        _count: {
          select: { users: true, roles: true, auditLogs: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const tenant = await this.db.tenant.findFirst({
      where: { id, deletedAt: null },
      include: {
        users: {
          where: { deletedAt: null },
          select: {
            id: true,
            email: true,
            isActive: true,
            createdAt: true,
            userRoles: {
              include: { role: true },
            },
          },
        },
        _count: {
          select: { users: true, roles: true, auditLogs: true },
        },
      },
    });
    if (!tenant) {
      throw new NotFoundException(`Tenant with ID ${id} not found.`);
    }
    return tenant;
  }

  async create(data: {
    name: string;
    slug: string;
    domain?: string;
    plan?: string;
    maxUsers?: number;
    maxStorageGb?: number;
    isActive?: boolean;
  }) {
    const existing = await this.db.tenant.findFirst({
      where: {
        OR: [
          { slug: data.slug },
          ...(data.domain ? [{ domain: data.domain }] : []),
        ],
        deletedAt: null,
      },
    });
    if (existing) {
      if (existing.slug === data.slug) {
        throw new ConflictException(`Workspace with slug '${data.slug}' already exists. Please choose a different subdomain.`);
      }
      throw new ConflictException(`Workspace with domain '${data.domain}' already exists.`);
    }

    const createdTenant = await this.db.tenant.create({
      data: {
        name: data.name,
        slug: data.slug,
        domain: data.domain,
        plan: data.plan || 'Enterprise',
        maxUsers: data.maxUsers ?? 100,
        maxStorageGb: data.maxStorageGb ?? 50,
        isActive: data.isActive ?? true,
      },
    });

    // Clone global default role templates (HR Manager, Legal Manager, Team Leader, Employee, Admin) into the new tenant
    const templateRoles = await this.db.role.findMany({
      where: { tenantId: null, isTemplate: true, deletedAt: null },
      include: { rolePermissions: true },
    });

    for (const tmpl of templateRoles) {
      const clonedRole = await this.db.role.create({
        data: {
          tenantId: createdTenant.id,
          name: tmpl.name,
          code: tmpl.code,
          description: tmpl.description,
          isTemplate: false,
        },
      });
      if (tmpl.rolePermissions.length > 0) {
        await this.db.rolePermission.createMany({
          data: tmpl.rolePermissions.map((rp) => ({
            roleId: clonedRole.id,
            permissionId: rp.permissionId,
          })),
        });
      }
    }

    return createdTenant;
  }

  async update(id: string, data: {
    name?: string;
    slug?: string;
    domain?: string;
    plan?: string;
    maxUsers?: number;
    maxStorageGb?: number;
    isActive?: boolean;
  }) {
    await this.findOne(id);
    return this.db.tenant.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name }),
        ...(data.slug !== undefined && { slug: data.slug }),
        ...(data.domain !== undefined && { domain: data.domain }),
        ...(data.plan !== undefined && { plan: data.plan }),
        ...(data.maxUsers !== undefined && { maxUsers: data.maxUsers }),
        ...(data.maxStorageGb !== undefined && { maxStorageGb: data.maxStorageGb }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
      },
    });
  }

  async createAdminUser(tenantId: string, data: { email: string; password?: string }) {
    const tenant = await this.findOne(tenantId);

    const currentUsersCount = await this.db.user.count({
      where: { tenantId, deletedAt: null },
    });
    if (currentUsersCount >= tenant.maxUsers) {
      throw new BadRequestException(
        `Cannot provision new admin. Workspace has reached its user seat quota (${currentUsersCount}/${tenant.maxUsers} users).`
      );
    }

    const existingUser = await this.db.user.findFirst({
      where: { email: data.email, tenantId },
    });
    if (existingUser) {
      throw new ConflictException(`User with email ${data.email} already exists.`);
    }

    let adminRole = await this.db.role.findFirst({
      where: {
        OR: [
          { tenantId, code: 'admin' },
          { code: 'admin' },
        ],
      },
    });

    if (!adminRole) {
      adminRole = await this.db.role.create({
        data: {
          tenantId,
          name: 'Tenant Administrator',
          code: 'admin',
          description: 'Full administrative access for tenant organization',
        },
      });
    }

    const rawPassword = data.password || 'Admin@123';
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    const newAdmin = await this.db.user.create({
      data: {
        tenantId,
        email: data.email,
        passwordHash,
        isActive: true,
        userRoles: {
          create: {
            roleId: adminRole.id,
          },
        },
      },
      select: {
        id: true,
        email: true,
        isActive: true,
        createdAt: true,
        userRoles: {
          include: { role: true },
        },
      },
    });

    return newAdmin;
  }

  async resetAdminPassword(tenantId: string, data: { userId?: string; email?: string; password?: string }) {
    await this.findOne(tenantId);
    let targetUser: any = null;

    if (data.userId || data.email) {
      targetUser = await this.db.user.findFirst({
        where: {
          tenantId,
          deletedAt: null,
          ...(data.userId ? { id: data.userId } : { email: data.email }),
        },
      });
    } else {
      // Find the first admin user in this tenant
      const adminRole = await this.db.role.findFirst({
        where: {
          OR: [
            { tenantId, code: 'admin' },
            { code: 'admin' },
          ],
        },
      });

      if (adminRole) {
        const userRole = await this.db.userRole.findFirst({
          where: {
            roleId: adminRole.id,
            user: { tenantId, deletedAt: null },
          },
          include: { user: true },
        });
        targetUser = userRole?.user;
      }

      // Fallback to any active user in this tenant
      if (!targetUser) {
        targetUser = await this.db.user.findFirst({
          where: { tenantId, deletedAt: null },
        });
      }
    }

    if (!targetUser) {
      throw new NotFoundException('No user or administrator found for this tenant to reset password.');
    }

    const rawPassword = data.password?.trim() || 'Admin@123';
    const passwordHash = await bcrypt.hash(rawPassword, 10);

    await this.db.user.update({
      where: { id: targetUser.id },
      data: { passwordHash },
    });

    try {
      await (this.db.auditLog as any).create({
        data: {
          tenantId,
          userId: targetUser.id,
          action: 'TENANT_ADMIN_PASSWORD_RESET',
          resource: 'User',
          resourceId: targetUser.id,
          correlationId: `reset-pwd-${Date.now()}`,
          newValues: {
            targetEmail: targetUser.email,
            resetBySuperAdmin: true,
            timestamp: new Date().toISOString(),
          },
        },
      });
    } catch {
      // ignore audit log error if any
    }

    return {
      success: true,
      message: `Password for ${targetUser.email} has been reset successfully.`,
      email: targetUser.email,
      userId: targetUser.id,
      temporaryPassword: rawPassword,
    };
  }

  async impersonateTenant(tenantId: string, rootUser: any) {
    if (!rootUser?.isRootSeed) {
      throw new ForbiddenException('Only the primary root seed Super Admin can impersonate tenant admins.');
    }

    const tenant = await this.findOne(tenantId);

    let adminUser: any = await this.db.user.findFirst({
      where: {
        tenantId,
        deletedAt: null,
        isActive: true,
        userRoles: { some: { role: { code: 'admin' } } },
      },
    });

    if (!adminUser) {
      adminUser = await this.createAdminUser(tenantId, {
        email: `admin@${tenant.slug}.rostryx.local`,
        password: crypto.randomBytes(16).toString('hex'),
      });
    }

    const payload = {
      email: adminUser.email,
      sub: adminUser.id,
      tenantId: tenant.id,
      impersonatedBy: rootUser.id,
      impersonation: true,
    };

    const accessToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.secret'),
      expiresIn: this.config.get<string>('jwt.expiresIn') as any,
    });

    const refreshToken = this.jwtService.sign(payload, {
      secret: this.config.get<string>('jwt.refreshSecret'),
      expiresIn: this.config.get<string>('jwt.refreshExpiresIn') as any,
    });

    const sessionId = crypto.createHash('sha256').update(refreshToken).digest('hex');
    await this.cacheService.set(CacheKeys.userSession(adminUser.id, sessionId), { active: true, impersonatedBy: rootUser.id }, 604800);

    await this.db.auditLog.create({
      data: {
        tenantId: tenant.id,
        userId: rootUser.id,
        action: 'SUPER_ADMIN_IMPERSONATE_TENANT',
        resource: 'Tenant',
        resourceId: tenant.id,
        newValues: { targetAdminId: adminUser.id, targetAdminEmail: adminUser.email, tenantSlug: tenant.slug },
        correlationId: `imp-${Date.now()}`,
      },
    });

    return {
      accessToken,
      refreshToken,
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
      adminEmail: adminUser.email,
      impersonatedBy: rootUser.email,
    };
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.db.tenant.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
