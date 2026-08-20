import { Module } from '@nestjs/common';
import { PortalService } from './portal.service';
import { DocumentAuthorizationService } from './document-authorization.service';
import { PortalController } from './portal.controller';
import { DatabaseModule } from '../../database/database.module';

@Module({
  imports: [DatabaseModule],
  controllers: [PortalController],
  providers: [PortalService, DocumentAuthorizationService],
  exports: [PortalService, DocumentAuthorizationService],
})
export class PortalModule {}
