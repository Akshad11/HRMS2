import { Injectable } from '@nestjs/common';
import { BaseTenantRepository } from '../../database/repositories/base-tenant.repository';
import { User } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';
import { TenantContextService } from '../tenant/context/tenant-context.service';

@Injectable()
export class UserRepository extends BaseTenantRepository<User> {
  constructor(db: DatabaseService, tenantContext: TenantContextService) {
    super(db, 'user', tenantContext);
  }

  async findByEmail(email: string): Promise<User | null> {
    if (!email) return null;
    const cleanEmail = email.trim().toLowerCase();
    return this.db.user.findFirst({
      where: {
        email: { equals: cleanEmail, mode: 'insensitive' },
      },
    });
  }
}
