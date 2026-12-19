import { Controller, Get, Delete, Query, UseGuards, ForbiddenException } from '@nestjs/common';
import { AuditService } from './audit.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { Roles } from '../../shared/decorators/roles.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

@Controller('audit-logs')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @Permissions('audit.export')
  async findAll(@CurrentUser() user: any) {
    if (!user.tenantId) {
      return this.auditService.findAll();
    }
    return this.auditService.findByTenant(user.tenantId);
  }

  @Get('super-admins')
  @Roles('super_admin')
  async findSuperAdminLogs(@CurrentUser() user: any, @Query('userId') userId?: string) {
    if (!user?.isRootSeed) {
      throw new ForbiddenException('Only the primary root seed Super Admin can view all Super Admin activity logs.');
    }
    return this.auditService.findSuperAdminLogs(userId);
  }

  @Delete('purge')
  @Roles('super_admin')
  @Permissions('settings.update')
  async purge() {
    return this.auditService.purge();
  }
}
