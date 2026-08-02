import { Injectable } from '@nestjs/common';
import { BaseTenantRepository } from '../../database/repositories/base-tenant.repository';
import { AuditLog } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';
import { TenantContextService } from '../../modules/tenant/context/tenant-context.service';

@Injectable()
export class AuditRepository extends BaseTenantRepository<AuditLog> {
  constructor(db: DatabaseService, tenantContext: TenantContextService) {
    super(db, 'auditLog', tenantContext);
  }
}
