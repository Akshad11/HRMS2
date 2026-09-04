import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, ForbiddenException } from '@nestjs/common';
import { TenantService } from './tenant.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { Roles } from '../../shared/decorators/roles.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';

@Controller('tenants')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class TenantController {
  constructor(private readonly tenantService: TenantService) {}

  @Get()
  @Permissions('tenant.view')
  async findAll(@CurrentUser() user: any) {
    if (!user.tenantId) {
      return this.tenantService.findAll();
    }
    const myTenant = await this.tenantService.findOne(user.tenantId);
    return [myTenant];
  }

  @Get(':id')
  @Permissions('tenant.view')
  async findOne(@Param('id') id: string, @CurrentUser() user: any) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only view your own tenant details.');
    }
    return this.tenantService.findOne(id);
  }

  @Post()
  @Roles('super_admin')
  @Permissions('tenant.create')
  async create(@Body() body: any) {
    return this.tenantService.create(body);
  }

  @Put(':id')
  @Permissions('tenant.update')
  async update(@Param('id') id: string, @Body() body: any, @CurrentUser() user: any) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only modify your own tenant details.');
    }
    return this.tenantService.update(id, body);
  }

  @Post(':id/admin')
  @Permissions('tenant.update')
  async createAdminUser(
    @Param('id') id: string,
    @Body() body: { email: string; password?: string },
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only provision admin users for your own tenant.');
    }
    return this.tenantService.createAdminUser(id, body);
  }

  @Post(':id/reset-admin-password')
  @Permissions('tenant.update')
  async resetAdminPassword(
    @Param('id') id: string,
    @Body() body: { userId?: string; email?: string; password?: string },
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only reset passwords for your own tenant.');
    }
    return this.tenantService.resetAdminPassword(id, body);
  }

  @Post(':id/users/:userId/reset-password')
  @Permissions('tenant.update')
  async resetUserPassword(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() body: { password?: string },
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only reset passwords for your own tenant.');
    }
    return this.tenantService.resetAdminPassword(id, { ...body, userId });
  }

  @Delete(':id')
  @Roles('super_admin')
  @Permissions('tenant.delete')
  async remove(@Param('id') id: string) {
    return this.tenantService.remove(id);
  }
}
