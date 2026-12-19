import { Controller, Get, UseGuards } from '@nestjs/common';
import { PermissionService } from './permission.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Roles } from '../../shared/decorators/roles.decorator';
import { Permissions } from '../../shared/decorators/permissions.decorator';

@Controller('permissions')
@Roles('super_admin')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  @Permissions('role.manage')
  async findAll() {
    return this.permissionService.findAll();
  }
}
