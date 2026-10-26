import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Headers,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import { isUuid } from '../../shared/utils/uuid.util';

@Controller('company')
@UseGuards(JwtAuthGuard)
export class CompanyController {
  constructor(private readonly companyService: CompanyService) {}

  private resolveTenantId(user: any, headerTenantId?: string, queryTenantId?: string): string {
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    if (headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    if (queryTenantId && isUuid(queryTenantId)) return queryTenantId;
    return '';
  }

  // ─── Dashboard Stats ───────────────────────────────────────────────────────
  @Get('dashboard/stats')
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
  async getEmployees(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Query('tenantId') queryTenantId?: string,
    @Query('status') status?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId, queryTenantId);
    return this.companyService.getEmployees(tenantId, status);
  }

  @Post('employees')
  async createEmployee(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createEmployee(tenantId, body);
  }

  @Get('employees/:id')
  async getEmployeeById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmployeeById(tenantId, id);
  }

  @Put('employees/:id')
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
  async createDepartment(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDepartment(tenantId, body);
  }

  @Put('organization/departments/:id')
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
  async createDesignation(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDesignation(tenantId, body);
  }

  @Put('organization/designations/:id')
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
  async createBranch(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createBranch(tenantId, body);
  }

  @Put('organization/branches/:id')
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
  async getLeaveRequests(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getLeaveRequests(tenantId);
  }

  @Post('leave')
  async createLeaveRequest(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createLeaveRequest(tenantId, body);
  }

  @Put('leave/:id/status')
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
  async getLeaveAllocations(
    @CurrentUser() user: any,
    @Query('employeeId') employeeId?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getLeaveAllocations(tenantId, employeeId);
  }

  @Post('leave/allocations')
  async upsertLeaveAllocation(
    @CurrentUser() user: any,
    @Body() body: { employeeId?: string; departmentId?: string; leaveType?: string; allocatedDays?: number },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.upsertLeaveAllocation(tenantId, body);
  }

  @Delete('leave/allocations/:id')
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
  async createHoliday(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createHoliday(tenantId, body);
  }

  @Delete('holidays/:id')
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
  async createShift(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createShift(tenantId, body);
  }

  @Delete('shifts/:id')
  async deleteShift(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteShift(tenantId, id);
  }

  @Put('employees/:id/shift')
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
  async getPayrollConfig(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getPayrollConfig(tenantId);
  }

  @Put('payroll/config')
  async updatePayrollConfig(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updatePayrollConfig(tenantId, body);
  }

  @Post('payroll/run')
  async runPayroll(
    @CurrentUser() user: any,
    @Body('month') month: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.runPayroll(tenantId, month);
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
  async createAsset(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createAsset(tenantId, body);
  }

  @Put('assets/:id')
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
  async createDocument(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createDocument(tenantId, body, user?.id);
  }

  @Put('documents/:id')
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
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getTenantBranding(tenantId);
  }

  @Put('branding')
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
  async getAttendanceStats(
    @CurrentUser() user: any,
    @Query('date') date?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getAttendanceStats(tenantId, date);
  }

  @Post('attendance/manual')
  async markManualAttendance(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.markManualAttendance(tenantId, body);
  }

  @Post('attendance/bulk')
  async bulkMarkAttendance(
    @CurrentUser() user: any,
    @Body() body: { employeeIds: string[]; date: string; status: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.bulkMarkAttendance(tenantId, body);
  }

  @Put('attendance/:id/regularize')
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
  async getSmtpConfig(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getSmtpConfig(tenantId);
  }

  @Put('smtp')
  async updateSmtpConfig(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.updateSmtpConfig(tenantId, body);
  }

  @Post('smtp/test')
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
  async getEmailTemplates(
    @CurrentUser() user: any,
    @Query('category') category?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmailTemplates(tenantId, category);
  }

  @Get('email-templates/:id')
  async getEmailTemplateById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.getEmailTemplateById(tenantId, id);
  }

  @Post('email-templates')
  async createEmailTemplate(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.createEmailTemplate(tenantId, body);
  }

  @Put('email-templates/:id')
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
  async deleteEmailTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.deleteEmailTemplate(tenantId, id);
  }

  @Post('email-templates/send')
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
  async sendTestTemplateEmail(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { recipientEmail: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.companyService.sendTestTemplateEmail(tenantId, id, body);
  }
}

