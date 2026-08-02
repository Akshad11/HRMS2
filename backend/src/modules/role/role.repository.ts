import { Injectable } from '@nestjs/common';
import { BaseTenantRepository } from '../../database/repositories/base-tenant.repository';
import { Role } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';
import { TenantContextService } from '../tenant/context/tenant-context.service';

@Injectable()
export class RoleRepository extends BaseTenantRepository<Role> {
  constructor(db: DatabaseService, tenantContext: TenantContextService) {
    super(db, 'role', tenantContext);
  }

  async findByCode(code: string): Promise<Role | null> {
    return this.db.role.findFirst({
      where: { code },
    });
  }
}
