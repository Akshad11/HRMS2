import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../../database/database.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { CacheKeys } from '../../infrastructure/cache/keys/cache-keys';

@Injectable()
export class UserService {
  constructor(
    private readonly db: DatabaseService,
    private readonly cache: CacheService,
  ) {}

  async listSuperAdmins() {
    const users = await this.db.user.findMany({
      where: {
        deletedAt: null,
        userRoles: {
          some: {
            role: { code: 'super_admin' },
          },
        },
      },
      select: {
        id: true,
        email: true,
        isActive: true,
        isRootSeed: true,
        customPermissions: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [{ isRootSeed: 'desc' }, { createdAt: 'desc' }],
    });
    return users;
  }

  async createSuperAdmin(data: {
    email: string;
    password: string;
    customPermissions?: string[];
  }) {
    const existing = await this.db.user.findFirst({
      where: { email: data.email.trim().toLowerCase(), tenantId: null, deletedAt: null },
    });
    if (existing) {
      throw new ConflictException(`Super Admin with email ${data.email} already exists.`);
    }

    let superAdminRole = await this.db.role.findFirst({
      where: { tenantId: null, code: 'super_admin', deletedAt: null },
    });
    if (!superAdminRole) {
      superAdminRole = await this.db.role.create({
        data: {
          tenantId: null,
          name: 'Super Administrator',
          code: 'super_admin',
          description: 'Platform Super Administrator',
        },
      });
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const created = await this.db.user.create({
      data: {
        tenantId: null,
        email: data.email.trim().toLowerCase(),
        passwordHash,
        isActive: true,
        isRootSeed: false,
        customPermissions: Array.isArray(data.customPermissions) ? data.customPermissions : [],
        userRoles: {
          create: { roleId: superAdminRole.id },
        },
      },
      select: {
        id: true,
        email: true,
        isActive: true,
        isRootSeed: true,
        customPermissions: true,
        createdAt: true,
      },
    });

    return created;
  }

  async updateStatus(id: string, isActive: boolean) {
    const user = await this.db.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    if (user.isRootSeed) {
      throw new ForbiddenException('The primary root seed Super Admin account cannot be deactivated.');
    }
    return this.db.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        email: true,
        isActive: true,
        isRootSeed: true,
        customPermissions: true,
      },
    });
  }

  async listTenantUsers(tenantId: string) {
    const users = await this.db.user.findMany({
      where: { tenantId, deletedAt: null },
      select: {
        id: true,
        email: true,
        isActive: true,
        isRootSeed: true,
        customPermissions: true,
        createdAt: true,
        userRoles: {
          include: { role: { select: { id: true, name: true, code: true } } },
        },
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            department: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return users;
  }

  async updateUserPermissions(id: string, permissions: string[]) {
    const user = await this.db.user.findFirst({ where: { id, deletedAt: null } });
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    if (user.isRootSeed) {
      throw new ForbiddenException('Cannot restrict permissions on the primary root seed account.');
    }

    const cleanPerms = Array.from(new Set((permissions || []).map((p) => p.trim()).filter(Boolean)));
    const updated = await this.db.user.update({
      where: { id },
      data: { customPermissions: cleanPerms },
      select: {
        id: true,
        email: true,
        isActive: true,
        isRootSeed: true,
        customPermissions: true,
      },
    });

    await this.cache.del(CacheKeys.userRoles(id));
    return updated;
  }
}
