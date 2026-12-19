import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { SystemService } from './system.service';
import { CreateApiKeyDto, CreatePlanDto, TriggerBackupDto, UpdatePlanDto } from './dto/system.dto';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { Roles } from '../../shared/decorators/roles.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

@Controller('system')
@Roles('super_admin')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class SystemController {
  constructor(private readonly systemService: SystemService) {}

  // Settings
  @Get('settings')
  @Permissions('settings.update')
  async getSettings() {
    return this.systemService.getSettings();
  }

  @Put('settings')
  @Permissions('settings.update')
  async updateSettings(@Body() body: any) {
    return this.systemService.updateSettings(body);
  }

  // API Keys
  @Get('api-keys')
  @Permissions('settings.update')
  async getApiKeys() {
    return this.systemService.getApiKeys();
  }

  @Post('api-keys')
  @Permissions('settings.update')
  async createApiKey(@Body() body: CreateApiKeyDto) {
    return this.systemService.createApiKey(body.name, body.scopes || []);
  }

  @Delete('api-keys/:id')
  @Permissions('settings.update')
  async revokeApiKey(@Param('id') id: string) {
    return this.systemService.revokeApiKey(id);
  }

  // Backups
  @Get('backups')
  @Permissions('settings.update')
  async getBackups() {
    return this.systemService.getBackups();
  }

  @Post('backups')
  @Permissions('settings.update')
  async triggerBackup(@Body() body?: TriggerBackupDto) {
    return this.systemService.triggerBackup(body?.type || 'Manual');
  }

  @Get('backups/:id/download')
  @Permissions('settings.update')
  async downloadBackup(@Param('id') id: string, @Res() res: Response) {
    const { fileName, content } = await this.systemService.getBackupFile(id);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    return res.send(content);
  }

  @Delete('backups/:id')
  @Permissions('settings.update')
  async deleteBackup(@Param('id') id: string) {
    return this.systemService.deleteBackup(id);
  }

  // Live Metrics & Dashboard
  @Get('dashboard')
  @Permissions('monitoring.read')
  async getDashboardStats() {
    return this.systemService.getDashboardStats();
  }

  @Get('monitoring/live')
  @Permissions('monitoring.read')
  async getLiveMetrics() {
    return this.systemService.getMonitoringMetrics();
  }

  // Plans
  @Get('plans')
  @Permissions('license.manage')
  async getPlans() {
    return this.systemService.getPlans();
  }

  @Put('plans/:id')
  @Permissions('license.manage')
  async updatePlanLimits(@Param('id') id: string, @Body() body: UpdatePlanDto) {
    return this.systemService.updatePlanLimits(id, body);
  }

  @Post('plans')
  @Permissions('license.manage')
  async createCustomPlan(@Body() body: CreatePlanDto) {
    return this.systemService.createCustomPlan(body);
  }

  @Post('audit-events')
  async recordUiAuditEvent(
    @CurrentUser() user: any,
    @Body() body: { action: string; resource: string; target?: string; metadata?: any },
  ) {
    return this.systemService.recordUiAuditEvent(user, body);
  }
}
