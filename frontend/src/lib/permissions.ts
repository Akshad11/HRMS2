import { Department } from '@/services/CompanyApiService';
export { getPermissionImpact, PERMISSION_IMPACT_MAP } from './permission-impacts';
export type { PermissionImpact } from './permission-impacts';

export interface ActionPermission {
  key: string;
  name: string;
  badge: 'VIEW' | 'CREATE' | 'EDIT' | 'APPROVE' | 'CONFIG' | 'DELETE' | 'EXECUTE' | 'SCOPE';
  description: string;
}

export interface ModulePermissionGroup {
  moduleKey: string;
  moduleName: string;
  category: string;
  description: string;
  actions: ActionPermission[];
}

export const GRANULAR_PERMISSION_GROUPS: ModulePermissionGroup[] = [
  {
    moduleKey: 'scope',
    moduleName: 'Data Visibility Scopes & Boundaries',
    category: 'Security & Scopes',
    description: 'Define organizational data boundaries (Self data only, Direct Subordinates / Reporting team, Department, or All Company).',
    actions: [
      {
        key: 'scope.self',
        name: 'View Self Data Only',
        badge: 'SCOPE',
        description: 'Restricts data access strictly to personal records (own leaves, attendance, profile, and payslips).',
      },
      {
        key: 'scope.team',
        name: 'View Direct Subordinates Only',
        badge: 'SCOPE',
        description: 'Restricts visibility and approvals to employees directly reporting to you as their manager.',
      },
      {
        key: 'scope.department',
        name: 'View Department Data Only',
        badge: 'SCOPE',
        description: 'Restricts data access to employees belonging to your assigned department.',
      },
      {
        key: 'scope.all',
        name: 'View All Organization Data',
        badge: 'SCOPE',
        description: 'Unrestricted company-wide visibility across all departments, branches, and staff.',
      },
    ],
  },
  {
    moduleKey: 'leave',
    moduleName: 'Leave & Holidays',
    category: 'Time Management',
    description: 'Leave policy rules, self leaves, team leave approvals, and holiday calendar.',
    actions: [
      {
        key: 'leave.view_self',
        name: 'View Self Leave Data Only',
        badge: 'VIEW',
        description: 'View personal leave balances, history, and own application timelines.',
      },
      {
        key: 'leave.view_team',
        name: 'View Direct Subordinates\' Leaves',
        badge: 'VIEW',
        description: 'View leave applications submitted by employees reporting to you.',
      },
      {
        key: 'leave.view_all',
        name: 'View All Company Leave Records',
        badge: 'VIEW',
        description: 'View company-wide leave balances, trends, and department applications.',
      },
      {
        key: 'leave.apply',
        name: 'Submit Personal Leave Requests',
        badge: 'CREATE',
        description: 'Submit personal leave applications for review.',
      },
      {
        key: 'leave.approve_team',
        name: 'Approve Leaves for Subordinates Only',
        badge: 'APPROVE',
        description: 'Approve, accept, or reject leave requests from direct reporting team members.',
      },
      {
        key: 'leave.approve',
        name: 'Approve / Accept All Company Leaves',
        badge: 'APPROVE',
        description: 'Approve, accept, or reject leave applications across all departments.',
      },
      {
        key: 'leave.configure',
        name: 'Configure Leave Policy (Leaves Setter)',
        badge: 'CONFIG',
        description: 'Configure leave types, annual quotas, accrual policies, and holiday calendar.',
      },
      {
        key: 'leave.assign',
        name: 'Set & Assign Employee Leaves',
        badge: 'CONFIG',
        description: 'Assign leave types (e.g. Sick Leave) to an employee and set/modify allowed total days.',
      },
    ],
  },
  {
    moduleKey: 'attendance',
    moduleName: 'Time & Attendance',
    category: 'Time Management',
    description: 'Clock logs, timesheets, shift rosters, and team attendance approvals.',
    actions: [
      {
        key: 'attendance.view_self',
        name: 'View Self Attendance Logs Only',
        badge: 'VIEW',
        description: 'View personal check-in/out timestamps and timesheet summary.',
      },
      {
        key: 'attendance.view_team',
        name: 'View Direct Subordinates\' Clock Logs',
        badge: 'VIEW',
        description: 'View clock logs and timesheets of employees reporting to you.',
      },
      {
        key: 'attendance.view_all',
        name: 'View All Company Attendance Logs',
        badge: 'VIEW',
        description: 'Inspect check-in/out logs across all departments and branches.',
      },
      {
        key: 'attendance.clock',
        name: 'Clock In / Clock Out',
        badge: 'EXECUTE',
        description: 'Record daily attendance check-ins and check-outs.',
      },
      {
        key: 'attendance.approve',
        name: 'Approve Attendance Logs',
        badge: 'APPROVE',
        description: 'Approve attendance regularization requests and manual log corrections.',
      },
      {
        key: 'attendance.configure',
        name: 'Configure Shifts & Rosters',
        badge: 'CONFIG',
        description: 'Set up work schedules, shift patterns, and grace period thresholds.',
      },
    ],
  },
  {
    moduleKey: 'employees',
    moduleName: 'Employee Directory',
    category: 'Workforce',
    description: 'Workforce directory, profiles, onboarding, and reporting lines.',
    actions: [
      {
        key: 'employees.view_self',
        name: 'View Self Profile Only',
        badge: 'VIEW',
        description: 'View personal profile, contact info, and employment documents.',
      },
      {
        key: 'employees.view_team',
        name: 'View Direct Subordinates\' Profiles',
        badge: 'VIEW',
        description: 'View profiles and details of employees reporting under you.',
      },
      {
        key: 'employees.view_all',
        name: 'View All Company Employees',
        badge: 'VIEW',
        description: 'Browse complete company workforce directory and org tree.',
      },
      {
        key: 'employees.create',
        name: 'Onboard New Employees',
        badge: 'CREATE',
        description: 'Onboard new staff, generate IDs, and assign portal access credentials.',
      },
      {
        key: 'employees.edit',
        name: 'Edit Profiles & Compensation',
        badge: 'EDIT',
        description: 'Update employee personal details, reporting managers, and salary packages.',
      },
      {
        key: 'employees.delete',
        name: 'Offboard / Archive Employees',
        badge: 'DELETE',
        description: 'Deactivate employee accounts and archive workforce records.',
      },
    ],
  },
  {
    moduleKey: 'payroll',
    moduleName: 'Payroll & Compensation',
    category: 'Finance',
    description: 'Monthly payroll runs, salary structures, payslips, and tax compliance.',
    actions: [
      {
        key: 'payroll.view_self',
        name: 'View Personal Payslips Only',
        badge: 'VIEW',
        description: 'Access personal monthly salary slips and tax statements.',
      },
      {
        key: 'payroll.view_all',
        name: 'View Company Salary & Payroll',
        badge: 'VIEW',
        description: 'Access company-wide compensation figures and payroll records.',
      },
      {
        key: 'payroll.process',
        name: 'Process Monthly Payroll',
        badge: 'EXECUTE',
        description: 'Run monthly payroll calculations, bonuses, and payment dispersals.',
      },
      {
        key: 'payroll.configure',
        name: 'Configure Payroll Settings',
        badge: 'CONFIG',
        description: 'Set up basic pay %, HRA, PF/ESI deductions, and tax slab regimes.',
      },
    ],
  },
  {
    moduleKey: 'recruitment',
    moduleName: 'Recruitment & Talent',
    category: 'Talent',
    description: 'Job postings, candidate applications, pipelines, and interview scheduling.',
    actions: [
      {
        key: 'recruitment.view',
        name: 'View Jobs & Candidates',
        badge: 'VIEW',
        description: 'Browse active job openings and applicant candidate resumes.',
      },
      {
        key: 'recruitment.manage',
        name: 'Post Jobs & Move Candidates',
        badge: 'EDIT',
        description: 'Create job postings, advance candidate hiring stages, and issue offer letters.',
      },
    ],
  },
  {
    moduleKey: 'assets',
    moduleName: 'Asset Allocation',
    category: 'Operations',
    description: 'Company hardware inventory, serial numbers, and device assignments.',
    actions: [
      {
        key: 'assets.view_self',
        name: 'View Self Assigned Assets Only',
        badge: 'VIEW',
        description: 'View personal hardware allocations and serial numbers.',
      },
      {
        key: 'assets.view_all',
        name: 'View All Company Assets',
        badge: 'VIEW',
        description: 'View full hardware inventory and allocation statuses.',
      },
      {
        key: 'assets.manage',
        name: 'Assign & Revoke Assets',
        badge: 'EDIT',
        description: 'Assign devices to employees and manage hardware returns.',
      },
    ],
  },
  {
    moduleKey: 'documents',
    moduleName: 'Document Vault',
    category: 'Operations',
    description: 'Company policies, compliance files, NDAs, and employee contracts.',
    actions: [
      {
        key: 'documents.view',
        name: 'View Policy Documents',
        badge: 'VIEW',
        description: 'Access company handbooks, compliance policies, and signed contracts.',
      },
      {
        key: 'documents.upload',
        name: 'Upload Company Documents',
        badge: 'CREATE',
        description: 'Upload new policy PDFs, agreement templates, and compliance forms.',
      },
      {
        key: 'documents.manage',
        name: 'Manage Documents',
        badge: 'EDIT',
        description: 'Manage document metadata, target audiences, categories, and lifecycle status.',
      },
      {
        key: 'documents.groups.manage',
        name: 'Manage Document Groups',
        badge: 'EDIT',
        description: 'Create, update, and manage pre-created document target groups.',
      },
      {
        key: 'documents.delete',
        name: 'Delete Documents',
        badge: 'DELETE',
        description: 'Remove outdated compliance files or erroneous uploads.',
      },
    ],
  },
  {
    moduleKey: 'employee_documents',
    moduleName: 'Employee Lifecycle & Confidential Dossiers',
    category: 'Operations',
    description: 'Manage employee letters, contracts, KYC/visa credentials, exit records, and confidential dossiers.',
    actions: [
      {
        key: 'employee_docs.view',
        name: 'View Employee Documents',
        badge: 'VIEW',
        description: 'Access employee lifecycle documents, onboarding letters, and submitted records.',
      },
      {
        key: 'employee_docs.view_confidential',
        name: 'View Confidential Dossiers',
        badge: 'VIEW',
        description: 'Access strictly confidential records (Exit interviews, disciplinary memos, BGV reports).',
      },
      {
        key: 'employee_docs.upload',
        name: 'Upload Employee Documents',
        badge: 'CREATE',
        description: 'Upload onboarding letters, compensation revisions, exit forms, and employee credentials.',
      },
      {
        key: 'employee_docs.verify',
        name: 'Verify & Approve Documents',
        badge: 'APPROVE',
        description: 'Review, approve, or reject employee-submitted credentials (KYC, visas, certifications).',
      },
      {
        key: 'employee_docs.download',
        name: 'Download Employee Documents',
        badge: 'VIEW',
        description: 'Download and export personnel files and compliance dossiers.',
      },
      {
        key: 'employee_docs.delete',
        name: 'Delete Employee Documents',
        badge: 'DELETE',
        description: 'Archive or permanently delete obsolete employee records from the vault.',
      },
    ],
  },
  {
    moduleKey: 'helpdesk',
    moduleName: 'Helpdesk & Support',
    category: 'Support',
    description: 'IT and HR support tickets, issue routing, and resolution status.',
    actions: [
      {
        key: 'helpdesk.view_self',
        name: 'View Self Support Tickets',
        badge: 'VIEW',
        description: 'View personally submitted support tickets and progress.',
      },
      {
        key: 'helpdesk.view_team',
        name: 'View Subordinates\' Tickets',
        badge: 'VIEW',
        description: 'View support tickets submitted by employees reporting under you.',
      },
      {
        key: 'helpdesk.manage',
        name: 'Resolve & Assign Tickets',
        badge: 'EDIT',
        description: 'Assign support tickets to team members and update resolution notes.',
      },
    ],
  },
  {
    moduleKey: 'timesheet',
    moduleName: 'Timesheets & Tasks',
    category: 'Time Management',
    description: 'Weekly timesheets, work log submissions, task tracking, and approvals.',
    actions: [
      {
        key: 'timesheet.view',
        name: 'View Timesheets',
        badge: 'VIEW',
        description: 'Access weekly timesheet records and team time submissions.',
      },
      {
        key: 'timesheet.submit',
        name: 'Submit Work Logs',
        badge: 'CREATE',
        description: 'Log project task hours and submit weekly timesheets for review.',
      },
      {
        key: 'timesheet.approve',
        name: 'Approve Timesheets',
        badge: 'APPROVE',
        description: 'Approve or reject timesheet submissions from team members.',
      },
      {
        key: 'tasks.view',
        name: 'View Assigned Tasks',
        badge: 'VIEW',
        description: 'Track assigned project tasks, deadlines, and execution progress.',
      },
    ],
  },
  {
    moduleKey: 'performance',
    moduleName: 'Performance, OKRs & Growth',
    category: 'Talent',
    description: 'Performance evaluations, OKR goals, training modules, and org structure.',
    actions: [
      {
        key: 'performance.view',
        name: 'View Performance & OKRs',
        badge: 'VIEW',
        description: 'Access individual performance appraisals and quarterly OKRs.',
      },
      {
        key: 'training.view',
        name: 'View Training & LMS',
        badge: 'VIEW',
        description: 'Access corporate learning management system and training modules.',
      },
      {
        key: 'organization.view',
        name: 'View Org Directory Tree',
        badge: 'VIEW',
        description: 'Access company organization structure and hierarchy tree.',
      },
    ],
  },
  {
    moduleKey: 'department_hubs',
    moduleName: 'Specialized Department Hubs & Approvals',
    category: 'Administration',
    description: 'Legal vetting, IT operations, approvals dashboard, and management hubs.',
    actions: [
      {
        key: 'legal.contracts',
        name: 'Legal Contract Vetting',
        badge: 'VIEW',
        description: 'Access employment agreements, NDAs, and legal compliance sign-offs.',
      },
      {
        key: 'legal.manage',
        name: 'Legal Operations Manager',
        badge: 'CONFIG',
        description: 'Manage legal document templates, privacy audits, and contract workflows.',
      },
      {
        key: 'it.manage',
        name: 'IT Infrastructure Manager',
        badge: 'CONFIG',
        description: 'Manage IT hardware allocation, software licenses, and security alerts.',
      },
      {
        key: 'asset.assign',
        name: 'Assign IT Hardware',
        badge: 'EDIT',
        description: 'Assign devices, laptops, and peripheral serial numbers to staff.',
      },
      {
        key: 'approvals.view',
        name: 'View Approvals Hub',
        badge: 'VIEW',
        description: 'Access consolidated manager approvals dashboard for leaves and attendance.',
      },
    ],
  },
  {
    moduleKey: 'settings',
    moduleName: 'Company Settings',
    category: 'Administration',
    description: 'Tenant identity, custom branding colors, working days, and currency settings.',
    actions: [
      {
        key: 'settings.view',
        name: 'View Company Identity',
        badge: 'VIEW',
        description: 'View company settings and tenant domain parameters.',
      },
      {
        key: 'settings.manage',
        name: 'Update Portal Config & Currency',
        badge: 'CONFIG',
        description: 'Modify company branding, currency symbols, and working days.',
      },
    ],
  },
  {
    moduleKey: 'subordinates',
    moduleName: 'Subordinates & Team Oversight',
    category: 'Team Management',
    description: 'Subordinate team directory, attendance clock-ins, timesheets, and leave approvals.',
    actions: [
      {
        key: 'subordinates.view',
        name: 'View Direct Subordinates List',
        badge: 'VIEW',
        description: 'Access the list and profiles of direct subordinates reporting to you.',
      },
      {
        key: 'subordinates.clockins',
        name: 'View Subordinates Clock-ins & Attendance',
        badge: 'VIEW',
        description: 'Monitor live clock-ins, daily logs, and work hours of your subordinates.',
      },
      {
        key: 'subordinates.timesheet',
        name: 'View & Review Subordinates Timesheets',
        badge: 'APPROVE',
        description: 'Review and approve/reject timesheets submitted by direct reportees.',
      },
      {
        key: 'subordinates.leave',
        name: 'View & Approve Subordinates Leaves',
        badge: 'APPROVE',
        description: 'View leave requests and approve/reject leave applications of subordinates.',
      },
    ],
  },
  {
    moduleKey: 'email',
    moduleName: 'Email Automation & HTML Builder',
    category: 'Communication & Automation',
    description: 'HTML email template customizer, workflow email automation triggers, and Tenant Admin bulk email dispatching.',
    actions: [
      {
        key: 'email.templates',
        name: 'Build & Edit HTML Email Templates',
        badge: 'CONFIG',
        description: 'Create, modify, and customize HTML email templates with dynamic tokens.',
      },
      {
        key: 'email.workflows',
        name: 'Manage Workflow Email Automation Rules',
        badge: 'CONFIG',
        description: 'Configure automated email trigger rules mapped to workflow events.',
      },
      {
        key: 'email.broadcast',
        name: 'Dispatch Bulk Tenant Broadcasts',
        badge: 'EXECUTE',
        description: 'Send bulk email broadcasts and policy notices to all or selected employees.',
      },
      {
        key: 'email.manage',
        name: 'Full Email Automation Administration',
        badge: 'CONFIG',
        description: 'Full admin rights to email templates, automation rules, broadcast dispatchers, and logs.',
      },
    ],
  },
];

