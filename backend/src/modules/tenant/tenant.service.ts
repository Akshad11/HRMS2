import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class TenantService {
  constructor(private readonly db: DatabaseService) {}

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

    return this.db.tenant.create({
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

  async remove(id: string) {
    await this.findOne(id);
    return this.db.tenant.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
