import { Controller, Get, Post, Put, Body, Param, Headers, Query, UseGuards } from '@nestjs/common';
import { PortalService } from './portal.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { isUuid } from '../../shared/utils/uuid.util';

@Controller('portal')
@UseGuards(JwtAuthGuard)
export class PortalController {
  constructor(private readonly portalService: PortalService) {}

  private resolveTenantId(user: any, headerTenantId?: string): string {
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    if (headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    return '';
  }

  @Get('profile')
  async getProfile(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getProfile(user.id, tenantId);
  }

  @Put('profile')
  async updateProfile(
    @CurrentUser() user: any,
    @Body() dto: { firstName?: string; lastName?: string; phone?: string; avatar?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.updateProfile(user.id, tenantId, dto);
  }

  @Get('dashboard')
  async getDashboard(
    @CurrentUser() user: any,
    @Query('clientDate') clientDate?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getDashboard(user.id, tenantId, clientDate);
  }

  @Post('attendance/clock-in')
  async clockIn(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.clockIn(user.id, tenantId, body);
  }

  @Post('attendance/clock-out')
  async clockOut(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.clockOut(user.id, tenantId, body);
  }

  @Post('attendance/break-start')
  async startBreak(
    @CurrentUser() user: any,
    @Body() body: { type?: 'LUNCH' | 'SHORT_BREAK'; [key: string]: any },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.startBreak(user.id, tenantId, body?.type || 'LUNCH', body);
  }

  @Post('attendance/break-end')
  async endBreak(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.endBreak(user.id, tenantId, body);
  }

  @Get('attendance/history')
  async getAttendanceHistory(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getAttendanceHistory(user.id, tenantId);
  }

  @Post('leave/apply')
  async applyLeave(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.applyLeave(user.id, tenantId, body);
  }

  @Get('leave/my-requests')
  async getMyLeaveRequests(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyLeaveRequests(user.id, tenantId);
  }

  @Get('leave/allocations')
  async getMyLeaveAllocations(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyLeaveAllocations(user.id, tenantId);
  }

  @Get('documents')
  async getMyDocuments(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyDocuments(user.id, tenantId);
  }

  @Get('assets')
  async getMyAssets(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyAssets(user.id, tenantId);
  }

  @Post('helpdesk/tickets')
  async createTicket(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.createTicket(user.id, tenantId, body);
  }

  @Get('helpdesk/tickets')
  async getMyTickets(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyTickets(user.id, tenantId);
  }

  @Get('approvals')
  async getApprovals(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getApprovals(tenantId);
  }

  @Put('approvals/:type/:id')
  async processApproval(
    @CurrentUser() user: any,
    @Param('type') type: 'leave' | 'ticket',
    @Param('id') id: string,
    @Body('status') status: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.processApproval(id, type, status, tenantId);
  }

  // ─── Timesheets ──────────────────────────────────────────────────────────
  @Get('timesheet')
  async getEmployeeTimesheets(
    @CurrentUser() user: any,
    @Query('month') month?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getEmployeeTimesheets(user.id, tenantId, month);
  }

  @Post('timesheet')
  async submitTimesheet(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.submitTimesheet(user.id, tenantId, body);
  }

  // ─── Subordinates ──────────────────────────────────────────────────────────
  @Get('subordinates')
  async getSubordinatesList(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getSubordinatesList(user.id, tenantId);
  }

  @Get('subordinates/clockins')
  async getSubordinateClockins(
    @CurrentUser() user: any,
    @Query('month') month?: string,
    @Query('date') date?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getSubordinateClockins(user.id, tenantId, month, date);
  }

  @Get('subordinates/timesheets')
  async getSubordinateTimesheets(
    @CurrentUser() user: any,
    @Query('month') month?: string,
    @Query('date') date?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getSubordinateTimesheets(user.id, tenantId, month, date);
  }

  @Get('subordinates/leaves')
  async getSubordinateLeaves(
    @CurrentUser() user: any,
    @Query('status') status?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getSubordinateLeaves(user.id, tenantId, status);
  }

  @Put('subordinates/leave-status')
  async updateSubordinateLeaveStatus(
    @CurrentUser() user: any,
    @Body() body: { requestId: string; status: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.updateSubordinateLeaveStatus(user.id, tenantId, body.requestId, body.status);
  }

  @Put('subordinates/timesheet-status')
  async updateSubordinateTimesheetStatus(
    @CurrentUser() user: any,
    @Body() body: { timesheetId: string; status: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.updateSubordinateTimesheetStatus(user.id, tenantId, body.timesheetId, body.status);
  }

  // ─── IT Infrastructure Console ──────────────────────────────────────────────
  @Get('it/assets')
  async getItAssetsOverview(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getItAssetsOverview(tenantId);
  }

  @Get('it/employees-assets')
  async getEmployeeAssetsList(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getEmployeeAssetsList(tenantId);
  }

  @Post('it/assets')
  async createItAsset(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.createItAsset(tenantId, body);
  }

  @Put('it/assets/:id/assign')
  async assignItAsset(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body('assignedToId') assignedToId: string | null,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.assignItAsset(tenantId, id, assignedToId);
  }

  @Get('it/helpdesk')
  async getItHelpdeskTickets(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getItHelpdeskTickets(tenantId);
  }

  @Put('it/helpdesk/:id/status')
  async updateItHelpdeskStatus(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body('status') status: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.updateItHelpdeskStatus(tenantId, id, status);
  }

  @Post('it/sso/kill-switch')
  async executeKillSwitch(
    @CurrentUser() user: any,
    @Body('email') email: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.executeKillSwitch(tenantId, email);
  }
}
