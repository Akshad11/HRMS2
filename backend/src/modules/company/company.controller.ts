import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Headers,
  Query,
  UseGuards,
  UnauthorizedException,
} from '@nestjs/common';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import { isUuid } from '../../shared/utils/uuid.util';

@Controller('company')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) { }

  private resolveTenantId(
    user: any,
    headerTenantId?: string,
    queryTenantId?: string,
    requireTenant = true,
  ): string {
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    if (headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    if (queryTenantId && isUuid(queryTenantId)) return queryTenantId;
    if (requireTenant) {
      throw new UnauthorizedException('Tenant context is required.');
    }
    return '';
  }

  // ─── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('dashboard/stats')
  @Permissions('hr.manage', 'employees.view_all', 'attendance.view_all')
  async getDashboardStats(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    return this.companyService.getDashboardStats(tenantId);
  }

  // ─── Employees ─────────────────────────────────────────────────────────────
  @Get('employees')
  @Permissions('employees.view_all', 'hr.manage', 'legal.contracts', 'legal.manage', 'documents.view')
  async getEmployees(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
    @Query('status') status?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    return this.companyService.getEmployees(tenantId, status, page, limit);
  }

  @Post('employees')
  @Permissions('employees.create', 'hr.manage')
  async createEmployee(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createEmployee(tenantId, body);
  }

  @Get('employees/:id')
  @Permissions('employees.view_all', 'hr.manage', 'legal.contracts', 'legal.manage', 'documents.view')
  async getEmployeeById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmployeeById(tenantId, id);
  }

  @Put('employees/:id')
  @Permissions('employees.edit', 'hr.manage')
  async updateEmployee(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateEmployee(tenantId, id, body);
  }

  @Post('employees/:id/reset-password')
  @Permissions('employees.edit', 'hr.manage')
  async resetEmployeePassword(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { newPassword: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.resetEmployeePassword(tenantId, id, body.newPassword);
  }

  @Delete('employees/:id')
  @Permissions('employees.delete', 'hr.manage')
  async deleteEmployee(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteEmployee(tenantId, id);
  }

  // ─── Organization ──────────────────────────────────────────────────────────
  @Get('organization/departments')
  async getDepartments(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getDepartments(tenantId);
  }

  @Post('organization/departments')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async createDepartment(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDepartment(tenantId, body);
  }

  @Put('organization/departments/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async updateDepartment(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateDepartment(tenantId, id, body);
  }

  @Put('organization/departments/:id/permissions')
  @Permissions('hr.manage', 'role.manage')
  async updateDepartmentPermissions(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { permissions: string[] },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateDepartmentPermissions(tenantId, id, body.permissions);
  }

  @Delete('organization/departments/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async deleteDepartment(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteDepartment(tenantId, id);
  }

  @Get('organization/designations')
  async getDesignations(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getDesignations(tenantId);
  }

  @Post('organization/designations')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async createDesignation(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDesignation(tenantId, body);
  }

  @Put('organization/designations/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async updateDesignation(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateDesignation(tenantId, id, body);
  }

  @Delete('organization/designations/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async deleteDesignation(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteDesignation(tenantId, id);
  }

  @Get('organization/branches')
  async getBranches(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getBranches(tenantId);
  }

  @Post('organization/branches')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async createBranch(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createBranch(tenantId, body);
  }

  @Put('organization/branches/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async updateBranch(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateBranch(tenantId, id, body);
  }

  @Delete('organization/branches/:id')
  @Permissions('hr.manage', 'employees.edit', 'settings.update')
  async deleteBranch(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteBranch(tenantId, id);
  }

  // ─── Attendance ────────────────────────────────────────────────────────────
  @Get('attendance')
  @Permissions('attendance.view_all', 'hr.manage')
  async getAttendances(
    @CurrentUser() user: any,
    @Query('date') date?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('employeeId') employeeId?: string,
    @Query('departmentId') departmentId?: string,
    @Query('status') status?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAdminAttendances(tenantId, {
      date,
      startDate,
      endDate,
      employeeId,
      departmentId,
      status,
    });
  }

  // ─── Timesheets (HR View) ──────────────────────────────────────────────────
  @Get('timesheets')
  @Permissions('attendance.view_all', 'timesheet.approve', 'hr.manage')
  async getAllTimesheets(
    @CurrentUser() user: any,
    @Query('date') date?: string,
    @Query('month') month?: string,
    @Query('status') status?: string,
    @Query('employeeId') employeeId?: string,
    @Query('departmentId') departmentId?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAllTimesheets(tenantId, {
      date,
      month,
      status,
      employeeId,
      departmentId,
    });
  }

  @Put('timesheets/:id/status')
  @Permissions('timesheet.approve', 'attendance.configure', 'hr.manage')
  async updateTimesheetStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { status: string; notes?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateTimesheetStatus(tenantId, id, body.status, body.notes);
  }

  @Post('attendance')
  @Permissions('attendance.configure', 'hr.manage')
  async recordAttendance(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.recordAttendance(tenantId, body);
  }

  // ─── Leave & Holidays ──────────────────────────────────────────────────────
  @Get('leave')
  @Permissions('leave.view_all', 'hr.manage')
  async getLeaveRequests(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getLeaveRequests(tenantId);
  }

  @Post('leave')
  @Permissions('leave.assign', 'leave.configure', 'hr.manage')
  async createLeaveRequest(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createLeaveRequest(tenantId, body);
  }

  @Put('leave/:id/status')
  @Permissions('leave.approve', 'leave.configure', 'hr.manage')
  async updateLeaveStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body('status') status: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateLeaveStatus(tenantId, id, status);
  }

  @Get('leave/allocations')
  @Permissions('leave.view_all', 'hr.manage')
  async getLeaveAllocations(
    @CurrentUser() user: any,
    @Query('employeeId') employeeId?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getLeaveAllocations(tenantId, employeeId);
  }

  @Post('leave/allocations')
  @Permissions('leave.assign', 'leave.configure', 'hr.manage')
  async upsertLeaveAllocation(
    @CurrentUser() user: any,
    @Body() body: { employeeId?: string; departmentId?: string; leaveType?: string; allocatedDays?: number },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.upsertLeaveAllocation(tenantId, body);
  }

  @Delete('leave/allocations/:id')
  @Permissions('leave.assign', 'leave.configure', 'hr.manage')
  async deleteLeaveAllocation(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteLeaveAllocation(tenantId, id);
  }

  @Get('holidays')
  async getHolidays(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getHolidays(tenantId);
  }

  @Post('holidays')
  @Permissions('attendance.configure', 'leave.configure', 'hr.manage')
  async createHoliday(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createHoliday(tenantId, body);
  }

  @Delete('holidays/:id')
  @Permissions('attendance.configure', 'leave.configure', 'hr.manage')
  async deleteHoliday(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteHoliday(tenantId, id);
  }

  // ─── Shifts ────────────────────────────────────────────────────────────────
  @Get('shifts')
  async getShifts(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getShifts(tenantId);
  }

  @Post('shifts')
  @Permissions('attendance.configure', 'hr.manage')
  async createShift(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createShift(tenantId, body);
  }

  @Delete('shifts/:id')
  @Permissions('attendance.configure', 'hr.manage')
  async deleteShift(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteShift(tenantId, id);
  }

  @Put('employees/:id/shift')
  @Permissions('attendance.configure', 'hr.manage')
  async assignShiftToEmployee(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { shiftId: string | null },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.assignShiftToEmployee(tenantId, id, body.shiftId);
  }

  @Post('shifts/bulk-assign')
  @Permissions('attendance.configure', 'hr.manage')
  async bulkAssignShift(
    @CurrentUser() user: any,
    @Body() body: { employeeIds: string[]; shiftId: string | null },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.bulkAssignShift(tenantId, body.employeeIds, body.shiftId);
  }

  // ─── Payroll ───────────────────────────────────────────────────────────────
  @Get('payroll/config')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async getPayrollConfig(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getPayrollConfig(tenantId);
  }

  @Put('payroll/config')
  @Permissions('payroll.process', 'hr.manage')
  async updatePayrollConfig(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updatePayrollConfig(tenantId, body);
  }

  @Post('payroll/run')
  @Permissions('payroll.process', 'hr.manage')
  async runPayroll(
    @CurrentUser() user: any,
    @Body('month') month: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.runPayroll(tenantId, month);
  }

  @Get('payroll/runs')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async getPayrollRuns(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getPayrollRuns(tenantId);
  }

  @Get('payroll/preview')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async previewPayroll(
    @CurrentUser() user: any,
    @Query('month') month: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.previewPayroll(tenantId, month);
  }

  @Get('payroll/runs/:id/bank-advice')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async getBankAdvice(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getBankAdvice(tenantId, id);
  }

  @Get('payroll/expenses')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async getExpenseClaims(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getExpenseClaims(tenantId);
  }

  @Patch('payroll/expenses/:id')
  @Permissions('payroll.process', 'hr.manage')
  async reviewExpenseClaim(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body('status') status: 'Approved' | 'Rejected',
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.reviewExpenseClaim(tenantId, id, status);
  }

  @Get('payroll/adhoc')
  @Permissions('payroll.view_all', 'payroll.process', 'hr.manage')
  async getAdhocPayouts(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAdhocPayouts(tenantId);
  }

  @Post('payroll/adhoc')
  @Permissions('payroll.process', 'hr.manage')
  async createAdhocPayout(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createAdhocPayout(tenantId, body);
  }

  @Delete('payroll/adhoc/:id')
  @Permissions('payroll.process', 'hr.manage')
  async deleteAdhocPayout(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteAdhocPayout(tenantId, id);
  }

  // ─── Assets ────────────────────────────────────────────────────────────────
  @Get('assets')
  async getAssets(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAssets(tenantId);
  }

  @Post('assets')
  @Permissions('it.manage', 'asset.assign', 'hr.manage')
  async createAsset(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createAsset(tenantId, body);
  }

  @Put('assets/:id')
  @Permissions('it.manage', 'asset.assign', 'hr.manage')
  async updateAsset(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateAsset(tenantId, id, body);
  }

  @Delete('assets/:id')
  @Permissions('it.manage', 'asset.assign', 'hr.manage')
  async deleteAsset(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteAsset(tenantId, id);
  }

  // ─── Documents ─────────────────────────────────────────────────────────────
  @Get('documents')
  async getDocuments(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getDocuments(tenantId);
  }

  @Post('documents')
  @Permissions('documents.upload', 'hr.manage', 'legal.manage')
  async createDocument(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDocument(tenantId, body, user?.id);
  }

  @Put('documents/:id')
  @Permissions('documents.upload', 'hr.manage', 'legal.manage')
  async updateDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateDocument(tenantId, id, body);
  }

  @Delete('documents/:id')
  @Permissions('documents.delete', 'hr.manage', 'legal.manage')
  async deleteDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteDocument(tenantId, id);
  }

  // ─── Recruitment ───────────────────────────────────────────────────────────
  @Get('recruitment/jobs')
  async getJobOpenings(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getJobOpenings(tenantId);
  }

  @Post('recruitment/jobs')
  @Permissions('recruitment.manage', 'hr.manage')
  async createJobOpening(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createJobOpening(tenantId, body);
  }

  // ─── Performance ───────────────────────────────────────────────────────────
  @Get('performance')
  async getPerformanceReviews(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getPerformanceReviews(tenantId);
  }

  @Post('performance')
  @Permissions('hr.manage', 'performance.view')
  async createPerformanceReview(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createPerformanceReview(tenantId, body);
  }

  // ─── Helpdesk ──────────────────────────────────────────────────────────────
  @Get('helpdesk')
  async getHelpdeskTickets(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getHelpdeskTickets(tenantId);
  }

  @Post('helpdesk')
  async createHelpdeskTicket(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createHelpdeskTicket(tenantId, body);
  }

  @Put('helpdesk/:id')
  @Permissions('it.manage', 'hr.manage', 'helpdesk.view_all')
  async updateHelpdeskTicket(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateHelpdeskTicket(tenantId, id, body);
  }

  // ─── Announcements ─────────────────────────────────────────────────────────
  @Get('announcements')
  async getAnnouncements(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAnnouncements(tenantId);
  }

  @Post('announcements')
  @Permissions('announcements.manage', 'hr.manage')
  async createAnnouncement(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createAnnouncement(tenantId, body);
  }

  // ─── Audit Logs ───────────────────────────────────────────────────────────
  @Get('audit-logs')
  @Permissions('audit.export', 'hr.manage')
  async getAuditLogs(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAuditLogs(tenantId);
  }

  // ─── Branding & Settings ───────────────────────────────────────────────────
  @Public()
  @Get('branding')
  async getTenantBranding(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, undefined, false);
    return this.companyService.getTenantBranding(tenantId);
  }

  @Put('branding')
  @Permissions('settings.update', 'hr.manage')
  async updateTenantBranding(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateTenantBranding(tenantId, body);
  }

  // ─── Attendance Management ────────────────────────────────────────────────

  @Get('attendance/stats')
  @Permissions('attendance.view_all', 'hr.manage')
  async getAttendanceStats(
    @CurrentUser() user: any,
    @Query('date') date?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAttendanceStats(tenantId, date);
  }

  @Post('attendance/manual')
  @Permissions('attendance.configure', 'hr.manage')
  async markManualAttendance(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.markManualAttendance(tenantId, body);
  }

  @Post('attendance/bulk')
  @Permissions('attendance.configure', 'hr.manage')
  async bulkMarkAttendance(
    @CurrentUser() user: any,
    @Body() body: { employeeIds: string[]; date: string; status: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.bulkMarkAttendance(tenantId, body);
  }

  @Put('attendance/:id/regularize')
  @Permissions('attendance.approve', 'attendance.configure', 'hr.manage')
  async regularizeAttendance(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.regularizeAttendance(tenantId, id, body);
  }

  // ─── SMTP Credentials & Email Settings ─────────────────────────────────────
  @Get('smtp')
  @Permissions('email.templates', 'email.manage', 'settings.update', 'hr.manage')
  async getSmtpConfig(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getSmtpConfig(tenantId);
  }

  @Put('smtp')
  @Permissions('email.manage', 'settings.update', 'hr.manage')
  async updateSmtpConfig(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateSmtpConfig(tenantId, body);
  }

  @Post('smtp/test')
  @Permissions('email.manage', 'settings.update', 'hr.manage')
  async testSmtpConnection(
    @CurrentUser() user: any,
    @Body() body: { testEmail: string; host?: string; port?: number; username?: string; password?: string; encryption?: string; fromEmail?: string; fromName?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.testSmtpConnection(tenantId, body);
  }

  // ─── Email Templates & Management ──────────────────────────────────────────
  @Get('email-templates')
  @Permissions('email.templates', 'email.broadcast', 'email.manage', 'hr.manage')
  async getEmailTemplates(
    @CurrentUser() user: any,
    @Query('category') category?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmailTemplates(tenantId, category);
  }

  @Get('email-templates/:id')
  @Permissions('email.templates', 'email.broadcast', 'email.manage', 'hr.manage')
  async getEmailTemplateById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmailTemplateById(tenantId, id);
  }

  @Post('email-templates')
  @Permissions('email.templates', 'email.manage', 'hr.manage')
  async createEmailTemplate(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createEmailTemplate(tenantId, body);
  }

  @Put('email-templates/:id')
  @Permissions('email.templates', 'email.manage', 'hr.manage')
  async updateEmailTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateEmailTemplate(tenantId, id, body);
  }

  @Delete('email-templates/:id')
  @Permissions('email.templates', 'email.manage', 'hr.manage')
  async deleteEmailTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteEmailTemplate(tenantId, id);
  }

  @Post('email-templates/send')
  @Permissions('email.broadcast', 'email.templates', 'email.manage', 'hr.manage')
  async sendEmailToRecipient(
    @CurrentUser() user: any,
    @Body()
    body: {
      recipientEmail: string;
      recipientName?: string;
      templateId?: string;
      subject: string;
      body: string;
      variables?: Record<string, string>;
      cc?: string;
    },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.sendEmailToRecipient(tenantId, body);
  }

  @Post('email-templates/:id/test')
  @Permissions('email.templates', 'email.manage', 'hr.manage')
  async sendTestTemplateEmail(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { recipientEmail: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.sendTestTemplateEmail(tenantId, id, body);
  }

  // ─── Onboarding Tasks ──────────────────────────────────────────────────────
  @Get('onboarding')
  @Permissions('hr.manage', 'employees.view_all')
  async getOnboardingTasks(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getOnboardingTasks(tenantId);
  }

  @Post('onboarding')
  @Permissions('hr.manage', 'employees.create')
  async createOnboardingTask(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createOnboardingTask(tenantId, body);
  }

  @Put('onboarding/:id')
  @Permissions('hr.manage', 'employees.edit')
  async updateOnboardingTask(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateOnboardingTask(tenantId, id, body);
  }

  @Delete('onboarding/:id')
  @Permissions('hr.manage', 'employees.delete')
  async deleteOnboardingTask(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteOnboardingTask(tenantId, id);
  }

  // ─── Training Courses ──────────────────────────────────────────────────────
  @Get('training')
  @Permissions('hr.manage', 'training.view', 'employees.view_all')
  async getTrainingCourses(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getTrainingCourses(tenantId);
  }

  @Post('training')
  @Permissions('hr.manage')
  async createTrainingCourse(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createTrainingCourse(tenantId, body);
  }

  @Put('training/:id')
  @Permissions('hr.manage')
  async updateTrainingCourse(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateTrainingCourse(tenantId, id, body);
  }

  @Delete('training/:id')
  @Permissions('hr.manage')
  async deleteTrainingCourse(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteTrainingCourse(tenantId, id);
  }

  // ─── Approval Workflows ────────────────────────────────────────────────────
  @Get('workflows')
  @Permissions('hr.manage', 'settings.update')
  async getApprovalWorkflows(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getApprovalWorkflows(tenantId);
  }

  @Post('workflows')
  @Permissions('hr.manage', 'settings.update')
  async createApprovalWorkflow(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createApprovalWorkflow(tenantId, body);
  }

  @Put('workflows/:id')
  @Permissions('hr.manage', 'settings.update')
  async updateApprovalWorkflow(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateApprovalWorkflow(tenantId, id, body);
  }

  @Delete('workflows/:id')
  @Permissions('hr.manage', 'settings.update')
  async deleteApprovalWorkflow(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteApprovalWorkflow(tenantId, id);
  }

  // ─── Statutory PII, Bulk Import, Expiry Alerts, Digital Letters & F&F ──────
  @Post('employees/bulk-import')
  @Permissions('employees.create', 'hr.manage')
  async bulkImportEmployees(
    @CurrentUser() user: any,
    @Body() body: { rows: any[]; dryRun?: boolean },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.bulkImportEmployees(tenantId, body.rows, Boolean(body.dryRun));
  }

  @Put('employees/:id/statutory')
  @Permissions('employees.edit', 'hr.manage')
  async updateEmployeeStatutory(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateEmployeeStatutory(tenantId, id, user.id, body);
  }

  @Get('employees/:id/statutory/reveal')
  @Permissions('employees.edit', 'hr.manage')
  async revealEmployeeStatutory(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.revealEmployeeStatutory(tenantId, id, user.id);
  }

  @Get('alerts/expiries')
  @Permissions('hr.manage', 'employees.view_all', 'documents.view')
  async getExpiryAlerts(
    @CurrentUser() user: any,
    @Query('days') days?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getExpiryAlerts(tenantId, days ? Number(days) : 30);
  }

  @Post('employees/:id/letters')
  @Permissions('hr.manage', 'employees.edit', 'documents.upload')
  async generateEmployeeLetter(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { type: 'OFFER_LETTER' | 'APPOINTMENT_LETTER' | 'RELIEVING_LETTER' },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.generateEmployeeLetter(tenantId, id, user.id, body.type);
  }

  @Get('employees/:id/exit-clearances')
  @Permissions('hr.manage', 'employees.view_all')
  async getExitClearances(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getExitClearances(tenantId, id);
  }

  @Post('employees/:id/exit-clearances')
  @Permissions('hr.manage', 'employees.edit')
  async createExitClearance(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { department?: string; remarks?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createExitClearance(tenantId, id, body);
  }

  @Patch('exit-clearances/:clearanceId')
  @Permissions('hr.manage', 'employees.edit')
  async updateExitClearance(
    @CurrentUser() user: any,
    @Param('clearanceId') clearanceId: string,
    @Body() body: { status?: string; remarks?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateExitClearance(tenantId, clearanceId, user.id, body);
  }

  // ─── Biometric Devices & Punch Ingestion ───────────────────────────────────
  @Get('biometric/devices')
  @Permissions('attendance.configure', 'hr.manage')
  async getBiometricDevices(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getBiometricDevices(tenantId);
  }

  @Post('biometric/devices')
  @Permissions('attendance.configure', 'hr.manage')
  async createBiometricDevice(
    @CurrentUser() user: any,
    @Body() body: { name: string; serialNumber: string; branchId?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createBiometricDevice(tenantId, body);
  }

  @Delete('biometric/devices/:id')
  @Permissions('attendance.configure', 'hr.manage')
  async deleteBiometricDevice(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteBiometricDevice(tenantId, id);
  }

  @Public()
  @Post('biometric/punch')
  async ingestBiometricPunch(
    @Headers('x-device-key') deviceKey: string,
    @Body() body: { employeeCode: string; punchTimeIso?: string; direction?: 'IN' | 'OUT' },
  ) {
    return this.companyService.ingestBiometricPunch(deviceKey, body);
  }

  // ─── Regularization Requests ───────────────────────────────────────────────
  @Get('attendance/regularizations')
  @Permissions('attendance.view_all', 'attendance.approve', 'hr.manage')
  async getRegularizationRequests(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getRegularizationRequests(tenantId);
  }

  @Patch('attendance/regularizations/:id')
  @Permissions('attendance.approve', 'attendance.configure', 'hr.manage')
  async reviewRegularizationRequest(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { status: 'Approved' | 'Rejected' },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.reviewRegularizationRequest(tenantId, id, user.id, body.status);
  }
}

