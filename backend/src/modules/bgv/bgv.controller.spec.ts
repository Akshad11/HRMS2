import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { BgvController, PublicBgvController } from './bgv.controller';
import { BgvService } from './bgv.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';

const allowGuard = { canActivate: () => true };
const TENANT_ID = '11111111-1111-1111-1111-111111111111';
const hrUser = { id: 'u-hr', tenantId: TENANT_ID, roles: ['hr_manager'] };

describe('BgvController & PublicBgvController (Link Builder, Expiry & Selective Re-Request)', () => {
  let adminCtrl: BgvController;
  let publicCtrl: PublicBgvController;
  let service: any;

  beforeEach(async () => {
    service = {
      listLinks: jest.fn().mockResolvedValue([]),
      createLink: jest.fn(),
      updateLink: jest.fn(),
      deleteLink: jest.fn(),
      getSubmissions: jest.fn(),
      verifySubmission: jest.fn(),
      deleteSubmission: jest.fn(),
      reRequestFields: jest.fn(),
      sendLinkEmail: jest.fn(),
      loginCandidateStandalone: jest.fn(),
      loginCandidateByToken: jest.fn(),
      getPublicForm: jest.fn(),
      submitPublicForm: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [BgvController, PublicBgvController],
      providers: [{ provide: BgvService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard).useValue(allowGuard)
      .overrideGuard(PermissionGuard).useValue(allowGuard)
      .compile();

    adminCtrl = module.get<BgvController>(BgvController);
    publicCtrl = module.get<PublicBgvController>(PublicBgvController);
  });

  it('POST /company/bgv/links - creates customized BGV link and handles empty fields error', async () => {
    service.createLink.mockResolvedValue({ id: 'bgv1', candidateUrl: 'https://hrms.rostryx.in/bgv/bgv_abc', emailSent: true });
    const res = await adminCtrl.createLink(hrUser, { candidateName: 'Priya', candidateEmail: 'p@x.com', formSchema: [{ key: 'pan', active: true }] });
    expect(res.candidateUrl).toContain('bgv_abc');

    service.createLink.mockRejectedValue(new BadRequestException('At least one active form field is required'));
    await expect(adminCtrl.createLink(hrUser, { candidateName: 'Priya', candidateEmail: 'p@x.com', formSchema: [] })).rejects.toThrow(BadRequestException);
  });

  it('PATCH /company/bgv/links/:id & DELETE /company/bgv/submissions/:subId - manages expiry and document deletion', async () => {
    service.updateLink.mockResolvedValue({ id: 'bgv1', status: 'Active' });
    expect((await adminCtrl.updateLink(hrUser, 'bgv1', { extendDays: 7 })).status).toBe('Active');

    service.deleteSubmission.mockResolvedValue({ deleted: true });
    expect((await adminCtrl.deleteSubmission(hrUser, 'sub1')).deleted).toBe(true);
  });

  it('POST /company/bgv/links/:id/re-request - selectively re-requests 1-2 fields', async () => {
    service.reRequestFields.mockResolvedValue({ link: { status: 'Partially_ReRequested' }, emailSent: true });
    const res = await adminCtrl.reRequestFields(hrUser, 'bgv1', { fieldKeys: ['pan_card_file', 'relieving_letter'], reason: 'Blurry scan' });
    expect(res.link.status).toBe('Partially_ReRequested');
  });

  it('GET/POST /public/bgv/:token - serves active/re-requested form, blocks expired/revoked, and accepts multipart files', async () => {
    service.getPublicForm.mockResolvedValue({ status: 'Partially_ReRequested', fields: [{ key: 'pan_card_file', type: 'file' }] });
    const form = await publicCtrl.getPublicForm('bgv_valid123');
    expect(form.fields).toHaveLength(1);

    service.getPublicForm.mockRejectedValue(new ForbiddenException('This BGV link has expired'));
    await expect(publicCtrl.getPublicForm('bgv_expired')).rejects.toThrow(ForbiddenException);

    const file: any = { fieldname: 'pan_card_file', originalname: 'pan.pdf', mimetype: 'application/pdf', size: 5000 };
    service.submitPublicForm.mockResolvedValue({ submitted: true, status: 'Submitted' });
    const sub = await publicCtrl.submitPublicForm('bgv_valid123', { pan_number: 'ABCDE1234F' }, [file], 'sess-123');
    expect(sub.submitted).toBe(true);

    service.submitPublicForm.mockRejectedValue(new ForbiddenException('Response already sent. Please contact HR.'));
    await expect(publicCtrl.submitPublicForm('bgv_valid123', { pan_number: 'ABCDE1234F' }, [file], 'sess-123')).rejects.toThrow(ForbiddenException);
  });

  it('POST /public/bgv/login & POST /public/bgv/:token/login - authenticates candidate without real User login', async () => {
    service.loginCandidateStandalone.mockResolvedValue({ sessionToken: 'sess-1', token: 'bgv_abc' });
    const s = await publicCtrl.loginStandalone({ email: 'c@x.com', password: 'Rstx@123' });
    expect(s.sessionToken).toBe('sess-1');

    service.loginCandidateByToken.mockRejectedValue(new ForbiddenException('Invalid BGV password.'));
    await expect(publicCtrl.loginByToken('bgv_abc', { email: 'c@x.com', password: 'wrong' })).rejects.toThrow(ForbiddenException);
  });
});
