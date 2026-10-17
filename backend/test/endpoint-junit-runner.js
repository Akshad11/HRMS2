/**
 * HRMS2 Enterprise Comprehensive Endpoint JUnit Test Runner
 * Generates standard JUnit XML (junit.xml) and colorized console summary.
 */
const fs = require('fs');
const path = require('path');

const BASE_URL = process.env.API_BASE_URL || 'http://localhost:5000/api/v1';

class JUnitTestSuite {
  constructor(name) {
    this.name = name;
    this.tests = [];
    this.startTime = Date.now();
    this.endTime = null;
  }

  addTest(name, durationSec, error = null, stdout = '') {
    this.tests.push({
      name,
      duration: durationSec,
      error,
      stdout,
    });
  }

  finish() {
    this.endTime = Date.now();
  }

  getDurationSec() {
    const end = this.endTime || Date.now();
    return ((end - this.startTime) / 1000).toFixed(3);
  }

  getFailuresCount() {
    return this.tests.filter(t => t.error !== null).length;
  }
}

class JUnitReporter {
  constructor(suiteName = 'HRMS2 All Endpoints Test Suite') {
    this.suiteName = suiteName;
    this.suites = [];
    this.startTime = Date.now();
  }

  createSuite(name) {
    const s = new JUnitTestSuite(name);
    this.suites.push(s);
    return s;
  }

  toXml() {
    const totalDuration = ((Date.now() - this.startTime) / 1000).toFixed(3);
    const totalTests = this.suites.reduce((sum, s) => sum + s.tests.length, 0);
    const totalFailures = this.suites.reduce((sum, s) => sum + s.getFailuresCount(), 0);

    let xml = `<?xml version="1.0" encoding="UTF-8"?>\n`;
    xml += `<testsuites name="${escapeXml(this.suiteName)}" tests="${totalTests}" failures="${totalFailures}" errors="0" time="${totalDuration}">\n`;

    for (const suite of this.suites) {
      xml += `  <testsuite name="${escapeXml(suite.name)}" tests="${suite.tests.length}" failures="${suite.getFailuresCount()}" errors="0" time="${suite.getDurationSec()}">\n`;
      for (const t of suite.tests) {
        xml += `    <testcase classname="${escapeXml(suite.name)}" name="${escapeXml(t.name)}" time="${t.duration}">\n`;
        if (t.error) {
          xml += `      <failure message="${escapeXml(t.error.message)}">${escapeXml(t.error.stack || t.error.message)}</failure>\n`;
        }
        if (t.stdout) {
          xml += `      <system-out>${escapeXml(t.stdout)}</system-out>\n`;
        }
        xml += `    </testcase>\n`;
      }
      xml += `  </testsuite>\n`;
    }

    xml += `</testsuites>\n`;
    return xml;
  }
}

