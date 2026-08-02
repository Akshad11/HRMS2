import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class PermissionService {
  constructor(private readonly db: DatabaseService) {}

  async findAll() {
    return this.db.permission.findMany({
      orderBy: { code: 'asc' },
    });
  }
}
