export interface PermissionImpact {
  whatHappens: string;
  unlockedFeatures: string[];
  scope: 'Self' | 'Team / Subordinates' | 'Department' | 'Company-Wide';
  riskLevel: 'Safe' | 'Operational' | 'Managerial' | 'Sensitive' | 'Admin & Policy' | 'High-Risk';
  recommendedFor: string;
}

export const PERMISSION_IMPACT_MAP: Record<string, PermissionImpact> = {
  // Scopes & Boundaries
  'scope.self': {
    whatHappens: 'Restricts the employee strictly to personal records. They cannot view coworkers’ leaves, attendance, timesheets, or salaries.',
    unlockedFeatures: ['Personal dashboard view', 'Own punch card & logs', 'Personal leave balances', 'Personal profile'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'Standard Employees, Individual Contributors, New Hires',
  },
  'scope.team': {
    whatHappens: 'Unlocks visibility over direct subordinates (employees who have this user set as their reporting manager).',
    unlockedFeatures: ['Subordinates portal section', 'Direct reports attendance list', 'Team leave approval queue', 'Team timesheets review'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers, Project Supervisors',
  },
  'scope.department': {
    whatHappens: 'Grants data visibility over all employees belonging to the user’s assigned department.',
    unlockedFeatures: ['Department employee roster', 'Department leave calendar', 'Department shift & attendance schedule'],
    scope: 'Department',
    riskLevel: 'Operational',
    recommendedFor: 'Department Heads, Department Coordinators',
  },
  'scope.all': {
    whatHappens: 'Grants unrestricted company-wide visibility across all departments, branches, and employees.',
    unlockedFeatures: ['Complete workforce directory', 'Organization-wide leave & attendance calendars', 'Cross-department rosters'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Operations, Executive Leadership, Company Admins',
  },

  // Leaves & Holidays
  'leave.view_self': {
    whatHappens: 'Allows the user to view their own personal leave balances (Sick, Casual, Paid) and past application timelines.',
    unlockedFeatures: ['Leave balance counters', 'Personal leave history table', 'Status tracking badges (Pending, Approved)'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'leave.view_team': {
    whatHappens: 'Allows the user to view leave applications submitted by their direct reporting team members.',
    unlockedFeatures: ['Team leave applications list', 'Subordinate absence calendar', 'Application dates and reasons'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers',
  },
  'leave.view_all': {
    whatHappens: 'Allows the user to view all employee leave requests and balances across the entire organization.',
    unlockedFeatures: ['Organization leave registry', 'Company-wide leave calendar', 'Leave quota utilization reports'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Operations, Company Admins',
  },
  'leave.apply': {
    whatHappens: 'Enables the "Apply for Leave" button, allowing the user to submit personal leave applications for manager review.',
    unlockedFeatures: ['"Apply Leave" modal & action button', 'Date range picker', 'Leave category selection', 'Reason note input'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'leave.approve_team': {
    whatHappens: 'Grants authority to accept, approve, or reject leave requests submitted by direct subordinates.',
    unlockedFeatures: ['"Approve" & "Reject" buttons on team leave cards', 'Approval remarks input', 'Automated decision email triggers'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Line Managers',
  },
  'leave.approve': {
    whatHappens: 'Grants global authority to approve or reject leave applications for ANY employee across all departments.',
    unlockedFeatures: ['Universal leave approval actions', 'Override manager decisions', 'Batch leave approvals'],
    scope: 'Company-Wide',
    riskLevel: 'Managerial',
    recommendedFor: 'HR Managers, Operations Directors',
  },
  'leave.configure': {
    whatHappens: 'Policy Setter rights: configure annual quotas, accrual rules, carry-forward limits, and public holiday calendars.',
    unlockedFeatures: ['Leave type builder (Sick, Annual, Maternity)', 'Annual quota quotas', 'Accrual & carry-forward rules', 'Holiday calendar manager'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'HR Policy Admins (Keep separate from routine Approvers!)',
  },
  'leave.assign': {
    whatHappens: 'Allows manually adjusting, crediting, or debiting leave days allocated to individual employees.',
    unlockedFeatures: ['Employee leave balance adjustment modal', 'Credit/debit manual quota override', 'Leave allocation editor'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Operations Specialists',
  },

  // Time & Attendance
  'attendance.view_self': {
    whatHappens: 'Allows employee to see their own check-in/out timestamps, daily work hours, and punch card history.',
    unlockedFeatures: ['Personal punch history timeline', 'Daily work hours counter', 'Monthly attendance view'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'attendance.view_team': {
    whatHappens: 'Allows managers to view daily clock-in status, timestamps, and work hours of their direct reports.',
    unlockedFeatures: ['Team daily attendance roster', 'Late arrival badges for team', 'Subordinate punch logs'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers',
  },
  'attendance.view_all': {
    whatHappens: 'Grants company-wide visibility to inspect attendance logs, biometric/web punches, and absence trackers for all staff.',
    unlockedFeatures: ['Company attendance logs registry', 'Branch-wise attendance reports', 'Attendance export to CSV/Excel'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Operations, Facilities, Admins',
  },
  'attendance.clock': {
    whatHappens: 'Enables the "Clock In" and "Clock Out" action buttons on dashboard and web punch terminal.',
    unlockedFeatures: ['"Clock In" button', '"Clock Out" button', 'Active shift live timer', 'Break tracker'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees requiring attendance tracking',
  },
  'attendance.approve': {
    whatHappens: 'Enables approving or rejecting attendance regularization requests (e.g. manual punch corrections, missed punches).',
    unlockedFeatures: ['Regularization review cards', '"Approve Regularization" button', 'Overtime adjustment approvals'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Line Managers, HR',
  },
  'attendance.configure': {
    whatHappens: 'Allows configuring shifts, work timings, grace periods, half-day deduction thresholds, and roster patterns.',
    unlockedFeatures: ['Shift schedule creator', 'Grace period config', 'Half-day thresholds', 'Roster rotation mapper'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'HR Operations, Operations Admins',
  },

  // Employees Directory
  'employees.view_self': {
    whatHappens: 'Allows employee to view and review their own profile details, emergency contacts, and job title.',
    unlockedFeatures: ['"My Profile" page', 'Personal contact details view', 'Assigned branch & designation card'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'employees.view_team': {
    whatHappens: 'Allows managers to view profiles, job titles, and contact information of their direct subordinates.',
    unlockedFeatures: ['Team members profile cards', 'Subordinate contact info', 'Team emergency contacts'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers',
  },
  'employees.view_all': {
    whatHappens: 'Allows searching and viewing all employee profiles across the entire company workforce directory.',
    unlockedFeatures: ['Full company directory search', 'Department & designation filters', 'Colleague contact cards'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'HR Ops, Managers, Internal Communications',
  },
  'employees.create': {
    whatHappens: 'Enables onboarding new employees: creating employee records, auto-generating IDs, and provisioning portal access.',
    unlockedFeatures: ['"Onboard New Employee" button & form', 'Employee ID generation', 'Department & Designation assignment', 'Login account creation'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Specialists, Talent Operations',
  },
  'employees.edit': {
    whatHappens: 'Allows updating employee profiles, department transfers, designation promotions, reporting manager, and salary packages.',
    unlockedFeatures: ['"Edit Employee" modal', 'Department transfer selector', 'Manager reassignment', 'Compensation & salary package editor'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Managers, Operations Directors',
  },
  'employees.delete': {
    whatHappens: 'Allows terminating, offboarding, or deactivating employee accounts and immediately blocking portal access.',
    unlockedFeatures: ['"Deactivate Account" button', '"Terminate Employee" exit flow', 'Workforce archiving'],
    scope: 'Company-Wide',
    riskLevel: 'High-Risk',
    recommendedFor: 'HR Directors, Company Admins',
  },

  // Payroll
  'payroll.view_self': {
    whatHappens: 'Allows employee to securely view and download their own monthly salary slips and tax deduction statements.',
    unlockedFeatures: ['Monthly payslip PDF downloads', 'Earnings & deductions summary', 'Yearly tax deduction cards'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'payroll.view_all': {
    whatHappens: 'Grants access to inspect salary packages, compensation figures, and payroll reports of all employees.',
    unlockedFeatures: ['Company salary registry', 'Monthly payroll summary ledger', 'Department compensation reports'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'Finance Team, Payroll Accountants, C-Level',
  },
  'payroll.process': {
    whatHappens: 'Allows executing monthly payroll calculations, bonuses, deductions, generating payslips, and marking payouts.',
    unlockedFeatures: ['"Run Monthly Payroll" wizard', 'Batch payslip generation', 'Disbursement finalization button'],
    scope: 'Company-Wide',
    riskLevel: 'High-Risk',
    recommendedFor: 'Payroll Accountants, Finance Directors',
  },
  'payroll.configure': {
    whatHappens: 'Allows configuring salary structures, HRA allowances, tax slabs, PF, ESI, and statutory deduction regimes.',
    unlockedFeatures: ['Salary component builder', 'Tax slab config', 'Statutory deduction rules', 'Currency & pay frequency config'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'Finance Directors, HR Policy Admins',
  },

  // Recruitment
  'recruitment.view': {
    whatHappens: 'Allows browsing active job postings, applicant pipelines, and submitted candidate resumes.',
    unlockedFeatures: ['Job openings list', 'Candidate resumes viewer', 'Hiring pipeline board'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'Recruiters, Hiring Managers',
  },
  'recruitment.manage': {
    whatHappens: 'Allows publishing new job requisitions, advancing candidates through hiring stages, and generating offer letters.',
    unlockedFeatures: ['"Post Job" form', 'Candidate stage transition buttons', 'Offer letter generator'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'Recruitment Leads, Talent Acquisition HR',
  },

  // Assets
  'assets.view_self': {
    whatHappens: 'Allows employee to see laptops, screens, and equipment currently allocated to them.',
    unlockedFeatures: ['"My Assigned Assets" tab', 'Hardware serial numbers & model names', 'Handover dates'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'assets.view_all': {
    whatHappens: 'Allows viewing complete company hardware inventory, stock counts, and allocation statuses.',
    unlockedFeatures: ['Full IT inventory registry', 'Stock availability counters', 'Asset warranty tracking'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'IT Support, Office Operations',
  },
  'assets.manage': {
    whatHappens: 'Allows assigning devices to staff, registering new hardware purchases, and logging asset returns/decommissions.',
    unlockedFeatures: ['"Assign Asset" modal', 'New hardware intake form', 'Asset return & inspection checklist'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'IT Administrators, Hardware Managers',
  },

  // Company Documents
  'documents.view': {
    whatHappens: 'Allows viewing and downloading published company handbooks, compliance policies, and NDAs.',
    unlockedFeatures: ['Document vault browser', 'Download policy PDFs', 'Handbook viewer'],
    scope: 'Company-Wide',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'documents.upload': {
    whatHappens: 'Allows uploading new company policy PDFs, standard agreements, and compliance notices.',
    unlockedFeatures: ['"Upload Document" button & modal', 'Document category selector', 'Target audience tagger'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'HR Ops, Legal, Compliance',
  },
  'documents.manage': {
    whatHappens: 'Allows modifying document metadata, updating published versions, and setting audience group access.',
    unlockedFeatures: ['Document editor modal', 'Audience restriction controls', 'Document version history'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Ops, Legal, Compliance',
  },
  'documents.groups.manage': {
    whatHappens: 'Allows creating and managing custom target groups (e.g. "Engineers", "Contractors", "Senior Leadership").',
    unlockedFeatures: ['Target groups manager', 'Add/remove members from audience groups'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'HR Ops, Internal Comms',
  },
  'documents.delete': {
    whatHappens: 'Allows permanently deleting or revoking published company documents from the vault.',
    unlockedFeatures: ['"Delete Document" action', 'Revoke document access flow'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Admins, Legal Counsel',
  },

  // Employee Lifecycle Documents & Confidential Dossiers
  'employee_docs.view': {
    whatHappens: 'Allows viewing employee lifecycle files (onboarding forms, resumes, diplomas, and identity documents).',
    unlockedFeatures: ['Employee documents dossier tab', 'KYC identity cards view', 'Offer letter history'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Specialists, Department Heads',
  },
  'employee_docs.view_confidential': {
    whatHappens: 'Unlocks highest-tier confidential dossiers: exit interviews, disciplinary warnings, background verification (BGV) reports.',
    unlockedFeatures: ['Confidential dossiers tab', 'Disciplinary memo viewer', 'BGV verification reports'],
    scope: 'Company-Wide',
    riskLevel: 'High-Risk',
    recommendedFor: 'HR Director, Legal Counsel, Chief People Officer',
  },
  'employee_docs.upload': {
    whatHappens: 'Allows uploading official letters, appraisal memos, promotion notices, and employee KYC credentials.',
    unlockedFeatures: ['"Upload Employee File" modal', 'Confidential flag toggle', 'Category tagger'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'HR Specialists, Onboarding Coordinators',
  },
  'employee_docs.verify': {
    whatHappens: 'Enables reviewing, verifying, approving, or rejecting employee-submitted KYC credentials (passports, tax IDs).',
    unlockedFeatures: ['"Verify & Approve" action', '"Reject Submission" dialog with feedback note', 'Verified status badge'],
    scope: 'Company-Wide',
    riskLevel: 'Managerial',
    recommendedFor: 'HR Compliance Officers',
  },
  'employee_docs.download': {
    whatHappens: 'Allows exporting and downloading employee personal files and verification packets.',
    unlockedFeatures: ['"Download Dossier" button', 'Batch document export'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Specialists, Internal Auditors',
  },
  'employee_docs.delete': {
    whatHappens: 'Allows permanently deleting employee dossier records from their vault.',
    unlockedFeatures: ['"Delete Dossier File" action'],
    scope: 'Company-Wide',
    riskLevel: 'High-Risk',
    recommendedFor: 'HR Admins, Legal Counsel',
  },

  // Helpdesk
  'helpdesk.view_self': {
    whatHappens: 'Allows submitting IT or HR support tickets and tracking personal ticket progress.',
    unlockedFeatures: ['"New Ticket" button & modal', 'Personal ticket list', 'Ticket resolution status timeline'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'helpdesk.view_team': {
    whatHappens: 'Allows viewing support tickets submitted by direct subordinates to monitor operational blockers.',
    unlockedFeatures: ['Team support tickets queue', 'Subordinate issue escalation status'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers',
  },
  'helpdesk.manage': {
    whatHappens: 'Allows assigning tickets to technicians, changing ticket status (In Progress, Resolved), and posting internal notes.',
    unlockedFeatures: ['Ticket assignment selector', 'Status changer (Open, In Progress, Resolved)', 'Technician private notes'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'IT Support, HR Operations Agents',
  },

  // Timesheet
  'timesheet.view': {
    whatHappens: 'Allows viewing weekly timesheet schedules and logged hours on projects.',
    unlockedFeatures: ['Weekly timesheet calendar view', 'Total logged hours summary'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees logging work hours',
  },
  'timesheet.submit': {
    whatHappens: 'Enables submitting weekly timesheet logs for manager review and approval.',
    unlockedFeatures: ['"Submit Timesheet" button', 'Daily task hours input fields', 'Submission confirmation notice'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees logging work hours',
  },
  'timesheet.approve': {
    whatHappens: 'Allows managers to review and approve or reject weekly timesheets submitted by direct reportees.',
    unlockedFeatures: ['"Approve Timesheet" button', '"Reject Timesheet" with feedback remarks', 'Weekly timesheet audit view'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Project Managers',
  },
  'tasks.view': {
    whatHappens: 'Allows viewing assigned project tasks, sprint deadlines, and task priority cards.',
    unlockedFeatures: ['Assigned tasks board', 'Due date indicators', 'Task status update chips'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees',
  },

  // Performance & LMS
  'performance.view': {
    whatHappens: 'Allows accessing performance appraisal forms, quarterly OKR targets, and review ratings.',
    unlockedFeatures: ['Performance reviews tab', 'Quarterly OKRs tracker', 'Appraisal ratings view'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees',
  },
  'training.view': {
    whatHappens: 'Allows accessing corporate learning management system (LMS), video courses, and certificates.',
    unlockedFeatures: ['LMS course catalog', 'Video lesson player', 'Course completion badges'],
    scope: 'Self',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },
  'organization.view': {
    whatHappens: 'Allows viewing the company organizational chart, reporting tree, and department structure.',
    unlockedFeatures: ['Org chart tree view', 'Department structure diagram'],
    scope: 'Company-Wide',
    riskLevel: 'Safe',
    recommendedFor: 'All Employees (Universal default)',
  },

  // Specialized Hubs
  'legal.contracts': {
    whatHappens: 'Allows reviewing employment agreements, NDAs, and contractor scopes for legal compliance.',
    unlockedFeatures: ['Legal vetting dashboard', 'Contract clause review panel', 'Legal sign-off button'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'Legal Counsel, Compliance Officers',
  },
  'legal.manage': {
    whatHappens: 'Allows managing contract templates, privacy audit policies, and legal review workflows.',
    unlockedFeatures: ['Contract template editor', 'Compliance audit log viewer', 'Legal workflow configurator'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'Legal Operations Managers',
  },
  'it.manage': {
    whatHappens: 'Allows managing company IT hardware inventory, software licenses, security alerts, and device provisioning.',
    unlockedFeatures: ['IT Management Hub', 'Software license assigner', 'Device security alerts'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'IT Operations Leads, System Administrators',
  },
  'asset.assign': {
    whatHappens: 'Allows assigning laptops, peripheral serial numbers, and monitors to specific staff.',
    unlockedFeatures: ['"Assign Device" modal', 'Serial number scanner', 'Asset allocation confirmation'],
    scope: 'Company-Wide',
    riskLevel: 'Operational',
    recommendedFor: 'IT Support Engineers',
  },
  'approvals.view': {
    whatHappens: 'Unlocks the consolidated manager approvals dashboard for reviewing pending leaves, timesheets, and attendance in one place.',
    unlockedFeatures: ['Consolidated Approvals Hub', 'Pending requests badge count', 'Batch approval action bar'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Managers, Department Heads',
  },

  // Settings
  'settings.view': {
    whatHappens: 'Allows viewing company tenant settings, domain parameters, currency, and working day configurations.',
    unlockedFeatures: ['Company settings viewer', 'Working days schedule card', 'Branding info card'],
    scope: 'Company-Wide',
    riskLevel: 'Safe',
    recommendedFor: 'Department Heads, Auditors',
  },
  'settings.manage': {
    whatHappens: 'Allows editing company branding colors, logo, company name, currency symbol, and work week days.',
    unlockedFeatures: ['Branding color customizer', 'Currency symbol selector', 'Working week scheduler', 'Tenant save button'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'Company Admins, Tenant Owners',
  },

  // Subordinates Hub
  'subordinates.view': {
    whatHappens: 'Unlocks the dedicated "Subordinates" section in the employee portal, listing all team members reporting to you.',
    unlockedFeatures: ['"Subordinates" sidebar menu item', 'Direct reports list', 'Team member profile quick cards'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers, Supervisors',
  },
  'subordinates.clockins': {
    whatHappens: 'Enables live monitoring of direct subordinates’ daily check-ins, punch times, and live attendance status.',
    unlockedFeatures: ['Live team clock-in dashboard', 'Live online/offline status chips', 'Subordinate daily hours tracker'],
    scope: 'Team / Subordinates',
    riskLevel: 'Operational',
    recommendedFor: 'Team Leads, Managers',
  },
  'subordinates.timesheet': {
    whatHappens: 'Allows reviewing and approving or rejecting timesheets submitted by direct reportees.',
    unlockedFeatures: ['Subordinate timesheets table', 'Review timesheet dialog', 'Approve/Reject actions'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Managers',
  },
  'subordinates.leave': {
    whatHappens: 'Allows reviewing and approving or rejecting leave applications submitted by direct reportees.',
    unlockedFeatures: ['Subordinate leave requests queue', 'Approve / Reject action buttons', 'Leave request review dialog'],
    scope: 'Team / Subordinates',
    riskLevel: 'Managerial',
    recommendedFor: 'Team Leads, Managers',
  },

  // Email Automation
  'email.templates': {
    whatHappens: 'Allows creating and customizing HTML email templates with dynamic tokens (e.g. {{employee_name}}, {{company_name}}).',
    unlockedFeatures: ['Visual HTML email template builder', 'Dynamic token inserter', 'Live email preview simulator'],
    scope: 'Company-Wide',
    riskLevel: 'Sensitive',
    recommendedFor: 'HR Ops, Marketing, Internal Comms',
  },
  'email.workflows': {
    whatHappens: 'Allows configuring automated email trigger rules mapped to workflow events (e.g. Leave Approved, Onboarding Welcome).',
    unlockedFeatures: ['Automated email workflow triggers builder', 'Event mapper (Leave, Onboarding, Exit)', 'Recipient targeting'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'HR Ops, Workflow Admins',
  },
  'email.broadcast': {
    whatHappens: 'Allows dispatching bulk company-wide email announcements and policy notices to all or selected employees.',
    unlockedFeatures: ['"Dispatch Bulk Broadcast" modal', 'Target department filter', 'Broadcast dispatch scheduler'],
    scope: 'Company-Wide',
    riskLevel: 'High-Risk',
    recommendedFor: 'Company Admins, HR Directors',
  },
  'email.manage': {
    whatHappens: 'Full administrative rights to email templates, automation rules, broadcast dispatchers, and dispatch logs.',
    unlockedFeatures: ['Email Automation Admin suite', 'Dispatch audit logs & failure monitoring'],
    scope: 'Company-Wide',
    riskLevel: 'Admin & Policy',
    recommendedFor: 'Company Admins',
  },
};

/**
 * Returns structured impact information for a permission key.
 */
export function getPermissionImpact(key: string): PermissionImpact {
  if (PERMISSION_IMPACT_MAP[key]) {
    return PERMISSION_IMPACT_MAP[key];
  }

  // Smart fallback based on key prefixes and suffixes
  const parts = key.split('.');
  const moduleName = parts[0] || 'System';
  const actionName = parts[1] || 'action';

  let scope: PermissionImpact['scope'] = 'Company-Wide';
  if (key.includes('self')) scope = 'Self';
  else if (key.includes('team') || key.includes('subordinates')) scope = 'Team / Subordinates';
  else if (key.includes('department')) scope = 'Department';

  let riskLevel: PermissionImpact['riskLevel'] = 'Operational';
  if (key.includes('view_self') || key.includes('clock') || key.includes('apply')) riskLevel = 'Safe';
  else if (key.includes('approve')) riskLevel = 'Managerial';
  else if (key.includes('configure') || key.includes('manage') || key.includes('delete')) riskLevel = 'Admin & Policy';

  return {
    whatHappens: `Grants ${actionName.replace('_', ' ')} permission for the ${moduleName} module.`,
    unlockedFeatures: [`${moduleName.toUpperCase()} action capabilities in the portal`],
    scope,
    riskLevel,
    recommendedFor: 'Authorized Administrators',
  };
}
