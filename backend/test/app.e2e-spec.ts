import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, VersioningType } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { createGlobalValidationPipe } from '../src/shared/pipes/global-validation.pipe';

describe('HRMS SaaS Backend E2E Test Suite', () => {
  let app: INestApplication;
  let authToken: string;
  let refreshToken: string;
  let createdTenantId: string;
  let createdRoleId: string;
  let createdApiKeyId: string;
  let createdBackupId: string;
  let createdPlanId: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: '1',
    });
    app.useGlobalPipes(createGlobalValidationPipe());
    await app.init();
  });

  // ─── 1. HEALTH MODULE ──────────────────────────────────────────────────────
  describe('Health Module (/api/v1/health)', () => {
    it('GET /api/v1/health/liveness - Should return 200 and up status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health/liveness')
        .expect(200);

      expect(res.body.status).toBe('up');
    });

    it('GET /api/v1/health/readiness - Should return 200 and readiness status', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health/readiness')
        .expect(200);

      expect(res.body.status).toBe('ok');
    });

    it('GET /api/v1/health/metrics - Should return Prometheus metrics format', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/health/metrics')
        .expect(200);

      expect(res.text).toContain('process_cpu_user_seconds_total');
    });
  });

  // ─── 2. AUTHENTICATION MODULE ──────────────────────────────────────────────
  describe('Auth Module (/api/v1/auth)', () => {
    it('POST /api/v1/auth/login - Should return 401 on empty request', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({})
        .expect(401);
    });

    it('POST /api/v1/auth/login - Should reject invalid credentials', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'superadmin@system.com', password: 'WrongPassword123' })
        .expect(401);
    });

    it('POST /api/v1/auth/login - Should authenticate Super Admin successfully', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/login')
        .send({ email: 'superadmin@system.com', password: 'Admin@123' })
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      authToken = res.body.accessToken;
      refreshToken = res.body.refreshToken;
    });

    it('GET /api/v1/auth/me - Should reject unauthenticated request', () => {
      return request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .expect(401);
    });

    it('GET /api/v1/auth/me - Should return authenticated profile', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.email).toBe('superadmin@system.com');
      expect(res.body.role).toBe('super_admin');
    });

    it('POST /api/v1/auth/mfa/setup - Should generate MFA secret and QR code', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/mfa/setup')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(201);

      expect(res.body).toHaveProperty('secret');
      expect(res.body).toHaveProperty('qrCodeUrl');
    });

    it('POST /api/v1/auth/mfa/verify - Should reject invalid MFA code', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/mfa/verify')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ code: '000000' })
        .expect(401);
    });

    it('POST /api/v1/auth/refresh - Should refresh tokens with valid session', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/auth/refresh')
        .set('Authorization', `Bearer ${refreshToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('accessToken');
      expect(res.body).toHaveProperty('refreshToken');
      authToken = res.body.accessToken;
      refreshToken = res.body.refreshToken;
    });
  });

  // ─── 3. TENANT MANAGEMENT MODULE ─────────────────────────────────────────
  describe('Tenant Module (/api/v1/tenants)', () => {
    it('GET /api/v1/tenants - Should reject request without authentication', () => {
      return request(app.getHttpServer())
        .get('/api/v1/tenants')
        .expect(401);
    });

    it('GET /api/v1/tenants - Should list existing tenants', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/tenants')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/v1/tenants - Should provision a new tenant', async () => {
      const tenantData = {
        name: 'E2E Corp Node',
        slug: `e2e-corp-${Date.now()}`,
        domain: `e2e-${Date.now()}.localhost`,
        isActive: true,
      };

      const res = await request(app.getHttpServer())
        .post('/api/v1/tenants')
        .set('Authorization', `Bearer ${authToken}`)
        .send(tenantData)
        .expect(201);

      expect(res.body.name).toBe(tenantData.name);
      expect(res.body).toHaveProperty('id');
      createdTenantId = res.body.id;
    });

    it('GET /api/v1/tenants/:id - Should retrieve created tenant details', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/tenants/${createdTenantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.id).toBe(createdTenantId);
    });

    it('PUT /api/v1/tenants/:id - Should update tenant parameters', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/v1/tenants/${createdTenantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'E2E Corp Node Updated' })
        .expect(200);

      expect(res.body.name).toBe('E2E Corp Node Updated');
    });

    it('DELETE /api/v1/tenants/:id - Should soft-delete tenant', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/tenants/${createdTenantId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });
  });

  // ─── 4. PERMISSION & ROLE MODULE ──────────────────────────────────────────
  describe('Permission & Role Module (/api/v1/permissions, /api/v1/roles)', () => {
    it('GET /api/v1/permissions - Should list all permissions', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/permissions')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });

    it('GET /api/v1/roles - Should list all roles', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/roles')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/v1/roles - Should create a new custom role', async () => {
      const roleData = {
        name: 'E2E Test Analyst',
        code: `e2e_analyst_${Date.now()}`,
        description: 'Role for end-to-end test validation',
        permissions: ['tenant.view', 'monitoring.read'],
      };

      const res = await request(app.getHttpServer())
        .post('/api/v1/roles')
        .set('Authorization', `Bearer ${authToken}`)
        .send(roleData)
        .expect(201);

      expect(res.body.code).toBe(roleData.code);
      expect(res.body).toHaveProperty('id');
      createdRoleId = res.body.id;
    });

    it('GET /api/v1/roles/:id - Should fetch created role details', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body.id).toBe(createdRoleId);
    });

    it('PUT /api/v1/roles/:id - Should update role parameters', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/v1/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'E2E Test Analyst Updated' })
        .expect(200);

      expect(res.body.name).toBe('E2E Test Analyst Updated');
    });

    it('POST /api/v1/roles/:id/clone - Should clone existing role', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/v1/roles/${createdRoleId}/clone`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          name: 'Cloned E2E Role',
          code: `e2e_cloned_${Date.now()}`,
        })
        .expect(201);

      expect(res.body).toHaveProperty('id');
    });

    it('DELETE /api/v1/roles/:id - Should remove created role', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/roles/${createdRoleId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });
  });

  // ─── 5. SYSTEM ADMINISTRATION MODULE ──────────────────────────────────────
  describe('System Module (/api/v1/system)', () => {
    it('GET /api/v1/system/settings - Should fetch platform settings', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/system/settings')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body).toBeDefined();
    });

    it('PUT /api/v1/system/settings - Should update platform settings', async () => {
      const res = await request(app.getHttpServer())
        .put('/api/v1/system/settings')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ appName: 'Aegis Platform E2E' })
        .expect(200);

      expect(res.body).toBeDefined();
    });

    it('GET /api/v1/system/api-keys - Should list API keys', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/system/api-keys')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/v1/system/api-keys - Should create a new API key', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/system/api-keys')
        .set('Authorization', `Bearer ${authToken}`)
        .send({ name: 'E2E Service Key', scopes: ['tenant.view'] })
        .expect(201);

      expect(res.body).toHaveProperty('id');
      expect(res.body).toHaveProperty('secretMask');
      expect(res.body.name).toBe('E2E Service Key');
      createdApiKeyId = res.body.id;
    });

    it('DELETE /api/v1/system/api-keys/:id - Should revoke API key', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/system/api-keys/${createdApiKeyId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('GET /api/v1/system/backups - Should list backups', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/system/backups')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/v1/system/backups - Should trigger a new backup', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/v1/system/backups')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(201);

      expect(res.body).toHaveProperty('id');
      createdBackupId = res.body.id;
    });

    it('DELETE /api/v1/system/backups/:id - Should delete backup entry', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/system/backups/${createdBackupId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);
    });

    it('GET /api/v1/system/monitoring/live - Should return live diagnostic metrics', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/system/monitoring/live')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('cpu');
      expect(res.body).toHaveProperty('ram');
    });

    it('GET /api/v1/system/plans - Should list plan options', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/system/plans')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST /api/v1/system/plans - Should create custom subscription tier plan', async () => {
      const planData = {
        name: 'E2E Enterprise Tier',
        code: `e2e_tier_${Date.now()}`,
        maxTenants: 50,
        storageGb: 500,
      };

      const res = await request(app.getHttpServer())
        .post('/api/v1/system/plans')
        .set('Authorization', `Bearer ${authToken}`)
        .send(planData)
        .expect(201);

      expect(res.body).toHaveProperty('id');
      createdPlanId = res.body.id;
    });

    it('PUT /api/v1/system/plans/:id - Should update custom plan limits', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/v1/system/plans/${createdPlanId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .send({ maxTenants: 100 })
        .expect(200);

      expect(res.body.maxTenants).toBe(100);
    });
  });

  // ─── 6. AUDIT LOGS MODULE ──────────────────────────────────────────────────
  describe('Audit Logs Module (/api/v1/audit-logs)', () => {
    it('GET /api/v1/audit-logs - Should export audit log timeline', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/v1/audit-logs')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(Array.isArray(res.body)).toBe(true);
    });

    it('DELETE /api/v1/audit-logs/purge - Should purge audit logs', async () => {
      const res = await request(app.getHttpServer())
        .delete('/api/v1/audit-logs/purge')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(200);

      expect(res.body).toHaveProperty('count');
    });
  });

  // ─── 7. LOGOUT & TEARDOWN ────────────────────────────────────────────────
  describe('Logout & Teardown', () => {
    it('POST /api/v1/auth/logout - Should logout user session', () => {
      return request(app.getHttpServer())
        .post('/api/v1/auth/logout')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(204);
    });
  });

  afterAll(async () => {
    await app.close();
  });
});
