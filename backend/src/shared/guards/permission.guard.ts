import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DatabaseService } from '../../database/database.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { CacheKeys } from '../../infrastructure/cache/keys/cache-keys';

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private db: DatabaseService,
    private cache: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermissions = this.reflector.getAllAndOverride<string[]>('permissions', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return false;

    // 1. Get user roles (cached or DB)
    const rolesCacheKey = CacheKeys.userRoles(user.id);
    let userRoles = await this.cache.get<string[]>(rolesCacheKey);
    if (!userRoles) {
      const rolesData = await this.db.userRole.findMany({
        where: { userId: user.id },
        include: { role: true },
      });
      userRoles = rolesData.map((ur) => ur.role.code);
      await this.cache.set(rolesCacheKey, userRoles, 300);
    }

    // 2. Fetch permissions mapping
    const userPermissions: string[] = [];
    for (const roleCode of userRoles) {
      const role = await this.db.role.findFirst({
        where: { code: roleCode },
      });
      if (!role) continue;

      const rolePermsKey = CacheKeys.rolePermissions(role.id);
      let rolePerms = await this.cache.get<string[]>(rolePermsKey);

      if (!rolePerms) {
        const rpData = await this.db.rolePermission.findMany({
          where: { roleId: role.id },
          include: { permission: true },
        });
        rolePerms = rpData.map((rp) => rp.permission.code);
        await this.cache.set(rolePermsKey, rolePerms, 300);
      }
      userPermissions.push(...rolePerms);
    }

    // Include Department permissions assigned to the Employee
    try {
      const emp = await this.db.employee.findFirst({
        where: { userId: user.id },
        include: { department: true },
      });
      if (emp?.department?.permissions && Array.isArray(emp.department.permissions)) {
        userPermissions.push(...(emp.department.permissions as string[]));
      }
    } catch {
      // Fallback if employee record or department is unlinked
    }

    // Include custom per-user permissions if configured
    const hasCustomPerms = Array.isArray(user.customPermissions);
    if (hasCustomPerms) {
      userPermissions.push(...(user.customPermissions as string[]));
    }

    // 3. Match
    // Non-root Super Admins with explicit customPermissions are scoped to those permissions
    const isRestrictedSuperAdmin = userRoles.includes('super_admin') && !user.isRootSeed && hasCustomPerms;
    const effectivePerms = isRestrictedSuperAdmin ? (user.customPermissions as string[]) : userPermissions;
    const cleanUserPerms = effectivePerms.map((p) => p.replace(/^tenant\./, ''));

    if (
      user.isRootSeed ||
      (userRoles.includes('super_admin') && !isRestrictedSuperAdmin) ||
      userRoles.includes('admin') ||
      cleanUserPerms.includes('*') ||
      cleanUserPerms.includes('admin.full_access')
    ) {
      return true;
    }

    return requiredPermissions.some((perm) => {
      const cleanTarget = perm.replace(/^tenant\./, '');
      return cleanUserPerms.includes(cleanTarget) || effectivePerms.includes(perm);
    });
  }
}
