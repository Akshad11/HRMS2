import { Test, TestingModule } from '@nestjs/testing';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { EmployeeDocumentController } from './employee-document.controller';
import { EmployeeDocumentService } from './employee-document.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';

const allowGuard = { canActivate: () => true };
const TENANT_ID = '11111111-1111-1111-1111-111111111111';
const hrUser = { id: 'u-hr', tenantId: TENANT_ID, roles: ['hr_manager'], permissions: ['hr.manage'] };
const mockReq: any = { headers: { 'x-forwarded-for': '198.51.100.2', 'user-agent': 'JestTest' }, socket: {} };

describe('EmployeeDocumentController (BGV, Dossiers, Upload & Verification)', () => {
  let controller: EmployeeDocumentController;
  let service: any;

  beforeEach(async () => {
    service = {
      getStats: jest.fn().mockResolvedValue({ totalDocuments: 12, pendingVerification: 3 }),
      getDocuments: jest.fn().mockResolvedValue({ data: [], total: 0 }),
      getEmployeeDossier: jest.fn().mockResolvedValue([]),
      getDocumentById: jest.fn(),
      downloadDocument: jest.fn(),
      createDocument: jest.fn(),
      verifyDocument: jest.fn(),
      acknowledgeDocument: jest.fn(),
      deleteDocument: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [EmployeeDocumentController],
      providers: [{ provide: EmployeeDocumentService, useValue: service }],
    })
      .overrideGuard(JwtAuthGuard).useValue(allowGuard)
      .overrideGuard(PermissionGuard).useValue(allowGuard)
      .compile();

    controller = module.get<EmployeeDocumentController>(EmployeeDocumentController);
  });

  it('GET /employee-documents/stats/overview & paginated GET /employee-documents', async () => {
    expect((await controller.getStats(hrUser)).pendingVerification).toBe(3);
    await controller.getDocuments(hrUser, 1, 20, undefined, 'BGV', undefined, undefined, 'PENDING_REVIEW');
    expect(service.getDocuments).toHaveBeenCalledWith(hrUser, TENANT_ID, expect.objectContaining({ category: 'BGV', verificationStatus: 'PENDING_REVIEW' }));
  });

  it('POST /employee-documents - uploads native file buffer cleanly', async () => {
    const fakeFile: any = { originalname: 'bgv_report.pdf', mimetype: 'application/pdf', size: 102400, buffer: Buffer.from('%PDF') };
    service.createDocument.mockResolvedValue({ id: 'doc1', category: 'BGV', verificationStatus: 'PENDING_REVIEW' });

    const res = await controller.createDocument(hrUser, { employeeId: 'e1', title: 'BGV Check', category: 'BGV' } as any, fakeFile, mockReq);
    expect(service.createDocument).toHaveBeenCalledWith(hrUser, TENANT_ID, expect.any(Object), '198.51.100.2', 'JestTest', fakeFile);
    expect(res.id).toBe('doc1');
  });

  it('PATCH /employee-documents/:id/verify - supports VERIFIED & REJECTED with reason', async () => {
    service.verifyDocument.mockResolvedValue({ id: 'doc1', verificationStatus: 'VERIFIED' });
    expect((await controller.verifyDocument(hrUser, 'doc1', { verificationStatus: 'VERIFIED' } as any, mockReq)).verificationStatus).toBe('VERIFIED');

    service.verifyDocument.mockResolvedValue({ id: 'doc1', verificationStatus: 'REJECTED', rejectionReason: 'Blurry scan' });
    const rejected = await controller.verifyDocument(hrUser, 'doc1', { verificationStatus: 'REJECTED', rejectionReason: 'Blurry scan' } as any, mockReq);
    expect(rejected.rejectionReason).toBe('Blurry scan');
  });

  it('GET /employee-documents/:id/download - returns downloadUrl and enforces clearance', async () => {
    service.downloadDocument.mockResolvedValue({ downloadUrl: '/uploads/bgv.pdf', fileName: 'bgv.pdf' });
    const dl = await controller.downloadDocument(hrUser, 'doc1', mockReq);
    expect(dl.downloadUrl).toBe('/uploads/bgv.pdf');

    service.downloadDocument.mockRejectedValue(new ForbiddenException('Insufficient clearance'));
    await expect(controller.downloadDocument(hrUser, 'doc-secret', mockReq)).rejects.toThrow(ForbiddenException);
  });

  it('POST /employee-documents/:id/acknowledge & DELETE /employee-documents/:id', async () => {
    service.acknowledgeDocument.mockResolvedValue({ acknowledgmentStatus: 'ACKNOWLEDGED' });
    expect((await controller.acknowledgeDocument(hrUser, 'doc1', { signature: 'Alex' } as any, mockReq)).acknowledgmentStatus).toBe('ACKNOWLEDGED');

    service.deleteDocument.mockRejectedValue(new NotFoundException('Document not found'));
    await expect(controller.deleteDocument(hrUser, 'missing-id', mockReq)).rejects.toThrow(NotFoundException);
  });
});
