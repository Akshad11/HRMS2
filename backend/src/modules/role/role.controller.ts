import { Controller, Get, Post, Put, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { RoleService } from './role.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';

@Controller('roles')
@UseGuards(JwtAuthGuard, PermissionGuard)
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
  async create(@Body() body: any) {
    return this.roleService.create(body);
  }

  @Put(':id')
  @Permissions('role.manage')
  async update(@Param('id') id: string, @Body() body: any) {
    return this.roleService.update(id, body);
  }

  @Post(':id/clone')
  @Permissions('role.manage')
  async clone(@Param('id') id: string, @Body() body: any) {
    return this.roleService.clone(id, body);
  }

  @Delete(':id')
  @Permissions('role.manage')
  async remove(@Param('id') id: string) {
    return this.roleService.remove(id);
  }
}
