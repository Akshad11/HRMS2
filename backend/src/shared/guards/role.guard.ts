import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { DatabaseService } from '../../database/database.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { CacheKeys } from '../../infrastructure/cache/keys/cache-keys';

@Injectable()
export class RoleGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private db: DatabaseService,
    private cache: CacheService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>('roles', [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) return false;

    const cacheKey = CacheKeys.userRoles(user.id);
    let userRoles = await this.cache.get<string[]>(cacheKey);

    if (!userRoles) {
      const rolesData = await this.db.userRole.findMany({
        where: { userId: user.id },
        include: { role: true },
      });
      userRoles = rolesData.map((ur) => ur.role.code);
      await this.cache.set(cacheKey, userRoles, 300); // cache for 5 minutes
    }

    return requiredRoles.some((role) => userRoles?.includes(role));
  }
}
