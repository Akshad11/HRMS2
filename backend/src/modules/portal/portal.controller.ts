import { Controller, Get, Post, Put, Delete, Body, Param, Headers, Query, Req, UseGuards, BadRequestException, ForbiddenException } from '@nestjs/common';
import { PortalService } from './portal.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { isUuid } from '../../shared/utils/uuid.util';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';
import { DocumentAuthorizationService } from './document-authorization.service';

@Controller('portal')
@UseGuards(JwtAuthGuard)
export class PortalController {
  constructor(
    private readonly portalService: PortalService,
    private readonly docAuthService: DocumentAuthorizationService,
  ) {}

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

  // ─── Leave & Attendance ──────────────────────────────────────────────────
  @Get('leave/my-requests')
  @Get('leave/requests')
  async getMyLeaveRequests(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyLeaveRequests(user.id, tenantId);
  }

  @Post('leave/apply')
  @Post('leave/requests')
  async applyLeave(
    @CurrentUser() user: any,
    @Body() dto: { leaveType?: string; leaveTypeId?: string; startDate: string; endDate: string; daysCount?: number; reason: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.applyLeave(user.id, tenantId, dto);
  }

  @Get('leave/allocations')
  async getMyLeaveAllocations(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyLeaveAllocations(user.id, tenantId);
  }

  // ─── Documents & Target Audiences ───────────────────────────────────────
  @Get('documents')
  async getMyDocuments(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('category') category?: string,
    @Query('status') status?: string,
    @Query('search') search?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyDocuments(user.id, tenantId, {
      page,
      limit,
      category,
      status,
      search,
      sortBy,
      sortOrder,
    });
  }

  @Get('documents/groups')
  async getDocumentGroups(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getDocumentGroups(tenantId);
  }

  @Post('documents/groups')
  async createDocumentGroup(
    @CurrentUser() user: any,
    @Body() dto: { name: string; description?: string; employeeIds?: string[] },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.createDocumentGroup(user.id, tenantId, dto);
  }

  @Put('documents/groups/:id')
  async updateDocumentGroup(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: { name?: string; description?: string; employeeIds?: string[] },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.updateDocumentGroup(user.id, tenantId, id, dto);
  }

  @Delete('documents/groups/:id')
  async archiveDocumentGroup(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.archiveDocumentGroup(user.id, tenantId, id);
  }

  @Get('documents/:id')
  async getDocumentById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    if (!isUuid(id)) {
      throw new BadRequestException('Document not found or unavailable');
    }
    const canView = await this.docAuthService.canViewDocument(user, id, tenantId);
    if (!canView) {
      throw new BadRequestException('Document not found or unavailable');
    }
    return this.portalService.getDocumentById(user.id, tenantId, id);
  }

