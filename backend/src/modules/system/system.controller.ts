import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { SystemService } from './system.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { Roles } from '../../shared/decorators/roles.decorator';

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
  async createApiKey(@Body() body: { name: string; scopes: string[] }) {
    return this.systemService.createApiKey(body.name, body.scopes);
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
  async triggerBackup() {
    return this.systemService.triggerBackup();
  }

  @Delete('backups/:id')
  @Permissions('settings.update')
  async deleteBackup(@Param('id') id: string) {
    return this.systemService.deleteBackup(id);
  }

  // Live Metrics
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
  async updatePlanLimits(@Param('id') id: string, @Body() body: any) {
    return this.systemService.updatePlanLimits(id, body);
  }

  @Post('plans')
  @Permissions('license.manage')
  async createCustomPlan(@Body() body: any) {
    return this.systemService.createCustomPlan(body);
  }
}
