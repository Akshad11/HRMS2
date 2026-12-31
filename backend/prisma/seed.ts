import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding initial data...');

  // ─── 1. System Tenant ─────────────────────────────────────────────────────
  const tenant = await prisma.tenant.upsert({
    where: { slug: 'system-tenant' },
    update: {},
    create: {
      name: 'System Tenant',
      slug: 'system-tenant',
      domain: 'system.localhost',
      isActive: true,
    },
  });
  console.log(`✔ System Tenant: ${tenant.name} (${tenant.id})`);

  // ─── 2. Acme Corp Demo Tenant ─────────────────────────────────────────────
  const acmeTenant = await prisma.tenant.upsert({
    where: { slug: 'acme' },
    update: {},
    create: {
      name: 'Acme Corp',
      slug: 'acme',
      domain: 'acme.hrms.com',
      plan: 'Enterprise',
      isActive: true,
    },
  });
  console.log(`✔ Demo Tenant:   ${acmeTenant.name} (${acmeTenant.id})`);

  // ─── 3. Permissions ───────────────────────────────────────────────────────
  const permissionsData = [
    { name: 'View Tenants', code: 'tenant.view', description: 'View tenant nodes and workspace details' },
    { name: 'Create Tenant', code: 'tenant.create', description: 'Provision new tenant nodes' },
    { name: 'Update Tenant', code: 'tenant.update', description: 'Modify tenant parameters' },
    { name: 'Delete Tenant', code: 'tenant.delete', description: 'Delete tenant nodes' },
    { name: 'Manage Roles', code: 'role.manage', description: 'Manage roles and permission maps' },
    { name: 'Manage Platform Users', code: 'user.manage', description: 'Create, deactivate, and assign permissions to Super Admin and tenant users' },
    { name: 'Manage Licenses', code: 'license.manage', description: 'Manage plan customiser limits' },
    { name: 'Update Settings', code: 'settings.update', description: 'Modify platform settings' },
    { name: 'Export Audit Logs', code: 'audit.export', description: 'Export audit logs' },
    { name: 'Read Telemetry', code: 'monitoring.read', description: 'View CPU/RAM diagnostics telemetry' },
    { name: 'Assign Employee Leaves', code: 'leave.assign', description: 'Assign leave types (e.g. Sick Leave) to employees and set total allowed days' },
    { name: 'View Documents', code: 'documents.view', description: 'View assigned, public, and uploaded documents in Employee Document tab' },
    { name: 'Upload Documents', code: 'documents.upload', description: 'Upload policy, legal, and compliance documents with audience targeting' },
    { name: 'Manage Documents', code: 'documents.manage', description: 'Manage, edit, archive, and assign document categories & target visibility' },
    { name: 'Manage Document Groups', code: 'documents.groups.manage', description: 'Create, update, and manage pre-created document target groups' },
    { name: 'View Employee Documents', code: 'employee_docs.view', description: 'Access employee lifecycle documents, onboarding letters, and submitted records' },
    { name: 'View Confidential Dossiers', code: 'employee_docs.view_confidential', description: 'Access strictly confidential records (Exit interviews, disciplinary memos, BGV reports)' },
    { name: 'Upload Employee Documents', code: 'employee_docs.upload', description: 'Upload onboarding letters, compensation revisions, exit forms, and credentials' },
    { name: 'Verify & Approve Documents', code: 'employee_docs.verify', description: 'Review, approve, or reject employee-submitted credentials (KYC, visas, certifications)' },
    { name: 'Download Employee Documents', code: 'employee_docs.download', description: 'Download and export personnel files and compliance dossiers' },
    { name: 'Delete Employee Documents', code: 'employee_docs.delete', description: 'Archive or permanently delete obsolete employee records from the vault' },
    { name: 'View All Attendance & Timesheets', code: 'attendance.view_all', description: 'View and audit organization-wide employee attendance records, daily clock-in/out logs, break sessions, and timesheets' },
    { name: 'Manage Attendance & Timesheets', code: 'attendance.manage', description: 'Approve, reject, edit, and regularize employee attendance logs and timesheets' },
    { name: 'Manage BGV Links & Candidate Forms', code: 'bgv.manage', description: 'Create, customize, re-request, verify, and manage candidate BGV links and submissions' },
  ];

  const permissionsList = [];
  for (const perm of permissionsData) {
    const p = await prisma.permission.upsert({
      where: { code: perm.code },
      update: {},
      create: perm,
    });
    permissionsList.push(p);
  }

  // ─── 4. Roles (Global Templates + Tenant Roles) ─────────────────────────
  const upsertRole = async (
    tenantId: string | null,
    name: string,
    code: string,
    description: string,
    isTemplate = false,
  ) => {
    const existing = await prisma.role.findFirst({
      where: { tenantId, code },
    });
    if (existing) {
      return prisma.role.update({
        where: { id: existing.id },
        data: { name, description, isTemplate },
      });
    }
    return prisma.role.create({
      data: { tenantId, name, code, description, isTemplate },
    });
  };

  const superAdminRole = await upsertRole(
    null,
    'Super Administrator',
    'super_admin',
    'Unrestricted platform-wide access',
    false,
  );

  // Global Default Role Templates for Tenant Seeding
  const templateRoles = [
    await upsertRole(null, 'Administrator', 'admin', 'Full administrative access for tenant organization', true),
    await upsertRole(null, 'HR Manager', 'hr_manager', 'Human Resources administration and document management', true),
    await upsertRole(null, 'Legal Manager', 'legal_manager', 'Legal compliance, contracts, NDA policies, and document vault management', true),
    await upsertRole(null, 'Team Leader', 'team_leader', 'Team supervision, attendance & leave approvals for direct subordinates', true),
    await upsertRole(null, 'Employee', 'employee', 'Standard employee self-service portal access', true),
  ];

  // Seed Acme Corp Tenant Roles
  const adminRole = await upsertRole(tenant.id, 'Administrator', 'admin', 'Full administrative access', false);
  const hrRole = await upsertRole(tenant.id, 'HR Manager', 'hr_manager', 'Human Resources administration and document management', false);
  const legalRole = await upsertRole(tenant.id, 'Legal Manager', 'legal_manager', 'Legal compliance, contracts, NDA policies, and document vault management', false);
  await upsertRole(tenant.id, 'Team Leader', 'team_leader', 'Team supervision, attendance & leave approvals', false);
  await upsertRole(tenant.id, 'Employee', 'employee', 'Standard employee self-service portal access', false);

  for (const role of [superAdminRole, adminRole, hrRole, legalRole, ...templateRoles]) {
    for (const perm of permissionsList) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
        update: {},
        create: { roleId: role.id, permissionId: perm.id },
      });
    }
  }

  // ─── 5. Users ─────────────────────────────────────────────────────────────
  const adminHash = await bcrypt.hash('Admin@123', 10);

  let superAdmin = await prisma.user.findFirst({
    where: { email: 'akshad.dhole14@gmail.com' },
  });
  if (!superAdmin) {
    superAdmin = await prisma.user.create({
      data: {
        tenantId: null,
        email: 'akshad.dhole14@gmail.com',
        passwordHash: adminHash,
        isActive: true,
        isRootSeed: true,
      },
    });
  } else {
    superAdmin = await prisma.user.update({
      where: { id: superAdmin.id },
      data: { tenantId: null, isRootSeed: true },
    });
  }

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: superAdmin.id, roleId: superAdminRole.id } },
    update: {},
    create: { userId: superAdmin.id, roleId: superAdminRole.id },
  });

  let acmeAdmin = await prisma.user.findFirst({
    where: { email: 'admin@acme.com' },
  });
  if (!acmeAdmin) {
    acmeAdmin = await prisma.user.create({
      data: {
        tenantId: acmeTenant.id,
        email: 'admin@acme.com',
        passwordHash: adminHash,
        isActive: true,
      },
    });
  } else {
    acmeAdmin = await prisma.user.update({
      where: { id: acmeAdmin.id },
      data: { tenantId: acmeTenant.id },
    });
  }

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: acmeAdmin.id, roleId: adminRole.id } },
    update: {},
    create: { userId: acmeAdmin.id, roleId: adminRole.id },
  });

  // ─── 6. Acme Corp Company Admin Domain Entities ───────────────────────────
  const existingDept = await prisma.department.findFirst({ where: { tenantId: acmeTenant.id } });
  if (!existingDept) {
    // Departments
    const engDept = await prisma.department.create({
      data: { tenantId: acmeTenant.id, name: 'Engineering', code: 'ENG', costCenter: 'CC-101' },
    });
    const hrDept = await prisma.department.create({
      data: { tenantId: acmeTenant.id, name: 'Human Resources', code: 'HR', costCenter: 'CC-102' },
    });
    const salesDept = await prisma.department.create({
      data: { tenantId: acmeTenant.id, name: 'Sales & Marketing', code: 'SLS', costCenter: 'CC-103' },
    });

    // Designations
    const desigLead = await prisma.designation.create({
      data: { tenantId: acmeTenant.id, title: 'Lead Software Architect', code: 'ENG-01', grade: 'L5' },
    });
    const desigMgr = await prisma.designation.create({
      data: { tenantId: acmeTenant.id, title: 'Senior HR Operations Manager', code: 'HR-01', grade: 'L4' },
    });
    const desigExec = await prisma.designation.create({
      data: { tenantId: acmeTenant.id, title: 'Enterprise Account Executive', code: 'SLS-01', grade: 'L3' },
    });
    const desigIntern = await prisma.designation.create({
      data: { tenantId: acmeTenant.id, title: 'Software Engineering Intern', code: 'ENG-INT', grade: 'L7' },
    });

    // Branches
    const mainBranch = await prisma.branch.create({
      data: { tenantId: acmeTenant.id, name: 'San Francisco HQ', city: 'San Francisco', country: 'USA', isHeadquarters: true },
    });
    const nyBranch = await prisma.branch.create({
      data: { tenantId: acmeTenant.id, name: 'New York Office', city: 'New York', country: 'USA', isHeadquarters: false },
    });

    // Employees & Corresponding User Accounts
    const userPassHash = await bcrypt.hash('User@123', 10);

    const user1 = await prisma.user.create({
      data: { tenantId: acmeTenant.id, email: 'sarah.j@acme.com', passwordHash: userPassHash, isActive: true },
    });
    const emp1 = await prisma.employee.create({
      data: {
        tenantId: acmeTenant.id,
        userId: user1.id,
        employeeId: 'EMP-1001',
        firstName: 'Sarah',
        lastName: 'Jenkins',
        email: 'sarah.j@acme.com',
        phone: '+1 415 555 0192',
        joiningDate: new Date('2022-03-15'),
        departmentId: hrDept.id,
        designationId: desigMgr.id,
        branchId: mainBranch.id,
        salary: 125000,
        status: 'Active',
      },
    });

    const user2 = await prisma.user.create({
      data: { tenantId: acmeTenant.id, email: 'alex.r@acme.com', passwordHash: userPassHash, isActive: true },
    });
    const emp2 = await prisma.employee.create({
      data: {
        tenantId: acmeTenant.id,
        userId: user2.id,
        employeeId: 'EMP-1002',
        firstName: 'Alex',
        lastName: 'Rivera',
        email: 'alex.r@acme.com',
        phone: '+1 415 555 0184',
        joiningDate: new Date('2023-01-10'),
        departmentId: engDept.id,
        designationId: desigLead.id,
        branchId: mainBranch.id,
        salary: 160000,
        status: 'Active',
      },
    });

    const user3 = await prisma.user.create({
      data: { tenantId: acmeTenant.id, email: 'david.c@acme.com', passwordHash: userPassHash, isActive: true },
    });
    const emp3 = await prisma.employee.create({
      data: {
        tenantId: acmeTenant.id,
        userId: user3.id,
        employeeId: 'EMP-1003',
        firstName: 'David',
        lastName: 'Chen',
        email: 'david.c@acme.com',
        phone: '+1 212 555 0177',
        joiningDate: new Date('2024-06-01'),
        departmentId: salesDept.id,
        designationId: desigExec.id,
        branchId: nyBranch.id,
        salary: 95000,
        status: 'Active',
      },
    });

    // Attendance
    const todayStr = new Date().toISOString().split('T')[0];
    await prisma.attendance.createMany({
      data: [
        { tenantId: acmeTenant.id, employeeId: emp1.id, date: todayStr, checkIn: '08:55 AM', checkOut: '05:30 PM', status: 'Present' },
        { tenantId: acmeTenant.id, employeeId: emp2.id, date: todayStr, checkIn: '09:15 AM', checkOut: '06:10 PM', status: 'Late' },
        { tenantId: acmeTenant.id, employeeId: emp3.id, date: todayStr, checkIn: '09:00 AM', checkOut: '05:45 PM', status: 'Present' },
      ],
    });

    // Leave Requests
    await prisma.leaveRequest.create({
      data: {
        tenantId: acmeTenant.id,
        employeeId: emp2.id,
        leaveType: 'Casual',
        startDate: todayStr,
        endDate: todayStr,
        daysCount: 1,
        reason: 'Personal family matter',
        status: 'Pending',
      },
    });

    // Holidays
    await prisma.holiday.createMany({
      data: [
        { tenantId: acmeTenant.id, title: 'Labor Day', date: '2026-09-07', isMandatory: true },
        { tenantId: acmeTenant.id, title: 'Thanksgiving Day', date: '2026-11-26', isMandatory: true },
        { tenantId: acmeTenant.id, title: 'Christmas Day', date: '2026-12-25', isMandatory: true },
      ],
    });

    // Shifts
    await prisma.shift.createMany({
      data: [
        { tenantId: acmeTenant.id, name: 'General Day Shift', startTime: '09:00 AM', endTime: '06:00 PM', breakDuration: 60 },
        { tenantId: acmeTenant.id, name: 'APAC Shift', startTime: '06:00 AM', endTime: '03:00 PM', breakDuration: 45 },
      ],
    });

    // Payroll Config
    await prisma.payrollConfig.upsert({
      where: { tenantId: acmeTenant.id },
      update: {},
      create: { tenantId: acmeTenant.id, basicPercentage: 50, hraPercentage: 30, pfEnabled: true, esiEnabled: true, taxSlabType: 'New Regime' },
    });

    // Assets
    await prisma.asset.createMany({
      data: [
        { tenantId: acmeTenant.id, name: 'MacBook Pro 16" M3 Max', category: 'Laptop', serialNumber: 'MBP-2026-091', status: 'Assigned', assignedToId: emp2.id },
        { tenantId: acmeTenant.id, name: 'Dell UltraSharp 32" 4K', category: 'Monitor', serialNumber: 'DEL-8821-X', status: 'Assigned', assignedToId: emp1.id },
        { tenantId: acmeTenant.id, name: 'iPhone 15 Pro Max', category: 'Mobile', serialNumber: 'IPH-9912-A', status: 'Available' },
      ],
    });

    // Documents
    await prisma.document.createMany({
      data: [
        { tenantId: acmeTenant.id, title: 'Acme Employee Handbook 2026.pdf', category: 'Handbook', fileUrl: '/docs/handbook.pdf', fileSize: '2.4 MB' },
        { tenantId: acmeTenant.id, title: 'Information Security & NDA Policy.pdf', category: 'Policy', fileUrl: '/docs/sec_policy.pdf', fileSize: '1.1 MB' },
      ],
    });

    // Job Openings
    await prisma.jobOpening.createMany({
      data: [
        { tenantId: acmeTenant.id, title: 'Senior Full Stack Engineer', departmentId: engDept.id, vacancies: 3, status: 'Open' },
        { tenantId: acmeTenant.id, title: 'HR Generalist', departmentId: hrDept.id, vacancies: 1, status: 'Open' },
      ],
    });

    // Helpdesk Ticket
    await prisma.helpdeskTicket.create({
      data: { tenantId: acmeTenant.id, ticketNumber: 'TICK-4091', subject: 'Second Monitor Setup Request', category: 'IT', priority: 'Medium', status: 'Open' },
    });

    // Announcements
    await prisma.announcement.create({
      data: { tenantId: acmeTenant.id, title: 'Q3 All-Hands Company Meeting', content: 'Join us live this Thursday at 10 AM PST for Q3 product roadmap announcements.', category: 'Event' },
    });

    // Tenant Branding
    await prisma.tenantBranding.upsert({
      where: { tenantId: acmeTenant.id },
      update: {},
      create: { tenantId: acmeTenant.id, companyName: 'Acme Corporation', primaryColor: '#4f46e5', secondaryColor: '#06b6d4' },
    });
    // Employee Personnel Vault Documents
    await prisma.employeeDocument.createMany({
      data: [
        {
          tenantId: acmeTenant.id,
          employeeId: emp1.id,
          title: 'Offer Letter & Employment Agreement - Sarah Jenkins.pdf',
          category: 'ONBOARDING',
          subCategory: 'Offer Letter',
          fileUrl: '/docs/offer_letter_sarah.pdf',
          fileName: 'offer_letter_sarah.pdf',
          fileSize: '1.8 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'EMPLOYEE_VISIBLE',
          verificationStatus: 'VERIFIED',
          acknowledgmentStatus: 'SIGNED',
          acknowledgedAt: new Date('2022-03-16'),
          acknowledgedIp: '192.168.1.45',
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp1.id,
          title: 'Official Passport & ID Proof - Sarah Jenkins.pdf',
          category: 'KYC_IDENTITY',
          subCategory: 'National ID / Passport',
          fileUrl: '/docs/passport_sarah.pdf',
          fileName: 'passport_sarah.pdf',
          fileSize: '2.1 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'EMPLOYEE_VISIBLE',
          verificationStatus: 'VERIFIED',
          expiresAt: new Date('2030-08-20'),
          issuedAt: new Date('2020-08-21'),
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp1.id,
          title: 'Promotion to Lead HR Manager 2026.pdf',
          category: 'COMPENSATION_PROGRESSION',
          subCategory: 'Promotion Letter',
          fileUrl: '/docs/promotion_sarah.pdf',
          fileName: 'promotion_sarah.pdf',
          fileSize: '1.2 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'EMPLOYEE_VISIBLE',
          verificationStatus: 'VERIFIED',
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp2.id,
          title: 'H-1B Work Authorization Notice - Alex Rivera.pdf',
          category: 'KYC_IDENTITY',
          subCategory: 'Work Visa / Permit',
          fileUrl: '/docs/visa_alex.pdf',
          fileName: 'visa_alex.pdf',
          fileSize: '2.4 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'EMPLOYEE_VISIBLE',
          verificationStatus: 'PENDING_REVIEW',
          expiresAt: new Date(Date.now() + 45 * 86400000), // Expiring in 45 days
          issuedAt: new Date('2023-01-10'),
          acknowledgmentStatus: 'PENDING_ACK',
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp2.id,
          title: 'B.S. Computer Engineering Degree Certificate.pdf',
          category: 'ACADEMIC_VERIFICATION',
          subCategory: 'Degree Certificate',
          fileUrl: '/docs/degree_alex.pdf',
          fileName: 'degree_alex.pdf',
          fileSize: '3.1 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'EMPLOYEE_VISIBLE',
          verificationStatus: 'VERIFIED',
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp2.id,
          title: 'Confidential Exit Debrief & Handover Notes.pdf',
          category: 'EXIT_OFFBOARDING',
          subCategory: 'Exit Interview Questionnaire & Notes',
          fileUrl: '/docs/exit_debrief_alex.pdf',
          fileName: 'exit_debrief_alex.pdf',
          fileSize: '950 KB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'STRICTLY_CONFIDENTIAL_HR',
          verificationStatus: 'VERIFIED',
          description: 'HR and executive debrief interview regarding offboarding feedback.',
        },
        {
          tenantId: acmeTenant.id,
          employeeId: emp2.id,
          title: 'Formal Disciplinary Memo & PIP Milestone Agreement.pdf',
          category: 'PERFORMANCE_COMPLIANCE',
          subCategory: 'Performance Improvement Plan (PIP)',
          fileUrl: '/docs/pip_alex.pdf',
          fileName: 'pip_alex.pdf',
          fileSize: '1.1 MB',
          mimeType: 'application/pdf',
          confidentialityLevel: 'STRICTLY_CONFIDENTIAL_HR',
          verificationStatus: 'PENDING_REVIEW',
          description: 'Restricted performance tracking document.',
        },
      ],
    });
  }

  console.log('✔ Acme Corp Company Admin sample data seeded!');
  console.log('\n✅ Seeding completed successfully.\n');
  console.log('  Super Admin   →  akshad.dhole14@gmail.com  /  Admin@123');
  console.log('  Acme Admin    →  admin@acme.com        /  Admin@123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