  @Get('documents/:id/download')
  async downloadDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    if (!isUuid(id)) {
      throw new BadRequestException('Document not found or unavailable');
    }
    const canDownload = await this.docAuthService.canDownloadDocument(user, id, tenantId);
    if (!canDownload) {
      throw new BadRequestException('Document not found or unavailable');
    }
    const doc = await this.portalService.getDocumentById(user.id, tenantId, id);
    return {
      downloadUrl: normalizeFileUrl(doc.fileUrl),
      title: doc.title,
      fileSize: doc.fileSize,
    };
  }

  @Post('documents')
  async createDocument(
    @CurrentUser() user: any,
    @Body()
    dto: {
      title: string;
      description?: string;
      category?: string;
      fileUrl?: string;
      fileSize?: string;
      visibilityScope?: 'ALL' | 'TARGETED';
      status?: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
      targetEmployeeIds?: string[];
      targetGroupIds?: string[];
      targetDepartmentIds?: string[];
    },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.createDocument(user.id, tenantId, dto);
  }

  @Delete('documents/:id')
  async deleteDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    if (!isUuid(id)) {
      throw new BadRequestException('Document not found or access denied');
    }
    const canDelete = await this.docAuthService.canDeleteDocument(user, id, tenantId);
    if (!canDelete) {
      throw new BadRequestException('Document not found or access denied');
    }
    return this.portalService.deleteDocument(user.id, tenantId, id);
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
    @Req() req: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const ipAddress = (req?.headers?.['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req?.ip || undefined;
    return this.portalService.clockIn(user.id, tenantId, body, ipAddress);
  }

  @Post('attendance/regularize')
  async requestRegularization(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.requestRegularization(user.id, tenantId, body);
  }

  @Get('attendance/regularizations')
  async getMyRegularizations(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyRegularizations(user.id, tenantId);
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

  // ─── Legal Operations, Document Vault & Template Builder ───────────────────
  @Get('legal/overview')
  async getLegalOverview(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getLegalOverview(tenantId);
  }

  @Get('legal/vault')
  async getLegalVault(
    @CurrentUser() user: any,
    @Query('category') category?: string,
    @Query('search') search?: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getLegalVault(tenantId, category, search);
  }

  @Post('legal/vault')
  async addLegalVaultDocument(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.addLegalVaultDocument(tenantId, body);
  }

  @Delete('legal/vault/:id')
  async deleteLegalVaultDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.deleteLegalVaultDocument(tenantId, id);
  }

  @Get('legal/templates')
  async getLegalTemplates(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getLegalTemplates(tenantId);
  }

  @Post('legal/templates')
  async saveLegalTemplate(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.saveLegalTemplate(tenantId, body);
  }

  @Delete('legal/templates/:id')
  async deleteLegalTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.deleteLegalTemplate(tenantId, id);
  }

  @Post('legal/templates/:id/generate')
  async generateDocumentFromTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.generateDocumentFromTemplate(tenantId, id, body);
  }

  @Post('legal/workflows/execute')
  async executeLegalWorkflow(
    @CurrentUser() user: any,
    @Body() body: { actionName: string; details?: any },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.executeLegalWorkflow(tenantId, body);
  }

  // ─── Email Automation & HTML Email Builder ─────────────────────────────────
  @Get('email/templates')
  async getHtmlEmailTemplates(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getHtmlEmailTemplates(tenantId);
  }

  @Post('email/templates')
  async saveHtmlEmailTemplate(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.saveHtmlEmailTemplate(tenantId, body);
  }

  @Delete('email/templates/:id')
  async deleteHtmlEmailTemplate(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.deleteHtmlEmailTemplate(tenantId, id);
  }

  @Get('email/workflows')
  async getWorkflowEmailRules(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getWorkflowEmailRules(tenantId);
  }

  @Post('email/workflows')
  async saveWorkflowEmailRule(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.saveWorkflowEmailRule(tenantId, body);
  }

  @Delete('email/workflows/:id')
  async deleteWorkflowEmailRule(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.deleteWorkflowEmailRule(tenantId, id);
  }

  @Post('email/broadcast')
  async sendBroadcastEmail(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.sendBroadcastEmail(tenantId, body);
  }

  @Get('email/logs')
  async getEmailDispatchLogs(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getEmailDispatchLogs(tenantId);
  }

  // ─── Payroll, India Tax Declaration & Expense Reimbursements ─────────────
  @Get('payroll/payslips')
  async getMyPayslips(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyPayslips(user.id, tenantId);
  }

  @Get('payroll/tax-declaration')
  async getMyTaxDeclaration(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyTaxDeclaration(user.id, tenantId);
  }

  @Put('payroll/tax-declaration')
  async upsertMyTaxDeclaration(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.upsertMyTaxDeclaration(user.id, tenantId, body);
  }

  @Get('expenses')
  async getMyExpenseClaims(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.getMyExpenseClaims(user.id, tenantId);
  }

  @Post('expenses')
  async createExpenseClaim(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.portalService.createExpenseClaim(user.id, tenantId, body);
  }
}
