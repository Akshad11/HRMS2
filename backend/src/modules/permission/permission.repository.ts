import { Injectable } from '@nestjs/common';
import { BaseRepository } from '../../database/repositories/base.repository';
import { Permission } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class PermissionRepository extends BaseRepository<Permission> {
  constructor(db: DatabaseService) {
    super(db, 'permission');
  }

  async findByCode(code: string): Promise<Permission | null> {
    return this.db.permission.findUnique({
      where: { code },
    });
  }
}
