import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { ConfigModule } from './config';
import { DatabaseModule } from './database/database.module';
import { LoggingModule } from './infrastructure/logging/logging.module';
import { EncryptionModule } from './infrastructure/encryption/encryption.module';
import { CacheModule } from './infrastructure/cache/cache.module';
import { StorageModule } from './infrastructure/storage/storage.module';
import { AuditModule } from './infrastructure/audit/audit.module';
import { AuthModule } from './modules/auth/auth.module';
import { UserModule } from './modules/user/user.module';
import { HealthModule } from './modules/health/health.module';
import { TenantModule } from './modules/tenant/tenant.module';
import { RoleModule } from './modules/role/role.module';
import { PermissionModule } from './modules/permission/permission.module';
import { SystemModule } from './modules/system/system.module';
import { CompanyModule } from './modules/company/company.module';
import { PortalModule } from './modules/portal/portal.module';
import { BackupModule } from './modules/backup/backup.module';
import { EmployeeDocumentModule } from './modules/employee-document/employee-document.module';
import { BgvModule } from './modules/bgv/bgv.module';
import { CorrelationIdMiddleware } from './shared/middleware/correlation-id.middleware';
import { TenantResolverMiddleware } from './shared/middleware/tenant-resolver.middleware';

import { APP_INTERCEPTOR } from '@nestjs/core';
import { LoggingInterceptor } from './shared/interceptors/logging.interceptor';
import { SuperAdminAuditInterceptor } from './shared/interceptors/super-admin-audit.interceptor';

@Module({
  imports: [
    ConfigModule,
    DatabaseModule,
    LoggingModule,
    EncryptionModule,
    CacheModule,
    StorageModule,
    AuditModule,
    AuthModule,
    UserModule,
    HealthModule,
    TenantModule,
    RoleModule,
    PermissionModule,
    SystemModule,
    CompanyModule,
    PortalModule,
    BackupModule,
    EmployeeDocumentModule,
    BgvModule,
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: LoggingInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: SuperAdminAuditInterceptor,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(CorrelationIdMiddleware, TenantResolverMiddleware)
      .forRoutes('*');
  }
}
