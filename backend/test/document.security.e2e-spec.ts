import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { AppModule } from '../src/app.module';
import { PortalService } from '../src/modules/portal/portal.service';
import { DocumentAuthorizationService } from '../src/modules/portal/document-authorization.service';
import { DatabaseService } from '../src/database/database.service';

describe('Document View Categories, Audience Targeting & Security Authorization E2E', () => {
  let app: INestApplication;
  let portalService: PortalService;
  let docAuthService: DocumentAuthorizationService;
  let db: DatabaseService;

  let tenantAId: string;
  let tenantBId: string;

  let userAId: string; // Uploader / HR
  let userBId: string; // Employee B
  let userCId: string; // Employee C (Unauthorized)

  let empBId: string;
  let empCId: string;

  let groupId: string;
  let docCompanyWideId: string;
  let docTargetedEmpBId: string;
  let docTargetedGroupId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    portalService = moduleFixture.get<PortalService>(PortalService);
    docAuthService = moduleFixture.get<DocumentAuthorizationService>(DocumentAuthorizationService);
    db = moduleFixture.get<DatabaseService>(DatabaseService);

    // Setup Test Tenants
    const tenantA = await db.tenant.upsert({
      where: { slug: 'test-tenant-a' },
      update: {},
      create: { name: 'Test Tenant A', slug: 'test-tenant-a' },
    });
    tenantAId = tenantA.id;

    const tenantB = await db.tenant.upsert({
      where: { slug: 'test-tenant-b' },
      update: {},
      create: { name: 'Test Tenant B', slug: 'test-tenant-b' },
    });
    tenantBId = tenantB.id;

    // Setup Test Users in Tenant A
    const userA = await db.user.create({
      data: { tenantId: tenantAId, email: `userA-${Date.now()}@test.com`, passwordHash: 'hash' },
    });
    userAId = userA.id;

    const userB = await db.user.create({
      data: { tenantId: tenantAId, email: `userB-${Date.now()}@test.com`, passwordHash: 'hash' },
    });
    userBId = userB.id;

    const userC = await db.user.create({
      data: { tenantId: tenantAId, email: `userC-${Date.now()}@test.com`, passwordHash: 'hash' },
    });
    userCId = userC.id;

    // Setup Test Employees in Tenant A
    const empB = await db.employee.create({
      data: {
        tenantId: tenantAId,
        userId: userBId,
        employeeId: `EMP-B-${Date.now()}`,
        firstName: 'Employee',
        lastName: 'B',
        email: userB.email,
        joiningDate: new Date(),
      },
    });
    empBId = empB.id;

    const empC = await db.employee.create({
      data: {
        tenantId: tenantAId,
        userId: userCId,
        employeeId: `EMP-C-${Date.now()}`,
        firstName: 'Employee',
        lastName: 'C',
        email: userC.email,
        joiningDate: new Date(),
      },
    });
    empCId = empC.id;

    // Setup Document Group "Legal Committee" containing Employee B
    const group = await portalService.createDocumentGroup(userAId, tenantAId, {
      name: 'Legal Committee',
      description: 'Group for legal compliance reviews',
      employeeIds: [empBId],
    });
    groupId = group.id;

    // Create Company-Wide Document (Rule E)
    const doc1 = await portalService.createDocument(userAId, tenantAId, {
      title: 'Company Conduct Policy 2026',
      category: 'POLICY',
      visibilityScope: 'ALL',
    });
    docCompanyWideId = doc1.id;

    // Create Targeted Document for Employee B (Rule B)
    const doc2 = await portalService.createDocument(userAId, tenantAId, {
      title: 'Employee B Confidential Offer Agreement',
      category: 'LEGAL',
      visibilityScope: 'TARGETED',
      targetEmployeeIds: [empBId],
    });
    docTargetedEmpBId = doc2.id;

    // Create Targeted Document for Legal Committee Group (Rule C)
    const doc3 = await portalService.createDocument(userAId, tenantAId, {
      title: 'Board Resolutions & Legal Audit',
      category: 'COMPLIANCE',
      visibilityScope: 'TARGETED',
      targetGroupIds: [groupId],
    });
    docTargetedGroupId = doc3.id;
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Document Authorization Layer (canViewDocument & getMyDocuments)', () => {
    it('Rule A: Uploader (userA) can view all created documents regardless of scope', async () => {
      const canView1 = await docAuthService.canViewDocument({ id: userAId }, docCompanyWideId, tenantAId);
      const canView2 = await docAuthService.canViewDocument({ id: userAId }, docTargetedEmpBId, tenantAId);
      const canView3 = await docAuthService.canViewDocument({ id: userAId }, docTargetedGroupId, tenantAId);

      expect(canView1).toBe(true);
      expect(canView2).toBe(true);
      expect(canView3).toBe(true);
    });

    it('Rule E: Company-wide documents are accessible by Employee B and C', async () => {
      const canViewB = await docAuthService.canViewDocument({ id: userBId }, docCompanyWideId, tenantAId);
      const canViewC = await docAuthService.canViewDocument({ id: userCId }, docCompanyWideId, tenantAId);

      expect(canViewB).toBe(true);
      expect(canViewC).toBe(true);
    });

    it('Rule B: Explicitly targeted Employee B can access, while Employee C is DENIED', async () => {
      const canViewB = await docAuthService.canViewDocument({ id: userBId }, docTargetedEmpBId, tenantAId);
      const canViewC = await docAuthService.canViewDocument({ id: userCId }, docTargetedEmpBId, tenantAId);

      expect(canViewB).toBe(true);
      expect(canViewC).toBe(false);
    });

    it('Rule C: Group member Employee B can access group doc, while Employee C (non-member) is DENIED', async () => {
      const canViewB = await docAuthService.canViewDocument({ id: userBId }, docTargetedGroupId, tenantAId);
      const canViewC = await docAuthService.canViewDocument({ id: userCId }, docTargetedGroupId, tenantAId);

      expect(canViewB).toBe(true);
      expect(canViewC).toBe(false);
    });

    it('Dynamic Group Membership: Removing Employee B from group revokes access immediately', async () => {
      // Remove B from group
      await portalService.updateDocumentGroup(userAId, tenantAId, groupId, { employeeIds: [] });

      const canViewBAfterRemoval = await docAuthService.canViewDocument({ id: userBId }, docTargetedGroupId, tenantAId);
      expect(canViewBAfterRemoval).toBe(false);

      // Re-add B to group
      await portalService.updateDocumentGroup(userAId, tenantAId, groupId, { employeeIds: [empBId] });
    });
  });

  describe('Validation & Conflict Rules', () => {
    it('Rejects Company-wide (ALL) documents with explicit targets', async () => {
      await expect(
        portalService.createDocument(userAId, tenantAId, {
          title: 'Invalid Document',
          visibilityScope: 'ALL',
          targetEmployeeIds: [empBId],
        }),
      ).rejects.toThrow();
    });

    it('Rejects TARGETED documents with 0 targets', async () => {
      await expect(
        portalService.createDocument(userAId, tenantAId, {
          title: 'Zero Target Document',
          visibilityScope: 'TARGETED',
          targetEmployeeIds: [],
          targetGroupIds: [],
        }),
      ).rejects.toThrow();
    });
  });

  describe('Tenant Isolation Enforcement', () => {
    it('Tenant B user cannot view Tenant A documents', async () => {
      const canView = await docAuthService.canViewDocument({ id: 'user-tenant-b' }, docCompanyWideId, tenantBId);
      expect(canView).toBe(false);
    });
  });
});
