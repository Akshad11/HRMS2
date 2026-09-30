import { Module } from '@nestjs/common';
import { EmployeeDocumentController } from './employee-document.controller';
import { EmployeeDocumentService } from './employee-document.service';
import { DatabaseModule } from '../../database/database.module';
import { CacheModule } from '../../infrastructure/cache/cache.module';

@Module({
  imports: [DatabaseModule, CacheModule],
  controllers: [EmployeeDocumentController],
  providers: [EmployeeDocumentService],
  exports: [EmployeeDocumentService],
})
export class EmployeeDocumentModule {}