// Flat array of all action keys
export const ALL_ACTION_KEYS = GRANULAR_PERMISSION_GROUPS.flatMap((g) => g.actions.map((a) => a.key));

export const SUBORDINATES_TOPUP_PERMISSIONS: string[] = [
  'scope.team',
  'subordinates.view',
  'subordinates.clockins',
  'subordinates.timesheet',
  'subordinates.leave',
  'leave.view_team',
  'leave.approve_team',
  'attendance.view_team',
  'attendance.approve',
  'employees.view_team',
  'timesheet.approve',
];

export const DEFAULT_DEPARTMENT_PRESETS: Record<string, string[]> = {
  FullAccess: ALL_ACTION_KEYS,
  
  // 1. Employee (Sales & Others) - Only clock-ins, timesheets, and leaves
  EmployeeStandard: [
    'scope.self',
    'attendance.view_self',
    'attendance.clock',
    'timesheet.view',
    'timesheet.submit',
    'leave.view_self',
    'leave.apply',
    'employees.view_self',
    'documents.view',
  ],

  // Top-Up Preset for Employees managing subordinates
  SubordinatesTopUp: SUBORDINATES_TOPUP_PERMISSIONS,
  SubordinatesScope: SUBORDINATES_TOPUP_PERMISSIONS,

  // 2. HR (Human Resources & Operations)
  HROps: [
    'scope.department',
    'scope.all',
    // Self-Service Basics
    'attendance.view_self',
    'attendance.clock',
    'timesheet.view',
    'timesheet.submit',
    'leave.view_self',
    'leave.apply',
    'employees.view_self',
    // Management Rights
    'employees.view_all',
    'employees.create',
    'employees.edit',
    'employees.delete',
    'employee.manage',
    'hr.manage',
    'leave.view_all',
    'leave.approve',
    'leave.configure',
    'leave.assign',
    'attendance.view_all',
    'attendance.approve',
    'attendance.configure',
    'recruitment.view',
    'recruitment.manage',
    // Company Document Vault
    'documents.view',
    'documents.upload',
    'documents.manage',
    'documents.groups.manage',
    'documents.delete',
    // Personnel Dossiers & Lifecycle Documents
    'employee_docs.view',
    'employee_docs.view_confidential',
    'employee_docs.upload',
    'employee_docs.verify',
    'employee_docs.download',
    'employee_docs.delete',
    'helpdesk.manage',
    'performance.view',
    'training.view',
    'organization.view',
    // Email Automation
    'email.templates',
    'email.workflows',
    'email.broadcast',
  ],

  // 3. Legal & Compliance
  Legal: [
    'scope.all',
    // Self-Service Basics
    'attendance.view_self',
    'attendance.clock',
    'timesheet.view',
    'timesheet.submit',
    'leave.view_self',
    'leave.apply',
    'employees.view_self',
    // Legal Rights
    'legal.contracts',
    'legal.manage',
    // Company Document Vault
    'documents.view',
    'documents.upload',
    'documents.manage',
    'documents.groups.manage',
    'documents.delete',
    // Employee Dossiers, Contracts, NDAs & Compliance Files
    'employee_docs.view',
    'employee_docs.view_confidential',
    'employee_docs.upload',
    'employee_docs.verify',
    'employee_docs.download',
    'employees.view_all',
    'organization.view',
    // Email Automation
    'email.templates',
    'email.workflows',
  ],

  // 4. IT Support & Assets
  ITSupport: [
    'scope.all',
    // Self-Service Basics
    'attendance.view_self',
    'attendance.clock',
    'timesheet.view',
    'timesheet.submit',
    'leave.view_self',
    'leave.apply',
    'employees.view_self',
    // IT Rights
    'it.manage',
    'asset.assign',
    'assets.view_all',
    'assets.manage',
    'assets.view_self',
    'helpdesk.view_team',
    'helpdesk.manage',
    'documents.view',
    'settings.view',
    'employees.view_all',
    'email.broadcast',
  ],

  // 5. Dedicated Email Presets
  EmailAutomationAdmin: [
    'scope.all',
    'email.templates',
    'email.workflows',
    'email.broadcast',
    'email.manage',
  ],
  EmailTemplateDesigner: [
    'scope.all',
    'email.templates',
  ],

  TeamManager: [
    'scope.team',
    'leave.view_team',
    'leave.apply',
    'leave.approve_team',
    'attendance.view_team',
    'attendance.approve',
    'employees.view_team',
    'helpdesk.view_team',
    'documents.view',
    'subordinates.view',
    'subordinates.clockins',
    'subordinates.timesheet',
    'subordinates.leave',
  ],

  FinanceOps: [
    'scope.all',
    'payroll.view_all',
    'payroll.process',
    'payroll.configure',
    'employees.view_all',
    'documents.view',
    'settings.view',
  ],
};

