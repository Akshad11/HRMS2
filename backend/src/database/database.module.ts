import { Module, Global } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { TenantContextService } from '../modules/tenant/context/tenant-context.service';

@Global()
@Module({
  providers: [TenantContextService, DatabaseService],
  exports: [TenantContextService, DatabaseService],
})
export class DatabaseModule {}