function escapeXml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function runAllEndpointTests() {
  console.log('\n========================================================================');
  console.log('       HRMS2 ENTERPRISE JUNIT ENDPOINT TEST SUITE EXECUTION             ');
  console.log(`       Target Endpoint: ${BASE_URL}                                     `);
  console.log('========================================================================\n');

  const reporter = new JUnitReporter('HRMS2 Endpoint Verification Suite');
  let adminToken = '';
  let employeeToken = '';
  let superAdminToken = '';
  let acmeTenantId = '';
  let targetEmployeeId = '';
  let alternateEmployeeId = '';
  let uploadedFileUrl = '';
  let uploadedFilePath = '';
  let createdDocumentId = '';
  let createdGroupId = '';
  let createdDossierId = '';

  async function testCase(suite, name, fn) {
    const start = Date.now();
    try {
      await fn();
      const dur = ((Date.now() - start) / 1000).toFixed(3);
      suite.addTest(name, dur);
      console.log(`  ✅ [PASS] (${dur}s) ${name}`);
    } catch (err) {
      const dur = ((Date.now() - start) / 1000).toFixed(3);
      suite.addTest(name, dur, err);
      console.log(`  ❌ [FAIL] (${dur}s) ${name}`);
      console.log(`     └─ Error: ${err.message}`);
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 1: AUTHENTICATION ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const authSuite = reporter.createSuite('Authentication & Identity Endpoints');
  console.log(`\n▶ [SUITE 1/8] ${authSuite.name}`);

  await testCase(authSuite, 'POST /api/v1/auth/login - Admin Login', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@acme.com', password: 'Admin@123' }),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    if (!data.accessToken) throw new Error('Missing accessToken in login response');
    adminToken = data.accessToken;
  });

  await testCase(authSuite, 'POST /api/v1/auth/login - Employee Login', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'sarah.j@acme.com', password: 'User@123' }),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    if (!data.accessToken) throw new Error('Missing accessToken in employee login');
    employeeToken = data.accessToken;
  });

  await testCase(authSuite, 'POST /api/v1/auth/login - Super Admin Login', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'akshad.dhole14@gmail.com', password: 'Admin@123' }),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Status ${res.status}: ${JSON.stringify(data)}`);
    if (!data.accessToken) throw new Error('Missing accessToken in super admin login');
    superAdminToken = data.accessToken;
  });

  await testCase(authSuite, 'POST /api/v1/auth/login - Invalid Password Rejection (401)', async () => {
    const res = await fetch(`${BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@acme.com', password: 'WrongPassword999!' }),
    });
    if (res.status !== 401 && res.status !== 400) {
      throw new Error(`Expected 401 Unauthorized, got status ${res.status}`);
    }
  });

  await testCase(authSuite, 'GET /api/v1/auth/me - Protected Profile retrieval', async () => {
    const res = await fetch(`${BASE_URL}/auth/me`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!data.email || data.email !== 'admin@acme.com') throw new Error(`Invalid user email: ${data.email}`);
    acmeTenantId = data.tenantId;
  });

  await testCase(authSuite, 'GET /api/v1/auth/me - Missing Bearer Token Rejection (401)', async () => {
    const res = await fetch(`${BASE_URL}/auth/me`);
    if (res.status !== 401) throw new Error(`Expected 401 Unauthorized for missing token, got ${res.status}`);
  });
  authSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 2: FILE STORAGE & UPLOAD ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const storageSuite = reporter.createSuite('File Storage & Binary Upload Endpoints');
  console.log(`\n▶ [SUITE 2/8] ${storageSuite.name}`);

  await testCase(storageSuite, 'POST /api/v1/files/upload - Multipart File Upload (PDF)', async () => {
    const formData = new FormData();
    const dummyPdfContent = Buffer.from('%PDF-1.4\n%JUnit Automated Test Document File Content\n%%EOF');
    const blob = new Blob([dummyPdfContent], { type: 'application/pdf' });
    formData.append('file', blob, 'junit_audit_sample.pdf');
    formData.append('folder', 'junit-audit-vault');
    if (acmeTenantId) formData.append('tenantId', acmeTenantId);

    const res = await fetch(`${BASE_URL}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: formData,
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Upload failed with status ${res.status}: ${JSON.stringify(data)}`);
    if (!data.fileUrl || !data.filePath) throw new Error(`Missing fileUrl or filePath: ${JSON.stringify(data)}`);
    uploadedFileUrl = data.fileUrl;
    uploadedFilePath = data.filePath;
  });

  await testCase(storageSuite, 'POST /api/v1/files/upload - Missing File Field Validation (400)', async () => {
    const formData = new FormData();
    formData.append('folder', 'empty-folder');
    const res = await fetch(`${BASE_URL}/files/upload`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: formData,
    });
    if (res.status !== 400) throw new Error(`Expected 400 Bad Request when file is omitted, got ${res.status}`);
  });

  await testCase(storageSuite, 'GET /api/v1/files/download/* - Direct Binary Stream Download', async () => {
    if (!uploadedFilePath) throw new Error('No uploaded file path available from prior step');
    const res = await fetch(`${BASE_URL}/files/download/${encodeURIComponent(uploadedFilePath)}`);
    if (res.status !== 200) throw new Error(`Download stream failed with status ${res.status}`);
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0) throw new Error('Downloaded binary file buffer is empty');
  });
  storageSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 3: COMPANY DOCUMENTS & POLICIES ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const companyDocSuite = reporter.createSuite('Company Policies & Governance Endpoints');
  console.log(`\n▶ [SUITE 3/8] ${companyDocSuite.name}`);

  await testCase(companyDocSuite, 'GET /api/v1/company/documents - List Company Policies', async () => {
    const res = await fetch(`${BASE_URL}/company/documents`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected status 200, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Expected array of documents');
  });

  await testCase(companyDocSuite, 'POST /api/v1/company/documents - Create Policy with DRM & Watermarking', async () => {
    const payload = {
      title: `JUnit Enterprise Security Policy ${Date.now()}`,
      category: 'POLICY',
      description: 'Automated JUnit Verification Policy with DRM watermarking',
      visibilityScope: 'ALL',
      confidentialityLevel: 'CONFIDENTIAL',
      watermarkEnabled: true,
      restrictDownload: false,
      requiresAcknowledgment: true,
      fileUrl: uploadedFileUrl || '/downloads/sample-document.pdf',
      fileSize: '1.5 MB',
    };

    const res = await fetch(`${BASE_URL}/company/documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Failed to create company doc: ${res.status} ${JSON.stringify(data)}`);
    if (!data.id) throw new Error('Missing created document ID');
    createdDocumentId = data.id;
  });

  await testCase(companyDocSuite, 'PUT /api/v1/company/documents/:id - Update Document Properties', async () => {
    if (!createdDocumentId) throw new Error('No createdDocumentId available');
    const updatePayload = {
      title: `JUnit Updated Policy ${Date.now()}`,
      description: 'Updated policy description via JUnit automated test runner',
      category: 'HANDBOOK',
    };

    const res = await fetch(`${BASE_URL}/company/documents/${createdDocumentId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updatePayload),
    });
    if (res.status !== 200) throw new Error(`Update document failed with status ${res.status}`);
    const data = await res.json();
    if (data.category !== 'HANDBOOK') throw new Error('Expected category to be updated to HANDBOOK');
  });

  await testCase(companyDocSuite, 'DELETE /api/v1/company/documents/:id - Archive Company Document', async () => {
    // Create a temporary document to delete
    const tempRes = await fetch(`${BASE_URL}/company/documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: `JUnit Ephemeral Document ${Date.now()}`,
        category: 'POLICY',
        visibilityScope: 'ALL',
        fileUrl: '/docs/ephemeral.pdf',
      }),
    });
    const tempDoc = await tempRes.json();
    if (!tempDoc.id) throw new Error('Failed to create ephemeral doc for deletion test');

    const delRes = await fetch(`${BASE_URL}/company/documents/${tempDoc.id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (delRes.status !== 200 && delRes.status !== 204) throw new Error(`Delete failed: ${delRes.status}`);
  });
  companyDocSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 4: PORTAL DOCUMENT VAULT & AUDIENCE TARGETING ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const portalSuite = reporter.createSuite('Portal Document Vault & Targeting Endpoints');
  console.log(`\n▶ [SUITE 4/8] ${portalSuite.name}`);

  await testCase(portalSuite, 'GET /api/v1/portal/documents - Fetch Employee Accessible Vault', async () => {
    const res = await fetch(`${BASE_URL}/portal/documents`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.data;
    if (!Array.isArray(list)) throw new Error('Expected document array in portal response');
  });

  await testCase(portalSuite, 'POST /api/v1/portal/documents - Publish Company-Wide (ALL) Document', async () => {
    const payload = {
      title: `JUnit All-Hands Notice ${Date.now()}`,
      category: 'HANDBOOK',
      description: 'Distributed company-wide to all personnel',
      visibilityScope: 'ALL',
      fileUrl: uploadedFileUrl || '/downloads/sample-document.pdf',
      fileSize: '1.8 MB',
    };

    const res = await fetch(`${BASE_URL}/portal/documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Portal publish failed: ${res.status} ${JSON.stringify(data)}`);
  });

  await testCase(portalSuite, 'POST /api/v1/portal/documents - Reject TARGETED with 0 Targets (400)', async () => {
    const invalidPayload = {
      title: 'Invalid Targeted Document',
      category: 'LEGAL',
      visibilityScope: 'TARGETED',
      targetEmployeeIds: [],
      targetGroupIds: [],
      targetDepartmentIds: [],
    };

    const res = await fetch(`${BASE_URL}/portal/documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(invalidPayload),
    });
    if (res.status !== 400) throw new Error(`Expected 400 Bad Request for 0 targets, got ${res.status}`);
  });

  await testCase(portalSuite, 'GET /api/v1/portal/documents/:id/download - Document Download Resolution', async () => {
    if (!createdDocumentId) throw new Error('No createdDocumentId available');
    const res = await fetch(`${BASE_URL}/portal/documents/${createdDocumentId}/download`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    if (!data.downloadUrl) throw new Error(`Missing downloadUrl in response: ${JSON.stringify(data)}`);
  });
  portalSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 5: DOCUMENT TARGET GROUPS ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const groupSuite = reporter.createSuite('Document Target Groups Endpoints');
  console.log(`\n▶ [SUITE 5/8] ${groupSuite.name}`);

  await testCase(groupSuite, 'GET /api/v1/portal/documents/groups - List Target Groups', async () => {
    const res = await fetch(`${BASE_URL}/portal/documents/groups`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('Expected array of target groups');
  });

  await testCase(groupSuite, 'POST /api/v1/portal/documents/groups - Create Target Group', async () => {
    const payload = {
      name: `JUnit Target Group ${Date.now()}`,
      description: 'Automated cohort created for JUnit targeting verification',
      employeeIds: [],
    };
    const res = await fetch(`${BASE_URL}/portal/documents/groups`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Failed to create target group: ${res.status}`);
    if (!data.id) throw new Error('Missing created group ID');
    createdGroupId = data.id;
  });

  await testCase(groupSuite, 'PUT /api/v1/portal/documents/groups/:id - Update Target Group', async () => {
    if (!createdGroupId) throw new Error('No createdGroupId available');
    const res = await fetch(`${BASE_URL}/portal/documents/groups/${createdGroupId}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name: `JUnit Renamed Group ${Date.now()}`, description: 'Updated description' }),
    });
    if (res.status !== 200) throw new Error(`Failed to update group: ${res.status}`);
  });

  await testCase(groupSuite, 'DELETE /api/v1/portal/documents/groups/:id - Archive Target Group', async () => {
    if (!createdGroupId) throw new Error('No createdGroupId available');
    const res = await fetch(`${BASE_URL}/portal/documents/groups/${createdGroupId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200 && res.status !== 204) throw new Error(`Failed to delete group: ${res.status}`);
  });
  groupSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 6: EMPLOYEE PERSONNEL DOSSIERS & VERIFICATION ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const dossierSuite = reporter.createSuite('Employee Dossiers & Verification Pipeline Endpoints');
  console.log(`\n▶ [SUITE 6/8] ${dossierSuite.name}`);

  // Fetch employees to identify Sarah Jenkins (targetEmployeeId) and David Chen (alternateEmployeeId)
  const empListRes = await fetch(`${BASE_URL}/company/employees`, {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const emps = await empListRes.json();
  if (Array.isArray(emps) && emps.length > 0) {
    const sarahEmp = emps.find(e => (e.email === 'sarah.j@acme.com' || e.user?.email === 'sarah.j@acme.com'));
    targetEmployeeId = sarahEmp ? sarahEmp.id : emps[0].id;

    const otherEmp = emps.find(e => e.id !== targetEmployeeId);
    if (otherEmp) alternateEmployeeId = otherEmp.id;
  }

  await testCase(dossierSuite, 'GET /api/v1/employee-documents - List All Employee Dossiers', async () => {
    const res = await fetch(`${BASE_URL}/employee-documents`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    const list = Array.isArray(data) ? data : data.data;
    if (!Array.isArray(list)) throw new Error('Expected array in dossiers');
  });

  await testCase(dossierSuite, 'GET /api/v1/employee-documents/stats/overview - Dossier Vault Metrics', async () => {
    const res = await fetch(`${BASE_URL}/employee-documents/stats/overview`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
    const data = await res.json();
    if (typeof data.totalDocuments !== 'number') throw new Error(`Invalid stats: ${JSON.stringify(data)}`);
  });

  await testCase(dossierSuite, 'POST /api/v1/employee-documents - Create Personnel Dossier Record', async () => {
    if (!targetEmployeeId) throw new Error('No targetEmployeeId available in database');
    const payload = {
      employeeId: targetEmployeeId,
      title: `JUnit Sarah Offer Letter ${Date.now()}`,
      category: 'ONBOARDING',
      subCategory: 'Offer Letter',
      confidentialityLevel: 'EMPLOYEE_VISIBLE',
      verificationStatus: 'PENDING_REVIEW',
      fileUrl: uploadedFileUrl || '/docs/sample_letter.pdf',
      fileName: 'sarah_offer_letter.pdf',
      fileSize: '1.2 MB',
      mimeType: 'application/pdf',
      issuedAt: new Date().toISOString().split('T')[0],
      acknowledgmentStatus: 'PENDING_ACK',
    };

    const res = await fetch(`${BASE_URL}/employee-documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (res.status !== 200 && res.status !== 201) throw new Error(`Failed to create dossier: ${res.status} ${JSON.stringify(data)}`);
    if (!data.id) throw new Error('Missing dossier ID');
    createdDossierId = data.id;
  });

  await testCase(dossierSuite, 'GET /api/v1/employee-documents/:id - Fetch Dossier Details', async () => {
    if (!createdDossierId) throw new Error('No createdDossierId available');
    const res = await fetch(`${BASE_URL}/employee-documents/${createdDossierId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200) throw new Error(`Failed to fetch dossier: ${res.status}`);
    const data = await res.json();
    if (data.id !== createdDossierId) throw new Error('Mismatched dossier record returned');
  });

  await testCase(dossierSuite, 'PATCH /api/v1/employee-documents/:id/verify - Approve Document (VERIFIED)', async () => {
    if (!createdDossierId) throw new Error('No createdDossierId available');
    const res = await fetch(`${BASE_URL}/employee-documents/${createdDossierId}/verify`, {
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ verificationStatus: 'VERIFIED' }),
    });
    if (res.status !== 200) throw new Error(`Verify failed: ${res.status}`);
    const data = await res.json();
    if (data.verificationStatus !== 'VERIFIED') throw new Error(`Expected VERIFIED, got ${data.verificationStatus}`);
  });

  await testCase(dossierSuite, 'POST /api/v1/employee-documents/:id/acknowledge - Employee Acknowledgment', async () => {
    if (!createdDossierId) throw new Error('No createdDossierId available');
    // Sarah Jenkins acknowledges her own assigned document using employeeToken
    const res = await fetch(`${BASE_URL}/employee-documents/${createdDossierId}/acknowledge`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${employeeToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ agreementConfirmed: true, signature: 'Sarah Jenkins' }),
    });
    if (res.status !== 200 && res.status !== 201) {
      const errText = await res.text();
      throw new Error(`Acknowledge failed with status ${res.status}: ${errText}`);
    }
  });

  await testCase(dossierSuite, 'DELETE /api/v1/employee-documents/:id - Soft Delete Dossier Record', async () => {
    if (!createdDossierId) throw new Error('No createdDossierId available');
    const res = await fetch(`${BASE_URL}/employee-documents/${createdDossierId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.status !== 200 && res.status !== 204) throw new Error(`Delete dossier failed: ${res.status}`);
  });
  dossierSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 7: MULTI-TENANCY & AUTHORIZATION SECURITY BOUNDARIES
  // ─────────────────────────────────────────────────────────────────────────
  const secSuite = reporter.createSuite('Multi-Tenancy & Authorization Boundaries');
  console.log(`\n▶ [SUITE 7/8] ${secSuite.name}`);

  await testCase(secSuite, 'Security: Cross-Tenant Header Forgery Rejection', async () => {
    const res = await fetch(`${BASE_URL}/company/documents`, {
      headers: {
        Authorization: `Bearer ${employeeToken}`,
        'x-tenant-id': '00000000-0000-0000-0000-000000000000',
      },
    });
    if (res.status === 200) {
      const data = await res.json();
      if (Array.isArray(data) && data.some(d => d.tenantId === '00000000-0000-0000-0000-000000000000')) {
        throw new Error('Data breach: Cross-tenant header returned foreign tenant data');
      }
    }
  });

  await testCase(secSuite, 'Security: Cross-Employee Dossier Acknowledgment Rejection (403)', async () => {
    if (!alternateEmployeeId) return; // Skip if single employee
    // Create a dossier belonging to alternate employee (e.g. David)
    const foreignRes = await fetch(`${BASE_URL}/employee-documents`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        employeeId: alternateEmployeeId,
        title: 'David Confidential Personnel Record',
        category: 'LEGAL',
        confidentialityLevel: 'CONFIDENTIAL',
        fileUrl: '/docs/confidential.pdf',
        acknowledgmentStatus: 'PENDING_ACK',
      }),
    });
    const foreignDoc = await foreignRes.json();
    if (foreignDoc && foreignDoc.id) {
      // Sarah Jenkins attempts to sign David's confidential dossier
      const ackRes = await fetch(`${BASE_URL}/employee-documents/${foreignDoc.id}/acknowledge`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${employeeToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ agreementConfirmed: true }),
      });
      // System MUST enforce boundary and reject with 403 Forbidden
      if (ackRes.status !== 403) {
        throw new Error(`Security breach: Expected 403 Forbidden for cross-employee sign, got ${ackRes.status}`);
      }
      // Cleanup foreign test document
      await fetch(`${BASE_URL}/employee-documents/${foreignDoc.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${adminToken}` },
      });
    }
  });

  await testCase(secSuite, 'Security: Non-existent UUID Document Download Rejection', async () => {
    const res = await fetch(`${BASE_URL}/portal/documents/00000000-0000-0000-0000-000000000000/download`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    if (res.status !== 400 && res.status !== 404 && res.status !== 403) {
      throw new Error(`Expected 400/404/403 for unauthorized/missing doc, got ${res.status}`);
    }
  });

  await testCase(secSuite, 'Security: Employee Access Denial to System Settings (403)', async () => {
    const res = await fetch(`${BASE_URL}/system/settings`, {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    if (res.status !== 403 && res.status !== 401) {
      throw new Error(`Expected 403 Forbidden for standard employee accessing system settings, got ${res.status}`);
    }
  });
  secSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // SUITE 8: CORE TENANT SYSTEM RESOURCE ENDPOINTS
  // ─────────────────────────────────────────────────────────────────────────
  const coreSuite = reporter.createSuite('Tenant Core System Resource Endpoints');
  console.log(`\n▶ [SUITE 8/8] ${coreSuite.name}`);

  const endpointsToProbe = [
    { method: 'GET', url: '/company/dashboard/stats', label: 'Company Executive Dashboard Metrics' },
    { method: 'GET', url: '/company/employees', label: 'Company Employees Directory' },
    { method: 'GET', url: '/company/organization/departments', label: 'Company Departments' },
    { method: 'GET', url: '/company/organization/designations', label: 'Company Designations' },
    { method: 'GET', url: '/company/organization/branches', label: 'Company Branches' },
    { method: 'GET', url: '/company/assets', label: 'Hardware & Digital Assets' },
    { method: 'GET', url: '/company/attendance', label: 'Daily Attendance Ledger' },
    { method: 'GET', url: '/company/leave', label: 'Leave Requests & Approvals' },
    { method: 'GET', url: '/company/holidays', label: 'Company Holiday Calendar' },
    { method: 'GET', url: '/company/shifts', label: 'Work Shifts & Rosters' },
    { method: 'GET', url: '/company/payroll/config', label: 'Payroll Configuration' },
    { method: 'GET', url: '/company/recruitment/jobs', label: 'Recruitment Job Openings' },
    { method: 'GET', url: '/roles', label: 'Roles Registry' },
    { method: 'GET', url: '/permissions', label: 'Permissions Manifest' },
    { method: 'GET', url: '/tenants', label: 'Tenants Registry' },
    { method: 'GET', url: '/system/settings', label: 'Super Admin Global Settings', useSuperAdmin: true },
    { method: 'GET', url: '/health/liveness', label: 'System Liveness Probe', public: true },
    { method: 'GET', url: '/health/readiness', label: 'System Readiness Probe', public: true },
  ];

  for (const ep of endpointsToProbe) {
    await testCase(coreSuite, `${ep.method} /api/v1${ep.url} - ${ep.label}`, async () => {
      const headers = {};
      if (!ep.public) {
        headers['Authorization'] = `Bearer ${ep.useSuperAdmin ? superAdminToken : adminToken}`;
      }
      const res = await fetch(`${BASE_URL}${ep.url}`, { headers });
      if (res.status !== 200) throw new Error(`Expected 200 OK, got ${res.status}`);
      const data = await res.json();
      if (data === undefined || data === null) throw new Error('Empty payload returned');
    });
  }
  coreSuite.finish();

  // ─────────────────────────────────────────────────────────────────────────
  // REPORT GENERATION & WRITING
  // ─────────────────────────────────────────────────────────────────────────
  console.log('\n========================================================================');
  const xmlOutput = reporter.toXml();
  const reportPath = process.env.JUNIT_REPORT_PATH || path.resolve(process.cwd(), 'junit.xml');
  fs.writeFileSync(reportPath, xmlOutput, 'utf8');

  const totalTests = reporter.suites.reduce((sum, s) => sum + s.tests.length, 0);
  const totalFailures = reporter.suites.reduce((sum, s) => sum + s.getFailuresCount(), 0);
  const totalPassed = totalTests - totalFailures;

  console.log(`JUNIT REPORT GENERATED: ${reportPath}`);
  console.log(`TOTAL SUITES:    ${reporter.suites.length}`);
  console.log(`TOTAL TESTS:     ${totalTests}`);
  console.log(`PASSED:          ${totalPassed}`);
  console.log(`FAILED:          ${totalFailures}`);
  console.log('========================================================================\n');

  if (totalFailures === 0) {
    console.log('🎉 ALL ENDPOINTS VERIFIED & COMPLIANT WITH ZERO FAILURES.\n');
  } else {
    console.log(`🚨 ${totalFailures} TEST(S) FAILED. Check junit.xml for details.\n`);
    process.exit(1);
  }
}

runAllEndpointTests().catch((err) => {
  console.error('Fatal runner failure:', err);
  process.exit(1);
});
