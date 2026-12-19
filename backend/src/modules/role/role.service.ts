import { Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class RoleService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.role.findMany({
      where: { deletedAt: null },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const role = await this.db.role.findFirst({
      where: { id, deletedAt: null },
      include: {
        rolePermissions: {
          include: { permission: true },
        },
      },
    });
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found.`);
    }
    return role;
  }

  async create(data: { name: string; code: string; description?: string; tenantId?: string | null; isTemplate?: boolean; permissions?: string[] }) {
    // 1. Create role
    const role = await this.db.role.create({
      data: {
        name: data.name,
        code: data.code,
        description: data.description,
        tenantId: data.isTemplate ? null : (data.tenantId || null),
        isTemplate: data.isTemplate ?? !data.tenantId,
      },
    });

    // 2. Link permissions if provided
    if (data.permissions && data.permissions.length > 0) {
      const perms = await this.db.permission.findMany({
        where: { code: { in: data.permissions } },
      });

      const rolePerms = perms.map((p) => ({
        roleId: role.id,
        permissionId: p.id,
      }));

      await this.db.rolePermission.createMany({
        data: rolePerms,
      });
    }

    return this.findOne(role.id);
  }

  async update(id: string, data: { name?: string; description?: string; isTemplate?: boolean; permissions?: string[] }) {
    await this.findOne(id);

    // 1. Update basic fields
    await this.db.role.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: data.name } : {}),
        ...(data.description !== undefined ? { description: data.description } : {}),
        ...(data.isTemplate !== undefined ? { isTemplate: data.isTemplate } : {}),
      },
    });

    // 2. Sync permissions if provided
    if (data.permissions) {
      // Clear old permissions
      await this.db.rolePermission.deleteMany({
        where: { roleId: id },
      });

      // Insert new ones
      const perms = await this.db.permission.findMany({
        where: { code: { in: data.permissions } },
      });

      const rolePerms = perms.map((p) => ({
        roleId: id,
        permissionId: p.id,
      }));

      await this.db.rolePermission.createMany({
        data: rolePerms,
      });
    }

    return this.findOne(id);
  }

  async clone(roleId: string, target: { name: string; code: string; tenantId: string }) {
    const sourceRole = await this.findOne(roleId);

    // Create cloned role
    const newRole = await this.db.role.create({
      data: {
        name: target.name,
        code: target.code,
        description: `Cloned from ${sourceRole.name}`,
        tenantId: target.tenantId,
      },
    });

    // Copy permission maps
    const sourcePermIds = sourceRole.rolePermissions.map((rp) => rp.permissionId);
    if (sourcePermIds.length > 0) {
      const newRolePerms = sourcePermIds.map((pId) => ({
        roleId: newRole.id,
        permissionId: pId,
      }));

      await this.db.rolePermission.createMany({
        data: newRolePerms,
      });
    }

    return this.findOne(newRole.id);
  }

  async remove(id: string) {
    await this.findOne(id);
    return this.db.role.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