/**
 * Checks whether a department has permission for a specific action key.
 * Supports exact matching, parent module matching, wildcard '*', and empty array fallback.
 */
export function hasDepartmentPermission(
  department: Department | null | undefined,
  actionKey: string
): boolean {
  if (!department) return true; // Default fallback for unassigned employees
  if (!department.permissions || department.permissions.length === 0) return true; // Default open fallback
  
  const perms = department.permissions;
  if (perms.includes('*') || perms.includes('admin.full_access')) return true;

  // Exact action match (e.g. "scope.self", "leave.view_team", "leave.approve_team")
  if (perms.includes(actionKey)) return true;

  // Generic action prefix fallback (e.g. "leave.view_team" matches "leave.view" or "leave")
  const parts = actionKey.split('.');
  if (parts.length > 1) {
    const parentModule = parts[0];
    const actionType = parts[1].split('_')[0]; // "view_team" -> "view"
    if (perms.includes(`${parentModule}.${actionType}`)) return true;
    if (perms.includes(parentModule)) return true;
  }

  return false;
}

export function checkPermission(userPermissions: string[], permission: string): boolean {
  if (!userPermissions || userPermissions.length === 0) return false;

  // 1. SuperAdmin / Wildcard Overrides
  if (
    userPermissions.includes('*') ||
    userPermissions.includes('admin.full_access') ||
    userPermissions.includes('super_admin')
  ) {
    return true;
  }

  // Clean target permission and user permissions list (strip leading "tenant.")
  const target = permission.replace(/^tenant\./, '');
  const cleanUserPerms = new Set(userPermissions.map((p) => p.replace(/^tenant\./, '')));

  // 2. Exact match check
  if (cleanUserPerms.has(target) || cleanUserPerms.has(permission)) {
    return true;
  }

  if (
    target === 'subordinates.view' ||
    target === 'subordinates.clockins' ||
    target === 'subordinates.timesheet' ||
    target === 'subordinates.leave' ||
    target === 'scope.team'
  ) {
    return (
      cleanUserPerms.has(target) ||
      cleanUserPerms.has('scope.team') ||
      cleanUserPerms.has('subordinates.view') ||
      cleanUserPerms.has('subordinates.clockins') ||
      cleanUserPerms.has('subordinates.timesheet') ||
      cleanUserPerms.has('subordinates.leave') ||
      cleanUserPerms.has('leave.view_team') ||
      cleanUserPerms.has('attendance.view_team') ||
      cleanUserPerms.has('employees.view_team') ||
      cleanUserPerms.has('hr.manage') ||
      cleanUserPerms.has('scope.all') ||
      cleanUserPerms.has('employees.view_all')
    );
  }

  // 3. Module & Action mapping for management permissions (strict equivalence)
  if (target === 'hr.manage' || target === 'employee.manage' || target === 'hr.view' || target === 'hr.read' || target === 'hr') {
    return (
      cleanUserPerms.has('employees.view_all') ||
      cleanUserPerms.has('employees.view') ||
      cleanUserPerms.has('employees.create') ||
      cleanUserPerms.has('employees.edit') ||
      cleanUserPerms.has('employees.manage') ||
      cleanUserPerms.has('employee.create') ||
      cleanUserPerms.has('employee.manage') ||
      cleanUserPerms.has('hr.manage') ||
      cleanUserPerms.has('hr.view') ||
      cleanUserPerms.has('hr.read') ||
      cleanUserPerms.has('hr') ||
      cleanUserPerms.has('leave.view_all') ||
      cleanUserPerms.has('leave.assign') ||
      cleanUserPerms.has('leave.configure') ||
      cleanUserPerms.has('attendance.view_all') ||
      cleanUserPerms.has('attendance.configure') ||
      cleanUserPerms.has('payroll.view_all') ||
      cleanUserPerms.has('payroll.process') ||
      cleanUserPerms.has('recruitment.manage') ||
      cleanUserPerms.has('scope.department') ||
      cleanUserPerms.has('scope.all') ||
      cleanUserPerms.has('role.manage')
    );
  }

  if (target === 'employees.create' || target === 'employee.create') {
    return (
      cleanUserPerms.has('employees.create') ||
      cleanUserPerms.has('employee.create') ||
      cleanUserPerms.has('employees.manage') ||
      cleanUserPerms.has('employee.manage') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'employees.view_all') {
    return (
      cleanUserPerms.has('employees.view_all') ||
      cleanUserPerms.has('employees.manage') ||
      cleanUserPerms.has('employee.manage') ||
      cleanUserPerms.has('hr.manage') ||
      cleanUserPerms.has('employees.create')
    );
  }

  if (target === 'leave.approve') {
    return (
      cleanUserPerms.has('leave.approve') ||
      cleanUserPerms.has('leave.approve_team') ||
      cleanUserPerms.has('leave.manage') ||
      cleanUserPerms.has('leave.assign') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'attendance.approve') {
    return (
      cleanUserPerms.has('attendance.approve') ||
      cleanUserPerms.has('attendance.manage') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'payroll.process') {
    return (
      cleanUserPerms.has('payroll.process') ||
      cleanUserPerms.has('payroll.manage') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'documents.upload') {
    return (
      cleanUserPerms.has('documents.upload') ||
      cleanUserPerms.has('documents.manage') ||
      cleanUserPerms.has('employee_docs.upload') ||
      cleanUserPerms.has('legal.manage') ||
      cleanUserPerms.has('legal.contracts') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'employee_docs.upload') {
    return (
      cleanUserPerms.has('employee_docs.upload') ||
      cleanUserPerms.has('documents.upload') ||
      cleanUserPerms.has('legal.manage') ||
      cleanUserPerms.has('legal.contracts') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'employee_docs.view') {
    return (
      cleanUserPerms.has('employee_docs.view') ||
      cleanUserPerms.has('employee_docs.view_confidential') ||
      cleanUserPerms.has('documents.view') ||
      cleanUserPerms.has('legal.manage') ||
      cleanUserPerms.has('legal.contracts') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'it.manage') {
    return (
      cleanUserPerms.has('it.manage') ||
      cleanUserPerms.has('it') ||
      cleanUserPerms.has('asset.assign') ||
      cleanUserPerms.has('assets.manage')
    );
  }

  if (target === 'legal.manage' || target === 'legal.contracts') {
    return (
      cleanUserPerms.has('legal.manage') ||
      cleanUserPerms.has('legal.contracts') ||
      cleanUserPerms.has('legal')
    );
  }

  // 4. Generic Sidebar View Fallback Checks
  if (target === 'attendance.view') {
    return (
      cleanUserPerms.has('attendance.view') ||
      cleanUserPerms.has('attendance.view_self') ||
      cleanUserPerms.has('attendance.view_team') ||
      cleanUserPerms.has('attendance.view_all') ||
      cleanUserPerms.has('attendance.clock') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'leave.view') {
    return (
      cleanUserPerms.has('leave.view') ||
      cleanUserPerms.has('leave.view_self') ||
      cleanUserPerms.has('leave.view_team') ||
      cleanUserPerms.has('leave.view_all') ||
      cleanUserPerms.has('leave.apply') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'payroll.view') {
    return (
      cleanUserPerms.has('payroll.view') ||
      cleanUserPerms.has('payroll.view_self') ||
      cleanUserPerms.has('payroll.view_all') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'asset.view' || target === 'assets.view') {
    return (
      cleanUserPerms.has('asset.view') ||
      cleanUserPerms.has('assets.view') ||
      cleanUserPerms.has('assets.view_self') ||
      cleanUserPerms.has('assets.view_all') ||
      cleanUserPerms.has('assets.manage') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  if (target === 'helpdesk.view') {
    return (
      cleanUserPerms.has('helpdesk.view') ||
      cleanUserPerms.has('helpdesk.view_self') ||
      cleanUserPerms.has('helpdesk.view_team') ||
      cleanUserPerms.has('helpdesk.manage') ||
      cleanUserPerms.has('hr.manage')
    );
  }

  return false;
}

export function checkAnyPermission(userPermissions: string[], permissionList: string[]): boolean {
  if (!userPermissions || userPermissions.length === 0) return false;
  return permissionList.some((p) => checkPermission(userPermissions, p));
}

export function checkAllPermissions(userPermissions: string[], permissionList: string[]): boolean {
  if (!userPermissions || userPermissions.length === 0) return false;
  return permissionList.every((p) => checkPermission(userPermissions, p));
}
