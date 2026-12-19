import {
  Controller,
  Get,
  Post,
  Patch,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { IsArray, IsBoolean, IsEmail, IsOptional, IsString, MinLength } from 'class-validator';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Roles } from '../../shared/decorators/roles.decorator';
import { Permissions } from '../../shared/decorators/permissions.decorator';

export class CreateSuperAdminDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  customPermissions?: string[];
}

export class UpdateUserStatusDto {
  @IsBoolean()
  isActive!: boolean;
}

export class UpdateUserPermissionsDto {
  @IsArray()
  @IsString({ each: true })
  permissions!: string[];
}

@Controller('users')
@Roles('super_admin')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('super-admins')
  @Permissions('user.manage')
  async listSuperAdmins() {
    return this.userService.listSuperAdmins();
  }

  @Post('super-admins')
  @Permissions('user.manage')
  async createSuperAdmin(@Body() body: CreateSuperAdminDto) {
    return this.userService.createSuperAdmin(body);
  }

  @Patch(':id/status')
  @Permissions('user.manage')
  async updateStatus(@Param('id') id: string, @Body() body: UpdateUserStatusDto) {
    return this.userService.updateStatus(id, body.isActive);
  }

  @Get('tenant/:tenantId')
  @Permissions('user.manage')
  async listTenantUsers(@Param('tenantId') tenantId: string) {
    return this.userService.listTenantUsers(tenantId);
  }

  @Put(':id/permissions')
  @Permissions('user.manage')
  async updateUserPermissions(@Param('id') id: string, @Body() body: UpdateUserPermissionsDto) {
    return this.userService.updateUserPermissions(id, body.permissions);
  }
}
