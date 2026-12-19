import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards, ForbiddenException } from '@nestjs/common';
import { TenantService } from './tenant.service';
import {
  CreateTenantDto,
  ProvisionTenantAdminDto,
  ResetTenantAdminPasswordDto,
  ResetTenantUserPasswordDto,
  UpdateTenantDto,
} from './dto/tenant.dto';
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
  @Roles('super_admin', 'admin', 'tenant_admin', 'company_admin')
  @Permissions('tenant.view')
  async findAll(@CurrentUser() user: any) {
    if (!user.tenantId) {
      return this.tenantService.findAll();
    }
    const myTenant = await this.tenantService.findOne(user.tenantId);
    return [myTenant];
  }

  @Get(':id')
  @Roles('super_admin', 'admin', 'tenant_admin', 'company_admin')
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
  async create(@Body() body: CreateTenantDto) {
    return this.tenantService.create(body);
  }

  @Put(':id')
  @Roles('super_admin')
  @Permissions('tenant.update')
  async update(@Param('id') id: string, @Body() body: UpdateTenantDto, @CurrentUser() user: any) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only modify your own tenant details.');
    }
    return this.tenantService.update(id, body);
  }

  @Post(':id/admin')
  @Roles('super_admin')
  @Permissions('tenant.update')
  async createAdminUser(
    @Param('id') id: string,
    @Body() body: ProvisionTenantAdminDto,
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only provision admin users for your own tenant.');
    }
    return this.tenantService.createAdminUser(id, body);
  }

  @Post(':id/reset-admin-password')
  @Roles('super_admin')
  @Permissions('tenant.update')
  async resetAdminPassword(
    @Param('id') id: string,
    @Body() body: ResetTenantAdminPasswordDto,
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only reset passwords for your own tenant.');
    }
    return this.tenantService.resetAdminPassword(id, body);
  }

  @Post(':id/users/:userId/reset-password')
  @Roles('super_admin')
  @Permissions('tenant.update')
  async resetUserPassword(
    @Param('id') id: string,
    @Param('userId') userId: string,
    @Body() body: ResetTenantUserPasswordDto,
    @CurrentUser() user: any
  ) {
    if (user.tenantId && user.tenantId !== id) {
      throw new ForbiddenException('Access denied. You can only reset passwords for your own tenant.');
    }
    return this.tenantService.resetAdminPassword(id, { ...body, userId });
  }

  @Post(':id/impersonate')
  @Roles('super_admin')
  async impersonateTenant(@Param('id') id: string, @CurrentUser() user: any) {
    return this.tenantService.impersonateTenant(id, user);
  }

  @Delete(':id')
  @Roles('super_admin')
  @Permissions('tenant.delete')
  async remove(@Param('id') id: string) {
    return this.tenantService.remove(id);
  }
}
