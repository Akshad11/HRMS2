import { Department } from '@/services/CompanyApiService';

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
        key: 'documents.delete',
        name: 'Delete Documents',
        badge: 'DELETE',
        description: 'Remove outdated compliance files or erroneous uploads.',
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
];

// Flat array of all action keys
export const ALL_ACTION_KEYS = GRANULAR_PERMISSION_GROUPS.flatMap((g) => g.actions.map((a) => a.key));

export const DEFAULT_DEPARTMENT_PRESETS: Record<string, string[]> = {
  FullAccess: ALL_ACTION_KEYS,
  SelfServiceOnly: [
    'scope.self',
    'leave.view_self',
    'leave.apply',
    'attendance.view_self',
    'attendance.clock',
    'employees.view_self',
    'payroll.view_self',
    'assets.view_self',
    'helpdesk.view_self',
    'documents.view',
  ],
  TeamManager: [
    'scope.team',
    'leave.view_team',
    'leave.apply',
    'leave.approve_team', // Can accept/approve leaves for employees working under them!
    'attendance.view_team',
    'attendance.approve',
    'employees.view_team',
    'helpdesk.view_team',
    'documents.view',
  ],
  HROps: [
    'scope.department',
    'employees.view_all',
    'employees.create',
    'employees.edit',
    'leave.view_all',
    'leave.approve',
    'leave.configure',
    'leave.assign',
    'attendance.view_all',
    'attendance.approve',
    'recruitment.view',
    'recruitment.manage',
    'documents.view',
    'documents.upload',
  ],
  LeaveSetterOnly: [
    'scope.self',
    'leave.view_self',
    'leave.configure', // Can set/configure leaves, but CANNOT accept/approve leaves!
    'leave.assign',
    'attendance.view_self',
    'employees.view_self',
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
      cleanUserPerms.has('leave.approve') ||
      cleanUserPerms.has('leave.assign') ||
      cleanUserPerms.has('leave.configure') ||
      cleanUserPerms.has('attendance.view_all') ||
      cleanUserPerms.has('attendance.approve') ||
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
