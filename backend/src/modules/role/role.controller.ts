import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { RoleService } from './role.service';
import { CloneRoleDto, CreateRoleDto, UpdateRoleDto } from './dto/role.dto';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { RoleGuard } from '../../shared/guards/role.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Roles } from '../../shared/decorators/roles.decorator';
import { Permissions } from '../../shared/decorators/permissions.decorator';

@Controller('roles')
@Roles('super_admin')
@UseGuards(JwtAuthGuard, RoleGuard, PermissionGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @Permissions('role.manage')
  async findAll() {
    return this.roleService.findAll();
  }

  @Get(':id')
  @Permissions('role.manage')
  async findOne(@Param('id') id: string) {
    return this.roleService.findOne(id);
  }

  @Post()
  @Permissions('role.manage')
  async create(@Body() body: CreateRoleDto) {
    return this.roleService.create(body as any);
  }

  @Put(':id')
  @Permissions('role.manage')
  async update(@Param('id') id: string, @Body() body: UpdateRoleDto) {
    return this.roleService.update(id, body);
  }

  @Post(':id/clone')
  @Permissions('role.manage')
  async clone(@Param('id') id: string, @Body() body: CloneRoleDto) {
    return this.roleService.clone(id, body as any);
  }

  @Delete(':id')
  @Permissions('role.manage')
  async remove(@Param('id') id: string) {
    return this.roleService.remove(id);
  }
}
