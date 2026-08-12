import {
  Controller,
  Get,
  Post,
  Body,
  Res,
  UseGuards,
  Headers,
  Query,
  BadRequestException,
} from '@nestjs/common';
import { Response } from 'express';
import { BackupService } from './backup.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { Roles } from '../../shared/decorators/roles.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { isUuid } from '../../shared/utils/uuid.util';

@Controller('tenant/backup')
@Roles('admin', 'tenant_admin', 'super_admin')
@UseGuards(JwtAuthGuard, RoleGuard)
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  private resolveTenantId(user: any, headerTenantId?: string, queryTenantId?: string): string {
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    if (headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    if (queryTenantId && isUuid(queryTenantId)) return queryTenantId;
    return '';
  }

  @Get('export')
  async exportTenantData(
    @CurrentUser() user: any,
    @Res() res: Response,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    if (!tenantId) throw new BadRequestException('Tenant isolation ID is missing or invalid.');

    const backupData = await this.backupService.exportTenantData(tenantId, user?.id);
    const filename = `tenant-backup-${tenantId.slice(0, 8)}-${Date.now()}.json`;

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(JSON.stringify(backupData, null, 2));
  }

  @Post('restore')
  async restoreTenantData(
    @CurrentUser() user: any,
    @Body() body: { backupPayload: any; confirmPassword?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    if (!tenantId) throw new BadRequestException('Tenant isolation ID is missing or invalid.');

    const payload = body?.backupPayload || body;
    return this.backupService.restoreTenantData(tenantId, user?.id, payload, body?.confirmPassword);
  }

  @Get('history')
  async getBackupHistory(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    return this.backupService.getBackupHistory(tenantId);
  }
}
