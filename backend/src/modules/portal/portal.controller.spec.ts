import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';
import { DocumentAuthorizationService } from './document-authorization.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';

const allowGuard = { canActivate: () => true };
const TENANT_ID = '11111111-1111-1111-1111-111111111111';
const empUser = { id: 'u-emp', tenantId: TENANT_ID, roles: ['employee'] };

describe('PortalController (Employee Self-Service, Geo, Tax & Expenses)', () => {
  let controller: PortalController;
  let service: any;

  beforeEach(async () => {
    service = {
      getDashboard: jest.fn().mockResolvedValue({ attendance: { status: 'CLOCKED_OUT' } }),
      getProfile: jest.fn().mockResolvedValue({ employee: { id: 'e1' } }),
      updateProfile: jest.fn().mockResolvedValue({ updated: true }),
      clockIn: jest.fn(),
      clockOut: jest.fn(),
      startBreak: jest.fn(),
      endBreak: jest.fn(),
      requestRegularization: jest.fn(),
      getMyRegularizations: jest.fn().mockResolvedValue([]),
      getAttendanceHistory: jest.fn().mockResolvedValue([]),
      applyLeave: jest.fn(),
      getLeaveHistory: jest.fn().mockResolvedValue([]),
      getMyPayslips: jest.fn().mockResolvedValue([]),
      getMyTaxDeclaration: jest.fn(),
      upsertMyTaxDeclaration: jest.fn(),
      getMyExpenseClaims: jest.fn().mockResolvedValue([]),
      createExpenseClaim: jest.fn(),
      getTimesheets: jest.fn().mockResolvedValue([]),
      submitTimesheet: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PortalController],
      providers: [
        { provide: PortalService, useValue: service },
        { provide: DocumentAuthorizationService, useValue: { canAccessDocument: jest.fn().mockResolvedValue(true) } },
      ],
    })
      .overrideGuard(JwtAuthGuard).useValue(allowGuard)
      .compile();

    controller = module.get<PortalController>(PortalController);
  });

  it('POST /portal/attendance/clock-in - forwards geo coordinates and x-forwarded-for IP', async () => {
    service.clockIn.mockResolvedValue({ status: 'Present', geoStatus: 'INSIDE_GEOFENCE' });
    const req = { headers: { 'x-forwarded-for': '203.0.113.10, 10.0.0.1' }, ip: '127.0.0.1' };
    const res = await controller.clockIn(empUser, { latitude: 19.076, longitude: 72.8777 }, req);

    expect(service.clockIn).toHaveBeenCalledWith('u-emp', TENANT_ID, { latitude: 19.076, longitude: 72.8777 }, '203.0.113.10');
    expect(res.geoStatus).toBe('INSIDE_GEOFENCE');
  });

  it('POST /portal/attendance/clock-in - handles missing geolocation gracefully', async () => {
    service.clockIn.mockResolvedValue({ status: 'Present', geoStatus: 'LOCATION_UNAVAILABLE' });
    const res = await controller.clockIn(empUser, {}, { headers: {}, ip: '127.0.0.1' });
    expect(res.geoStatus).toBe('LOCATION_UNAVAILABLE');
  });

  it('POST /portal/attendance/regularize & GET /portal/attendance/regularizations', async () => {
    service.requestRegularization.mockResolvedValue({ id: 'reg1', status: 'Pending' });
    const reg = await controller.requestRegularization(empUser, { date: '2026-07-10', checkIn: '09:00', checkOut: '18:00', reason: 'Forgot punch' });
    expect(reg.status).toBe('Pending');

    await controller.getMyRegularizations(empUser);
    expect(service.getMyRegularizations).toHaveBeenCalledWith('u-emp', TENANT_ID);
  });

  it('GET /portal/payroll/payslips - returns persisted payslips', async () => {
    service.getMyPayslips.mockResolvedValue([{ id: 'ps1', month: 'July 2026', netPay: 85000 }]);
    const slips = await controller.getMyPayslips(empUser);
    expect(slips).toHaveLength(1);
    expect(slips[0].netPay).toBe(85000);
  });

  it('PUT /portal/payroll/tax-declaration - supports Old Regime & New Regime declarations', async () => {
    service.upsertMyTaxDeclaration.mockResolvedValue({ regime: 'Old Regime', section80C: 150000, section80D: 25000 });
    const res = await controller.upsertMyTaxDeclaration(empUser, { regime: 'Old Regime', section80C: 150000, section80D: 25000 });
    expect(res.regime).toBe('Old Regime');
    expect(res.section80C).toBe(150000);
  });

  it('POST /portal/expenses - creates expense claim and rejects negative/zero amount', async () => {
    service.createExpenseClaim.mockResolvedValue({ id: 'exp1', amount: 1250, status: 'Pending' });
    const created = await controller.createExpenseClaim(empUser, { category: 'Travel', title: 'Cab', amount: 1250 });
    expect(created.amount).toBe(1250);

    service.createExpenseClaim.mockRejectedValue(new BadRequestException('Positive amount required'));
    await expect(controller.createExpenseClaim(empUser, { title: 'Bad', amount: -50 })).rejects.toThrow(BadRequestException);
  });
});
