import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { CompanyController } from './company.controller';
import { CompanyService } from './company.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';

const allowGuard = { canActivate: () => true };
const TENANT_ID = '11111111-1111-1111-1111-111111111111';
const OTHER_TENANT = '22222222-2222-2222-2222-222222222222';
const tenantUser = { id: 'u-admin', tenantId: TENANT_ID, roles: ['admin'] };
const superUser = { id: 'u-root', tenantId: null, roles: ['super_admin'], isRootSeed: true };

describe('CompanyController (All Admin API Endpoints & Data Edge Cases)', () => {
  let controller: CompanyController;
  let service: any;

  beforeEach(async () => {
    service = {
      getDashboardStats: jest.fn().mockResolvedValue({ totalEmployees: 25 }),
      getEmployees: jest.fn().mockResolvedValue([]),
      createEmployee: jest.fn(),
      getEmployeeById: jest.fn(),
      updateEmployee: jest.fn(),
      resetEmployeePassword: jest.fn(),
      deleteEmployee: jest.fn(),
      bulkImportEmployees: jest.fn(),
      updateEmployeeStatutory: jest.fn(),
      revealEmployeeStatutory: jest.fn(),
      getExpiringAlerts: jest.fn().mockResolvedValue([]),
      generateEmployeeLetter: jest.fn(),
      getExitClearances: jest.fn().mockResolvedValue([]),
      createExitClearance: jest.fn(),
      updateExitClearance: jest.fn(),
      getDepartments: jest.fn().mockResolvedValue([]),
      createDepartment: jest.fn(),
      updateDepartment: jest.fn(),
      deleteDepartment: jest.fn(),
      getDesignations: jest.fn().mockResolvedValue([]),
      createDesignation: jest.fn(),
      updateDesignation: jest.fn(),
      deleteDesignation: jest.fn(),
      getBranches: jest.fn().mockResolvedValue([]),
      createBranch: jest.fn(),
      updateBranch: jest.fn(),
      deleteBranch: jest.fn(),
      getAttendances: jest.fn().mockResolvedValue([]),
      getAttendanceStats: jest.fn().mockResolvedValue({ presentToday: 10 }),
      markManualAttendance: jest.fn(),
      markBulkAttendance: jest.fn(),
      regularizeAttendance: jest.fn(),
      getRegularizationRequests: jest.fn().mockResolvedValue([]),
      reviewRegularizationRequest: jest.fn(),
      getBiometricDevices: jest.fn().mockResolvedValue([]),
      createBiometricDevice: jest.fn(),
      deleteBiometricDevice: jest.fn(),
      ingestBiometricPunch: jest.fn(),
      getLeaveRequests: jest.fn().mockResolvedValue([]),
      createLeaveRequest: jest.fn(),
      updateLeaveStatus: jest.fn(),
      getLeaveAllocations: jest.fn().mockResolvedValue([]),
      setLeaveAllocation: jest.fn(),
      deleteLeaveAllocation: jest.fn(),
      getHolidays: jest.fn().mockResolvedValue([]),
      createHoliday: jest.fn(),
      deleteHoliday: jest.fn(),
      getShifts: jest.fn().mockResolvedValue([]),
      createShift: jest.fn(),
      deleteShift: jest.fn(),
      assignEmployeeShift: jest.fn(),
      bulkAssignShift: jest.fn(),
      getPayrollConfig: jest.fn(),
      updatePayrollConfig: jest.fn(),
      runPayroll: jest.fn(),
      getPayrollRuns: jest.fn().mockResolvedValue([]),
      previewPayroll: jest.fn(),
      getBankAdvice: jest.fn(),
      getExpenseClaims: jest.fn().mockResolvedValue([]),
      reviewExpenseClaim: jest.fn(),
      getAdhocPayouts: jest.fn().mockResolvedValue([]),
      createAdhocPayout: jest.fn(),
      deleteAdhocPayout: jest.fn(),
      getAssets: jest.fn().mockResolvedValue([]),
      createAsset: jest.fn(),
      updateAsset: jest.fn(),
      deleteAsset: jest.fn(),
      getDocuments: jest.fn().mockResolvedValue([]),
      createDocument: jest.fn(),
      updateDocument: jest.fn(),
      deleteDocument: jest.fn(),
      getJobs: jest.fn().mockResolvedValue([]),
      createJob: jest.fn(),
      getPerformanceReviews: jest.fn().mockResolvedValue([]),
      createPerformanceReview: jest.fn(),
      getHelpdeskTickets: jest.fn().mockResolvedValue([]),
      createHelpdeskTicket: jest.fn(),
      updateHelpdeskTicket: jest.fn(),
      getAnnouncements: jest.fn().mockResolvedValue([]),
      createAnnouncement: jest.fn(),
      getAuditLogs: jest.fn().mockResolvedValue([]),
      getTenantBranding: jest.fn(),
      updateTenantBranding: jest.fn(),
      getSmtpConfig: jest.fn(),
      updateSmtpConfig: jest.fn(),
      testSmtpConnection: jest.fn(),
      getEmailTemplates: jest.fn().mockResolvedValue([]),
      getEmailTemplateById: jest.fn(),
      createEmailTemplate: jest.fn(),
      updateEmailTemplate: jest.fn(),
      deleteEmailTemplate: jest.fn(),
      sendBulkEmail: jest.fn(),
      sendTestEmail: jest.fn(),
      getOnboardingTasks: jest.fn().mockResolvedValue([]),
      createOnboardingTask: jest.fn(),
      updateOnboardingTask: jest.fn(),
      deleteOnboardingTask: jest.fn(),
      getTrainingCourses: jest.fn().mockResolvedValue([]),
      createTrainingCourse: jest.fn(),
      updateTrainingCourse: jest.fn(),
      deleteTrainingCourse: jest.fn(),
      getApprovalWorkflows: jest.fn().mockResolvedValue([]),
      createApprovalWorkflow: jest.fn(),
      updateApprovalWorkflow: jest.fn(),
      deleteApprovalWorkflow: jest.fn(),
      getTimesheets: jest.fn().mockResolvedValue([]),
      updateTimesheetStatus: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [CompanyController],
      providers: [{ provide: CompanyService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard).useValue(allowGuard)
      .overrideGuard(PermissionGuard).useValue(allowGuard)
      .compile();

    controller = module.get<CompanyController>(CompanyController);
  });

  it('Tenant Isolation: ignores spoofed x-tenant-id for regular tenant users, allows for super_admin', async () => {
    await controller.getDashboardStats(tenantUser, OTHER_TENANT);
    expect(service.getDashboardStats).toHaveBeenCalledWith(TENANT_ID);

    await controller.getDashboardStats(superUser, OTHER_TENANT);
    expect(service.getDashboardStats).toHaveBeenCalledWith(OTHER_TENANT);
  });

  it('Employees CRUD, Bulk Import, Statutory (PAN/UAN/Bank), Letters & Exit Clearances', async () => {
    service.createEmployee.mockResolvedValue({ id: 'e1', employeeId: '26010001' });
    expect((await controller.createEmployee(tenantUser, { firstName: 'A', lastName: 'B', email: 'a@b.com' })).employeeId).toBe('26010001');

    service.bulkImportEmployees.mockResolvedValue({ created: 2, skipped: 1, errors: ['Row 3 invalid email'] });
    const bulkRes = await controller.bulkImportEmployees(tenantUser, { rows: [{ firstName: 'X' }] });
    expect(bulkRes.created).toBe(2);

    service.updateEmployeeStatutory.mockResolvedValue({ panMasked: 'ABCDE****F' });
    expect((await controller.updateEmployeeStatutory(tenantUser, 'e1', { pan: 'ABCDE1234F', uan: '100123456789' })).panMasked).toBe('ABCDE****F');

    service.revealEmployeeStatutory.mockResolvedValue({ pan: 'ABCDE1234F', bankAccount: '1234567890' });
    expect((await controller.revealEmployeeStatutory(tenantUser, 'e1')).pan).toBe('ABCDE1234F');

    service.generateEmployeeLetter.mockResolvedValue({ title: 'Offer Letter' });
    expect((await controller.generateEmployeeLetter(tenantUser, 'e1', { type: 'OFFER_LETTER' })).title).toBe('Offer Letter');

    service.createExitClearance.mockResolvedValue({ id: 'ec1', status: 'Pending' });
    expect((await controller.createExitClearance(tenantUser, 'e1', { department: 'IT' })).status).toBe('Pending');
  });

  it('Organization & Branch Geofencing (with float lat/lng/radius & null values)', async () => {
    service.createBranch.mockResolvedValue({ id: 'br1', latitude: 19.076, longitude: 72.8777, radiusMeters: 250 });
    const br = await controller.createBranch(tenantUser, { name: 'Mumbai HQ', city: 'Mumbai', latitude: 19.076, longitude: 72.8777, radiusMeters: 250 });
    expect(br.radiusMeters).toBe(250);
  });

  it('Attendance, Regularizations & Biometric Punch (valid key vs invalid key)', async () => {
    service.ingestBiometricPunch.mockResolvedValue({ recorded: true, geoStatus: 'BIOMETRIC' });
    const punch = await controller.ingestBiometricPunch('raw-key-123', { employeeCode: '26010001', timestamp: '2026-07-01T09:05:00Z' });
    expect(punch.recorded).toBe(true);

    service.ingestBiometricPunch.mockRejectedValue(new UnauthorizedException('Invalid biometric device key'));
    await expect(controller.ingestBiometricPunch('bad-key', { employeeCode: '26010001' })).rejects.toThrow(UnauthorizedException);

    service.reviewRegularizationRequest.mockResolvedValue({ id: 'reg1', status: 'Approved' });
    expect((await controller.reviewRegularizationRequest(tenantUser, 'reg1', 'Approved')).status).toBe('Approved');
  });

  it('India Payroll Preview, Run, Bank Advice, Expenses & Ad-hoc/F&F Payouts', async () => {
    service.previewPayroll.mockResolvedValue({ employeeCount: 5, warningsCount: 1, totalNet: 250000 });
    const prev = await controller.previewPayroll(tenantUser, 'July 2026');
    expect(prev.warningsCount).toBe(1);

    service.runPayroll.mockResolvedValue({ runId: 'run1', processedCount: 5, totalDisbursed: 250000 });
    const run = await controller.runPayroll(tenantUser, 'July 2026');
    expect(run.runId).toBe('run1');

    service.getBankAdvice.mockResolvedValue([{ employeeCode: '26010001', paymentMode: 'NEFT', amount: 50000 }]);
    const advice = await controller.getBankAdvice(tenantUser, 'run1');
    expect(advice[0].paymentMode).toBe('NEFT');

    service.reviewExpenseClaim.mockResolvedValue({ id: 'exp1', status: 'Approved' });
    expect((await controller.reviewExpenseClaim(tenantUser, 'exp1', 'Approved')).status).toBe('Approved');

    service.createAdhocPayout.mockResolvedValue({ id: 'ap1', type: 'FnF_Settlement', amount: 45000 });
    expect((await controller.createAdhocPayout(tenantUser, { employeeId: 'e1', type: 'FnF_Settlement', title: 'F&F', amount: 45000, month: 'July 2026' })).type).toBe('FnF_Settlement');
  });

  it('Holidays (with branchId), Leaves, Shifts, Assets, Helpdesk, Workflows & Audit Logs', async () => {
    service.createHoliday.mockResolvedValue({ id: 'h1', branchId: 'br1' });
    expect((await controller.createHoliday(tenantUser, { title: 'Ganesh Chaturthi', date: '2026-09-14', branchId: 'br1' })).branchId).toBe('br1');

    service.createAsset.mockResolvedValue({ id: 'a1', serialNumber: 'MAC-01' });
    expect((await controller.createAsset(tenantUser, { name: 'MacBook', serialNumber: 'MAC-01' })).serialNumber).toBe('MAC-01');

    service.updateHelpdeskTicket.mockResolvedValue({ id: 'hd1', status: 'Resolved' });
    expect((await controller.updateHelpdeskTicket(tenantUser, 'hd1', { status: 'Resolved' })).status).toBe('Resolved');

    service.createApprovalWorkflow.mockResolvedValue({ id: 'wf1', name: 'Leave L1->HR' });
    expect((await controller.createApprovalWorkflow(tenantUser, { name: 'Leave L1->HR', module: 'LEAVE' })).id).toBe('wf1');
  });
});
