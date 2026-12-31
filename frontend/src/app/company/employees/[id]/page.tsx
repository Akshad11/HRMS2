'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Employee, Department, Designation, Branch } from '@/services/CompanyApiService';
import { EmployeeDocumentApiService } from '@/services/EmployeeDocumentApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  ArrowLeft,
  Edit3,
  KeyRound,
  Mail,
  Phone,
  Calendar,
  Building2,
  Briefcase,
  MapPin,
  UserCheck,
  DollarSign,
  Laptop,
  FileText,
  ShieldCheck,
  CheckCircle2,
  X,
  User,
  Clock,
  Lock,
  Key,
  Layers,
  Check,
  AlertCircle,
  Trash2,
  Sparkles,
  Zap,
  Unlock,
  Eye,
  ChevronDown,
  ChevronUp,
  Search,
  CheckSquare,
  Square,
  Info,
  Circle,
} from 'lucide-react';

import {
  ALL_ACTION_KEYS,
  DEFAULT_DEPARTMENT_PRESETS,
  GRANULAR_PERMISSION_GROUPS,
  getPermissionImpact,
  PermissionImpact,
  ActionPermission,
  ModulePermissionGroup,
} from '@/lib/permissions';

interface PermissionCategory {
  category: string;
  icon: React.ComponentType<any>;
  items: { code: string; label: string; description: string }[];
}

const ALL_PERMISSION_CATEGORIES: PermissionCategory[] = [
  {
    category: 'Security & Data Scopes',
    icon: ShieldCheck,
    items: [
      { code: 'scope.self', label: 'View Self Data Only', description: 'Restricts access strictly to personal records' },
      { code: 'scope.team', label: 'View Direct Subordinates Only', description: 'Restricts visibility & approvals to direct reports' },
      { code: 'scope.department', label: 'View Department Data Only', description: 'Restricts access to assigned department' },
      { code: 'scope.all', label: 'View All Organization Data', description: 'Unrestricted company-wide visibility' },
    ],
  },
  {
    category: 'Workforce & HR Operations',
    icon: UsersIcon,
    items: [
      { code: 'employees.view_self', label: 'View Self Profile Only', description: 'Access personal profile data' },
      { code: 'employees.view_team', label: 'View Direct Subordinates\' Profiles', description: 'Access reporting team profiles' },
      { code: 'employees.view_all', label: 'View Workforce Directory', description: 'Access full company workforce list' },
      { code: 'employees.create', label: 'Onboard New Employees', description: 'Provision new staff and generate credentials' },
      { code: 'employees.edit', label: 'Edit Profiles & Compensation', description: 'Update details and salary packages' },
      { code: 'employees.delete', label: 'Offboard / Archive Employees', description: 'Deactivate workforce accounts' },
      { code: 'employee.view', label: 'View Profile Alias', description: 'Access personal employee profile' },
      { code: 'employee.manage', label: 'Manage Employees', description: 'Create, update, or terminate employee profiles' },
      { code: 'hr.manage', label: 'HR Operations Manager', description: 'Full access to HR management suite' },
    ],
  },
  {
    category: 'Time & Attendance',
    icon: Clock,
    items: [
      { code: 'attendance.view_self', label: 'View Self Attendance Logs', description: 'View check-in/out timestamps' },
      { code: 'attendance.view_team', label: 'View Direct Subordinates\' Clock Logs', description: 'Inspect clock logs of reporting team' },
      { code: 'attendance.view_all', label: 'View All Attendance Logs', description: 'Access company-wide attendance rosters' },
      { code: 'attendance.clock', label: 'Terminal Punch Clock', description: 'Clock in/out & break tracking' },
      { code: 'attendance.approve', label: 'Approve Regularizations', description: 'Approve manual punch corrections' },
      { code: 'attendance.configure', label: 'Configure Shifts & Rosters', description: 'Set work schedules and shift patterns' },
    ],
  },
  {
    category: 'Leave & Absences',
    icon: Calendar,
    items: [
      { code: 'leave.view_self', label: 'View Self Leave Data', description: 'View personal leave balances' },
      { code: 'leave.view_team', label: 'View Subordinates\' Leaves', description: 'View applications from direct reports' },
      { code: 'leave.view_all', label: 'View All Leave Records', description: 'Access company-wide leave calendar' },
      { code: 'leave.apply', label: 'Submit Personal Leave Requests', description: 'Apply for casual, sick, or paid leave' },
      { code: 'leave.approve_team', label: 'Approve Team Leaves', description: 'Approve requests from direct reports' },
      { code: 'leave.approve', label: 'Approve All Company Leaves', description: 'Approve leave requests across departments' },
      { code: 'leave.configure', label: 'Configure Leave Policy', description: 'Configure leave types and annual quotas' },
      { code: 'leave.assign', label: 'Set & Assign Employee Leaves', description: 'Set allowed total leave days per staff' },
    ],
  },
  {
    category: 'Payroll & Compensation',
    icon: DollarSign,
    items: [
      { code: 'payroll.view_self', label: 'View Personal Payslips', description: 'Access monthly payslips and tax slips' },
      { code: 'payroll.view_all', label: 'View Salary Records', description: 'Access company-wide compensation figures' },
      { code: 'payroll.process', label: 'Process Monthly Payroll', description: 'Run payroll calculations and statutory PF/ESI' },
      { code: 'payroll.configure', label: 'Configure Payroll Settings', description: 'Set up basic pay %, HRA, and tax slabs' },
    ],
  },
  {
    category: 'Recruitment & Talent',
    icon: Briefcase,
    items: [
      { code: 'recruitment.view', label: 'View Jobs & Candidates', description: 'Browse active job openings and applicants' },
      { code: 'recruitment.manage', label: 'Post Jobs & Move Candidates', description: 'Create job postings and advance hiring stages' },
    ],
  },
  {
    category: 'Timesheets & Tasks',
    icon: FileText,
    items: [
      { code: 'timesheet.view', label: 'View Timesheets', description: 'Access weekly timesheet records' },
      { code: 'timesheet.submit', label: 'Submit Work Logs', description: 'Log project task hours' },
      { code: 'timesheet.approve', label: 'Approve Timesheets', description: 'Approve manager team timesheets' },
      { code: 'tasks.view', label: 'View Assigned Tasks', description: 'Track task deadlines and progress' },
    ],
  },
  {
    category: 'Documents & Assets',
    icon: Laptop,
    items: [
      { code: 'assets.view_self', label: 'View Personal Assets', description: 'View allocated laptops and serial numbers' },
      { code: 'assets.view_all', label: 'View All Company Assets', description: 'View full hardware inventory' },
      { code: 'assets.manage', label: 'Manage Hardware Allocations', description: 'Assign devices and manage returns' },
      { code: 'documents.view', label: 'View Policy Documents', description: 'Access handbooks and signed contracts' },
      { code: 'documents.upload', label: 'Upload Company Documents', description: 'Upload agreement templates and forms' },
      { code: 'documents.delete', label: 'Delete Documents', description: 'Remove outdated compliance files' },
    ],
  },
  {
    category: 'Helpdesk & Support',
    icon: HelpCircleIcon,
    items: [
      { code: 'helpdesk.view_self', label: 'View Self Support Tickets', description: 'Check personally submitted ticket status' },
      { code: 'helpdesk.view_team', label: 'View Subordinates\' Tickets', description: 'View tickets submitted by direct reports' },
      { code: 'helpdesk.manage', label: 'Manage Helpdesk Queue', description: 'Assign & resolve employee support cases' },
    ],
  },
  {
    category: 'System & RBAC Administration',
    icon: ShieldCheck,
    items: [
      { code: 'role.manage', label: 'Manage Roles & Presets', description: 'Configure RBAC permission maps' },
      { code: 'settings.view', label: 'View Company Settings', description: 'Access tenant configurations' },
      { code: 'settings.manage', label: 'Update Portal Config', description: 'Modify branding and currency settings' },
      { code: 'audit.export', label: 'Export Security Audit Logs', description: 'Download administrative audit logs' },
    ],
  },
];

function UsersIcon(props: any) {
  return <Building2 {...props} />;
}
function HelpCircleIcon(props: any) {
  return <FileText {...props} />;
}

const DEFAULT_EMPLOYEE_PERMISSIONS = ALL_ACTION_KEYS;

export default function EmployeeDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params?.id as string;
  const addToast = useNotificationStore((state) => state.addToast);

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [allEmployees, setAllEmployees] = useState<Employee[]>([]);
  const [currencySymbol, setCurrencySymbol] = useState('$');
  const [dossierDocs, setDossierDocs] = useState<any[]>([]);
  const [exitClearances, setExitClearances] = useState<any[]>([]);
  const [revealedPii, setRevealedPii] = useState<any>(null);
  const [statForm, setStatForm] = useState({ pan: '', uan: '', aadhaarLast4: '', bankAccountNumber: '', ifscCode: '', bankName: '' });
  const [isSavingStat, setIsSavingStat] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Tab State: Overview, Permissions, Assets, Documents
  const [activeTab, setActiveTab] = useState<'overview' | 'permissions' | 'assets' | 'documents'>('overview');

  // Employee Permissions State
  const [employeePermissions, setEmployeePermissions] = useState<string[]>(DEFAULT_EMPLOYEE_PERMISSIONS);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);

  // User Permissions Filtering & "What Happens" Inspections
  const [expandedPermKeys, setExpandedPermKeys] = useState<string[]>([]);
  const [permRiskFilter, setPermRiskFilter] = useState<'ALL' | PermissionImpact['riskLevel']>('ALL');
  const [permSearchQuery, setPermSearchQuery] = useState('');
  const [showUserCapabilitySummary, setShowUserCapabilitySummary] = useState(true);

  const togglePermExpand = (key: string) => {
    setExpandedPermKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleExpandAllPermImpacts = () => {
    if (expandedPermKeys.length > 0) {
      setExpandedPermKeys([]);
    } else {
      setExpandedPermKeys(ALL_ACTION_KEYS);
    }
  };

  const handleToggleModuleAll = (group: ModulePermissionGroup) => {
    const groupKeys = group.actions.map((a) => a.key);
    const allSelected = groupKeys.every((k) => employeePermissions.includes(k));

    if (allSelected) {
      setEmployeePermissions((prev) => prev.filter((k) => !groupKeys.includes(k)));
    } else {
      const newKeys = Array.from(new Set([...employeePermissions, ...groupKeys]));
      setEmployeePermissions(newKeys);
    }
  };

  const getBadgeVariant = (badgeType: ActionPermission['badge']) => {
    switch (badgeType) {
      case 'SCOPE':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800 font-bold';
      case 'APPROVE':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'CONFIG':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'CREATE':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800';
      case 'EDIT':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      case 'DELETE':
        return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
  };

  const getRiskBadgeVariant = (riskLevel: PermissionImpact['riskLevel']) => {
    switch (riskLevel) {
      case 'Safe':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'Operational':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      case 'Managerial':
        return 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800';
      case 'Sensitive':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'Admin & Policy':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold';
      case 'High-Risk':
        return 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-200 border-red-400 dark:border-red-700 font-bold';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-300';
    }
  };

  // Edit Profile Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editDeptId, setEditDeptId] = useState('');
  const [editDesigId, setEditDesigId] = useState('');
  const [editBranchId, setEditBranchId] = useState('');
  const [editManagerId, setEditManagerId] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [editStatus, setEditStatus] = useState<'Active' | 'OnLeave' | 'Terminated' | 'Deactivated'>('Active');
  const [isSaving, setIsSaving] = useState(false);

  // Password Reset Modal State
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isResetting, setIsResetting] = useState(false);

  useEffect(() => {
    if (id) {
      loadEmployeeData();
    }
  }, [id]);

  async function loadEmployeeData() {
    setIsLoading(true);
    try {
      const [empData, deptList, desigList, branchList, empList, branding, dossier, clearances] = await Promise.all([
        CompanyApiService.getEmployeeById(id),
        CompanyApiService.getDepartments(),
        CompanyApiService.getDesignations(),
        CompanyApiService.getBranches(),
        CompanyApiService.getEmployees(),
        CompanyApiService.getTenantBranding(),
        EmployeeDocumentApiService.getEmployeeDossier(id).catch(() => ({ documents: [] })),
        CompanyApiService.getExitClearances(id).catch(() => []),
      ]);

      setEmployee(empData);
      setDossierDocs(dossier?.documents || []);
      setExitClearances(clearances || []);
      setStatForm({
        pan: '',
        uan: (empData as any)?.uan || '',
        aadhaarLast4: (empData as any)?.aadhaarLast4 || '',
        bankAccountNumber: '',
        ifscCode: (empData as any)?.ifscCode || '',
        bankName: (empData as any)?.bankName || '',
      });
      setDepartments(deptList);
      setDesignations(desigList);
      setBranches(branchList);
      setAllEmployees(empList.filter((e) => e.id !== id));
      if (branding?.currencySymbol) {
        setCurrencySymbol(branding.currencySymbol);
      }

      // Deduplicate and normalize assigned department/employee permissions
      const deptPerms: string[] = (empData?.department as any)?.permissions || [];
      const basePerms = deptPerms.length > 0 ? deptPerms : DEFAULT_EMPLOYEE_PERMISSIONS;
      const cleanPerms = Array.from(new Set(basePerms.map((p) => p.replace(/^tenant\./, ''))));
      setEmployeePermissions(cleanPerms);
    } catch (e) {
      console.error(e);
      addToast({ type: 'error', title: 'Load Error', message: 'Could not load employee details.' });
    } finally {
      setIsLoading(false);
    }
  }

  const handleTogglePermission = (permCode: string) => {
    setEmployeePermissions((prev) =>
      prev.includes(permCode) ? prev.filter((p) => p !== permCode) : [...prev, permCode]
    );
  };

  const handleApplyPreset = (presetName: string) => {
    if (presetName === 'full') {
      setEmployeePermissions(ALL_ACTION_KEYS);
    } else if (presetName === 'hr') {
      setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.HROps);
    } else if (presetName === 'self') {
      setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.SelfServiceOnly);
    } else if (presetName === 'clear') {
      setEmployeePermissions([]);
    }
  };

  const handleSavePermissions = async () => {
    if (!employee) return;
    setIsSavingPermissions(true);
    const cleanPerms = Array.from(new Set(employeePermissions.map((p) => p.replace(/^tenant\./, ''))));
    try {
      if (employee.departmentId || employee.department?.id) {
        const deptId = employee.departmentId || employee.department?.id || '';
        await CompanyApiService.updateDepartmentPermissions(deptId, cleanPerms);
      }

      addToast({
        type: 'success',
        title: 'Permissions Updated',
        message: `Successfully saved ${cleanPerms.length} permissions for ${employee.firstName} ${employee.lastName}.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.message || 'Could not update permissions.',
      });
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const handleOpenEditModal = () => {
    if (!employee) return;
    setEditFirstName(employee.firstName);
    setEditLastName(employee.lastName);
    setEditEmail(employee.email);
    setEditPhone(employee.phone || '');
    setEditDeptId(employee.departmentId || employee.department?.id || '');
    setEditDesigId(employee.designationId || employee.designation?.id || '');
    setEditBranchId(employee.branchId || employee.branch?.id || '');
    setEditManagerId(employee.managerId || employee.manager?.id || '');
    setEditSalary(employee.salary !== undefined && employee.salary !== null ? employee.salary.toString() : '0');
    setEditStatus(employee.status || 'Active');
    setIsEditModalOpen(true);
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    setIsSaving(true);

    try {
      await CompanyApiService.updateEmployee(employee.id, {
        firstName: editFirstName,
        lastName: editLastName,
        email: editEmail,
        phone: editPhone,
        departmentId: editDeptId || undefined,
        designationId: editDesigId || undefined,
        branchId: editBranchId || undefined,
        managerId: editManagerId || undefined,
        salary: isNaN(parseFloat(editSalary)) ? 0 : parseFloat(editSalary),
        status: editStatus,
      });

      addToast({
        type: 'success',
        title: 'Employee Updated',
        message: `${editFirstName} ${editLastName}'s record updated successfully.`,
      });

      setIsEditModalOpen(false);
      loadEmployeeData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.message || 'Could not update employee.' });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!employee) return;
    if (!newPassword || newPassword.length < 6) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      addToast({ type: 'error', title: 'Validation Error', message: 'New password and confirmation password do not match.' });
      return;
    }

    setIsResetting(true);
    try {
      await CompanyApiService.resetEmployeePassword(employee.id, newPassword);
      addToast({
        type: 'success',
        title: 'Password Reset Successful',
        message: `Portal login password for ${employee.firstName} ${employee.lastName} has been updated.`,
      });
      setIsResetModalOpen(false);
      setNewPassword('');
      setConfirmPassword('');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Password Reset Failed',
        message: err.response?.data?.message || err.message || 'Could not reset employee password.',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleToggleQuickStatus = async () => {
    if (!employee) return;
    const isDeactivated = employee.status === 'Deactivated' || employee.status === 'Terminated';
    const targetStatus = isDeactivated ? 'Active' : 'Deactivated';
    const actionLabel = isDeactivated ? 'reactivate' : 'deactivate';

    if (confirm(`Are you sure you want to ${actionLabel} ${employee.firstName} ${employee.lastName}? ${isDeactivated ? 'This will restore portal access for this employee.' : 'This will revoke portal login access for this employee.'}`)) {
      try {
        await CompanyApiService.updateEmployee(employee.id, { status: targetStatus });
        addToast({
          type: isDeactivated ? 'success' : 'warning',
          title: `Employee ${isDeactivated ? 'Reactivated' : 'Deactivated'}`,
          message: `${employee.firstName} ${employee.lastName}'s status updated to ${targetStatus} and portal access ${isDeactivated ? 'restored' : 'revoked'}.`,
        });
        loadEmployeeData();
      } catch (err: any) {
        addToast({ type: 'error', title: 'Action Failed', message: err.message || `Could not ${actionLabel} employee.` });
      }
    }
  };

  const handleDeleteEmployee = async () => {
    if (!employee) return;
    if (confirm(`Are you sure you want to delete and deactivate ${employee.firstName} ${employee.lastName}? This employee account will be permanently removed and login access deactivated.`)) {
      try {
        await CompanyApiService.deleteEmployee(employee.id);
        addToast({
          type: 'success',
          title: 'Employee Removed',
          message: `${employee.firstName} ${employee.lastName} has been deleted and portal access deactivated.`,
        });
        router.push('/company/employees');
      } catch (err: any) {
        addToast({ type: 'error', title: 'Delete Failed', message: err.message || 'Could not delete employee.' });
      }
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center text-muted-foreground space-y-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium">Loading employee profile & permissions...</p>
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="p-12 text-center space-y-4">
        <h3 className="text-lg font-bold text-foreground">Employee Record Not Found</h3>
        <p className="text-xs text-muted-foreground">The requested employee ID does not exist or has been removed.</p>
        <Link href="/company/employees">
          <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2">
            <ArrowLeft className="h-4 w-4" /> Back to Employee Directory
          </Button>
        </Link>
      </div>
    );
  }

  const isEmployeeDeactivated = employee.status === 'Deactivated' || employee.status === 'Terminated';

  return (
    <div className="space-y-8 select-none w-full max-w-full min-w-0">
      {/* Top Navigation & Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/company/employees"
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Directory
        </Link>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {isEmployeeDeactivated ? (
            <Button
              variant="outline"
              onClick={handleToggleQuickStatus}
              className="font-bold gap-1.5 sm:gap-2 text-xs border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 flex-1 sm:flex-none justify-center whitespace-nowrap min-w-[130px]"
            >
              <UserCheck className="h-4 w-4 shrink-0" /> Reactivate Access
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={handleToggleQuickStatus}
              className="font-bold gap-1.5 sm:gap-2 text-xs border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex-1 sm:flex-none justify-center whitespace-nowrap min-w-[130px]"
            >
              <AlertCircle className="h-4 w-4 shrink-0" /> Deactivate Access
            </Button>
          )}

          <Button
            variant="outline"
            onClick={() => setIsResetModalOpen(true)}
            className="font-bold gap-1.5 sm:gap-2 text-xs border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 flex-1 sm:flex-none justify-center whitespace-nowrap min-w-[130px]"
          >
            <KeyRound className="h-4 w-4 shrink-0" /> Reset Password
          </Button>

          <Button 
            onClick={handleOpenEditModal} 
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5 sm:gap-2 text-xs shadow-md flex-1 sm:flex-none justify-center whitespace-nowrap min-w-[130px]"
          >
            <Edit3 className="h-4 w-4 shrink-0" /> Edit Employee
          </Button>

          <Button
            variant="outline"
            onClick={handleDeleteEmployee}
            className="font-bold gap-1.5 sm:gap-2 text-xs border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 flex-1 sm:flex-none justify-center whitespace-nowrap min-w-[130px]"
          >
            <Trash2 className="h-4 w-4 shrink-0" /> Delete Employee
          </Button>
        </div>
      </div>

      {/* Deactivated Employee Warning Banner */}
      {isEmployeeDeactivated && (
        <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-900 dark:text-rose-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 shrink-0">
              <AlertCircle className="h-5 w-5" />
            </div>
            <div>
              <h4 className="font-extrabold text-sm flex items-center gap-2">
                Employee Deactivated / Access Disabled
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                This employee&apos;s status is currently <strong>{employee.status}</strong>. Their login portal account is deactivated, preventing system access.
              </p>
            </div>
          </div>
          <Button
            onClick={handleToggleQuickStatus}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 gap-1.5 shadow-sm"
          >
            <UserCheck className="h-4 w-4" />
            Reactivate Employee Account
          </Button>
        </div>
      )}

      {/* Header Banner Profile Card */}
      <div className="bg-card border border-border rounded-3xl p-4 sm:p-6 md:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-5 min-w-0">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-indigo-600/10 border-2 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-extrabold text-xl sm:text-2xl flex items-center justify-center shadow-inner shrink-0">
              {employee.firstName.charAt(0)}{employee.lastName.charAt(0)}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h1 className="text-xl sm:text-2xl font-extrabold text-foreground tracking-tight break-words">
                  {employee.firstName} {employee.lastName}
                </h1>
                <Badge
                  variant={employee.status === 'Active' ? 'success' : employee.status === 'OnLeave' ? 'outline' : 'secondary'}
                  className="text-xs font-bold px-2.5 py-0.5"
                >
                  {employee.status}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground font-mono mt-1">
                Employee ID: <strong className="text-foreground font-mono">{employee.employeeId}</strong>
              </p>
              <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs font-medium text-muted-foreground mt-2">
                <span className="flex items-center gap-1.5 text-foreground font-semibold">
                  <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                  {employee.department?.name || 'General Department'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <Briefcase className="h-3.5 w-3.5 text-indigo-500" />
                  {employee.designation?.title || 'Team Member'}
                </span>
                <span>•</span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-red-500" />
                  {employee.branch?.name || 'Headquarters'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── DETAILS TAB NAVIGATION BAR ──────────────────────────────────── */}
      <div className="flex items-center gap-2 p-1.5 bg-muted/50 rounded-2xl border border-border overflow-x-auto">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'overview'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <User className="h-4 w-4" />
          <span>Overview & Info</span>
        </button>

        <button
          onClick={() => setActiveTab('permissions')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'permissions'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Permissions & RBAC Access</span>
          <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            {employeePermissions.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('assets')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'assets'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <Laptop className="h-4 w-4" />
          <span>Assigned Assets</span>
        </button>

        <button
          onClick={() => setActiveTab('documents')}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 ${
            activeTab === 'documents'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-muted-foreground hover:text-foreground hover:bg-muted'
          }`}
        >
          <FileText className="h-4 w-4" />
          <span>Documents & Vault</span>
        </button>
      </div>

      {/* ─── TAB 1: OVERVIEW & INFO ──────────────────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-in fade-in duration-200">
          {/* Contact Info */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-border text-foreground font-bold text-sm">
              <User className="h-4 w-4 text-indigo-500" />
              <h3>Contact & Personal Info</h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Email Address</p>
                <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                  {employee.email}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Phone Number</p>
                <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground" />
                  {employee.phone || 'Not Provided'}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Joining Date</p>
                <p className="font-semibold text-foreground mt-0.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                  {employee.joiningDate ? new Date(employee.joiningDate).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }) : '2023-01-15'}
                </p>
              </div>
            </div>
          </div>

          {/* Org Structure */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-border text-foreground font-bold text-sm">
              <Building2 className="h-4 w-4 text-indigo-500" />
              <h3>Organization & Reporting</h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Reporting Manager</p>
                {employee.manager ? (
                  <div className="mt-1 p-2.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <div>
                      <p className="font-bold text-foreground">{employee.manager.firstName} {employee.manager.lastName}</p>
                      <p className="text-[10px] text-muted-foreground font-mono">{employee.manager.employeeId}</p>
                    </div>
                  </div>
                ) : (
                  <p className="font-semibold text-muted-foreground italic mt-0.5">No Direct Manager (Top-level executive)</p>
                )}
              </div>
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Department</p>
                <p className="font-semibold text-foreground mt-0.5">{employee.department?.name || 'Unassigned'}</p>
              </div>
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Role / Designation</p>
                <p className="font-semibold text-foreground mt-0.5">{employee.designation?.title || 'General Employee'}</p>
              </div>
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Office Location</p>
                <p className="font-semibold text-foreground mt-0.5">{employee.branch?.name || 'Corporate HQ'}</p>
              </div>
            </div>
          </div>

          {/* Compensation */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-border text-foreground font-bold text-sm">
              <DollarSign className="h-4 w-4 text-indigo-500" />
              <h3>Compensation & Payroll</h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <p className="text-muted-foreground font-bold uppercase text-[10px]">Annual Total Package (CTC)</p>
                <p className="text-xl font-mono font-extrabold text-foreground mt-1">
                  {currencySymbol}{(employee.salary !== undefined && employee.salary !== null ? employee.salary : 0).toLocaleString()}<span className="text-xs text-muted-foreground font-normal"> / year</span>
                </p>
              </div>
              <div className="p-3 rounded-xl bg-muted/60 border border-border space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground font-semibold">Basic Pay Component (50%)</span>
                  <span className="font-mono font-bold text-foreground">{currencySymbol}{((employee.salary ?? 0) * 0.5).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-muted-foreground font-semibold">HRA Allowance (30%)</span>
                  <span className="font-mono font-bold text-foreground">{currencySymbol}{((employee.salary ?? 0) * 0.3).toLocaleString()}</span>
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">Monthly Pay Cycle: 30th of every month</p>
            </div>
          </div>

          {/* Statutory & Bank PII (Encrypted at Rest) */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs lg:col-span-2">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 font-bold text-sm text-foreground">
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
                <h3>Statutory &amp; Bank Details (AES-256 Encrypted)</h3>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs font-bold"
                onClick={async () => {
                  try {
                    const res = await CompanyApiService.revealEmployeeStatutory(employee.id);
                    setRevealedPii(res);
                    addToast({ type: 'info', title: 'PII Revealed (Audited)', message: 'Decrypted statutory & bank details logged to Audit Trail.' });
                  } catch (err: any) {
                    addToast({ type: 'error', title: 'Reveal Failed', message: err?.message || 'Unable to reveal PII' });
                  }
                }}
              >
                Reveal Encrypted PII
              </Button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">PAN</p>
                <p className="font-mono font-bold">{revealedPii?.pan || (employee as any).panMasked || 'Not set'}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Bank Account</p>
                <p className="font-mono font-bold">{revealedPii?.bankAccountNumber || (employee as any).bankAccountMasked || 'Not set'}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">IFSC / Bank</p>
                <p className="font-mono font-bold">{(employee as any).ifscCode || '—'} {(employee as any).bankName ? `(${(employee as any).bankName})` : ''}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">UAN</p>
                <p className="font-mono font-bold">{(employee as any).uan || 'Not set'}</p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground font-bold uppercase">Aadhaar Last 4</p>
                <p className="font-mono font-bold">{(employee as any).aadhaarLast4 ? `****-****-${(employee as any).aadhaarLast4}` : 'Not set'}</p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-border">
              <Input placeholder="PAN (ABCDE1234F)" value={statForm.pan} onChange={(e) => setStatForm({ ...statForm, pan: e.target.value })} className="h-8 text-xs" />
              <Input placeholder="UAN (12 digits)" value={statForm.uan} onChange={(e) => setStatForm({ ...statForm, uan: e.target.value })} className="h-8 text-xs" />
              <Input placeholder="Aadhaar Last 4" value={statForm.aadhaarLast4} onChange={(e) => setStatForm({ ...statForm, aadhaarLast4: e.target.value })} className="h-8 text-xs" />
              <Input placeholder="Bank Account No." value={statForm.bankAccountNumber} onChange={(e) => setStatForm({ ...statForm, bankAccountNumber: e.target.value })} className="h-8 text-xs" />
              <Input placeholder="IFSC (HDFC0001234)" value={statForm.ifscCode} onChange={(e) => setStatForm({ ...statForm, ifscCode: e.target.value })} className="h-8 text-xs" />
              <Input placeholder="Bank Name" value={statForm.bankName} onChange={(e) => setStatForm({ ...statForm, bankName: e.target.value })} className="h-8 text-xs" />
            </div>
            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                disabled={isSavingStat}
                onClick={async () => {
                  setIsSavingStat(true);
                  try {
                    await CompanyApiService.updateEmployeeStatutory(employee.id, statForm);
                    addToast({ type: 'success', title: 'Statutory Saved', message: 'Encrypted PAN/bank details updated.' });
                    loadEmployeeData();
                  } catch (err: any) {
                    addToast({ type: 'error', title: 'Validation Failed', message: err?.response?.data?.message || err?.message || 'Invalid statutory data' });
                  } finally {
                    setIsSavingStat(false);
                  }
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                {isSavingStat ? 'Encrypting & Saving...' : 'Save Statutory & Bank'}
              </Button>
            </div>
          </div>

          {/* F&F Exit Clearance Tracker */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-sm font-bold text-foreground">F&amp;F Exit Clearances</h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="text-xs font-bold"
                onClick={async () => {
                  for (const dept of ['IT', 'Finance', 'HR']) {
                    await CompanyApiService.createExitClearance(employee.id, { department: dept });
                  }
                  setExitClearances(await CompanyApiService.getExitClearances(employee.id));
                  addToast({ type: 'success', title: 'Clearance Initialized', message: 'Added IT, Finance, and HR clearance items.' });
                }}
              >
                + Init Clearances
              </Button>
            </div>
            <div className="space-y-2">
              {exitClearances.length === 0 ? (
                <p className="text-xs text-muted-foreground">No exit clearance items initiated.</p>
              ) : (
                exitClearances.map((c: any) => (
                  <div key={c.id} className="p-2.5 rounded-xl bg-muted/40 border border-border flex items-center justify-between text-xs">
                    <span className="font-bold">{c.department}</span>
                    <button
                      type="button"
                      onClick={async () => {
                        const next = c.status === 'Cleared' ? 'Pending' : 'Cleared';
                        await CompanyApiService.updateExitClearance(c.id, { status: next });
                        setExitClearances(await CompanyApiService.getExitClearances(employee.id));
                      }}
                      className={`px-2 py-0.5 rounded font-bold text-[10px] cursor-pointer ${
                        c.status === 'Cleared' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-amber-500/15 text-amber-500'
                      }`}
                    >
                      {c.status}
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 2: PERMISSIONS & RBAC ACCESS ────────────────────────────── */}
      {activeTab === 'permissions' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-6 shadow-xs">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-500" />
                  <h3 className="text-base font-bold text-foreground">
                    User Permissions: {employee.firstName} {employee.lastName}
                  </h3>
                  <Badge variant="outline" className="text-[10px] font-mono font-bold">
                    {employee.employeeId}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Department Baseline: <strong>{employee.department?.name || 'General Department'}</strong>. Inspect what each permission unlocks to choose appropriate access rights.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <div className="px-3 py-1.5 rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-bold">
                  {employeePermissions.length} Active Permissions
                </div>
                <Button
                  onClick={handleSavePermissions}
                  disabled={isSavingPermissions}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[38px] px-5 rounded-xl shadow-md"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {isSavingPermissions ? 'Saving...' : 'Update Permissions'}
                </Button>
              </div>
            </div>

            {/* Quick Presets Bar */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase mr-1 flex items-center gap-1">
                <Sparkles className="h-3 w-3 text-indigo-500" /> Presets:
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.HROps)}
                className="h-7 text-[11px] font-semibold border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100"
              >
                HR Operations
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.Legal)}
                className="h-7 text-[11px] font-semibold border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-100"
              >
                Legal
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.ITSupport)}
                className="h-7 text-[11px] font-semibold border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100"
              >
                IT Support
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions(DEFAULT_DEPARTMENT_PRESETS.EmployeeStandard)}
                className="h-7 text-[11px] font-semibold border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 bg-purple-50/50 dark:bg-purple-950/30 hover:bg-purple-100"
              >
                Standard Employee
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const topup = DEFAULT_DEPARTMENT_PRESETS.SubordinatesTopUp || [];
                  setEmployeePermissions((prev) => Array.from(new Set([...prev, ...topup])));
                }}
                className="h-7 text-[11px] font-bold border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100"
              >
                + Top-Up Subordinates Scope
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions(ALL_ACTION_KEYS)}
                className="h-7 text-[11px] font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950"
              >
                Full Access
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setEmployeePermissions([])}
                className="h-7 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
              >
                Revoke All
              </Button>
            </div>

            {/* ─── LIVE CAPABILITY SUMMARY FOR THIS USER ─────────────────────── */}
            <div className="bg-muted/30 border border-border rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between pb-2 border-b border-border/80">
                <div className="flex items-center gap-2">
                  <Zap className="h-4 w-4 text-indigo-500" />
                  <h4 className="font-extrabold text-xs text-foreground uppercase tracking-wide">
                    Live Access Summary for {employee.firstName}
                  </h4>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleExpandAllPermImpacts}
                    className="h-7 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 gap-1 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                  >
                    <Info className="h-3 w-3" />
                    {expandedPermKeys.length > 0 ? 'Hide Explanations' : 'Expand All "What Happens" Guides'}
                  </Button>
                  <button
                    type="button"
                    onClick={() => setShowUserCapabilitySummary((prev) => !prev)}
                    className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {showUserCapabilitySummary ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {showUserCapabilitySummary && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs animate-in fade-in duration-150">
                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <Eye className="h-3 w-3 text-indigo-500" /> Visibility
                    </span>
                    <p className="font-bold text-foreground truncate">
                      {employeePermissions.includes('scope.all')
                        ? 'Company-Wide'
                        : employeePermissions.includes('scope.department')
                        ? 'Department'
                        : employeePermissions.includes('scope.team')
                        ? 'Direct Reports'
                        : 'Self Only'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <Clock className="h-3 w-3 text-emerald-500" /> Punch Clock
                    </span>
                    <p className="font-bold text-foreground">
                      {employeePermissions.includes('attendance.clock') ? '✅ Can Clock In/Out' : '❌ Disabled'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-blue-500" /> Leaves
                    </span>
                    <p className="font-bold text-foreground">
                      {employeePermissions.includes('leave.apply') ? '✅ Can Apply' : '❌ Cannot Apply'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <UserCheck className="h-3 w-3 text-purple-500" /> Approvals
                    </span>
                    <p className="font-bold text-foreground">
                      {employeePermissions.includes('leave.approve')
                        ? '✅ All Company'
                        : employeePermissions.includes('leave.approve_team') || employeePermissions.includes('subordinates.leave')
                        ? '✅ Team Reports'
                        : '❌ None'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <DollarSign className="h-3 w-3 text-amber-500" /> Salary Access
                    </span>
                    <p className="font-bold text-foreground">
                      {employeePermissions.includes('payroll.process')
                        ? '⚡ Can Run Payroll'
                        : employeePermissions.includes('payroll.view_all')
                        ? '👀 View All Salaries'
                        : '🔒 Own Payslip Only'}
                    </p>
                  </div>

                  <div className="p-2.5 rounded-xl border border-border/80 bg-background space-y-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                      <Lock className="h-3 w-3 text-rose-500" /> Confidential
                    </span>
                    <p className="font-bold text-foreground">
                      {employeePermissions.includes('employee_docs.view_confidential') ? '⚠️ High Security' : '🔒 Standard Only'}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* ─── SEARCH & RISK FILTER BAR ──────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-foreground">Risk Level:</span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(['ALL', 'Safe', 'Operational', 'Managerial', 'Sensitive', 'Admin & Policy'] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPermRiskFilter(lvl)}
                      className={`text-[10px] px-2.5 py-1 rounded-lg font-semibold border transition-all cursor-pointer ${
                        permRiskFilter === lvl
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                          : 'bg-muted/40 border-border text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  value={permSearchQuery}
                  onChange={(e) => setPermSearchQuery(e.target.value)}
                  placeholder="Search user permission or impact..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
            </div>

            {/* ─── GRANULAR PERMISSION GROUPS ────────────────────────────────── */}
            <div className="space-y-6">
              {GRANULAR_PERMISSION_GROUPS.map((group) => {
                const groupActions = group.actions.filter((a) => {
                  const impact = getPermissionImpact(a.key);
                  if (permRiskFilter !== 'ALL' && impact.riskLevel !== permRiskFilter) {
                    return false;
                  }
                  if (!permSearchQuery.trim()) return true;
                  const q = permSearchQuery.toLowerCase();
                  return (
                    a.name.toLowerCase().includes(q) ||
                    a.key.toLowerCase().includes(q) ||
                    a.description.toLowerCase().includes(q) ||
                    impact.whatHappens.toLowerCase().includes(q)
                  );
                });

                if (groupActions.length === 0) return null;

                const groupKeys = group.actions.map((a) => a.key);
                const allSelected = groupKeys.every((k) => employeePermissions.includes(k));

                return (
                  <div key={group.moduleKey} className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
                    <div className="flex items-center justify-between pb-3 border-b border-border">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-extrabold text-sm text-foreground">{group.moduleName}</h4>
                          <Badge variant="secondary" className="text-[9px] font-mono">
                            {group.category}
                          </Badge>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{group.description}</p>
                      </div>

                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => handleToggleModuleAll(group)}
                        className="h-7 text-xs font-semibold gap-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                      >
                        {allSelected ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                        {allSelected ? 'Deselect Module' : 'Select All'}
                      </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                      {groupActions.map((action) => {
                        const isGranted = employeePermissions.includes(action.key);
                        const impact = getPermissionImpact(action.key);
                        const isExpanded = expandedPermKeys.includes(action.key);

                        return (
                          <div
                            key={action.key}
                            className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                              isGranted
                                ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800/80 shadow-xs'
                                : 'bg-card border-border hover:bg-muted/30 opacity-75'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <div
                                onClick={() => handleTogglePermission(action.key)}
                                className="pt-0.5 shrink-0 cursor-pointer"
                                title={isGranted ? 'Click to revoke' : 'Click to grant'}
                              >
                                {isGranted ? (
                                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                ) : (
                                  <Circle className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>

                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span
                                    onClick={() => handleTogglePermission(action.key)}
                                    className="font-bold text-xs text-foreground truncate cursor-pointer hover:underline"
                                  >
                                    {action.name}
                                  </span>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getBadgeVariant(action.badge)}`}>
                                      {action.badge}
                                    </span>
                                    <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getRiskBadgeVariant(impact.riskLevel)}`}>
                                      {impact.riskLevel}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">{action.description}</p>
                                <div className="flex items-center justify-between pt-1">
                                  <p className="text-[9px] text-muted-foreground font-mono">Key: {action.key}</p>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      togglePermExpand(action.key);
                                    }}
                                    className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                                  >
                                    <Info className="h-3 w-3" />
                                    <span>{isExpanded ? 'Hide Impact' : 'What Happens If Enabled?'}</span>
                                    {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                  </button>
                                </div>
                              </div>
                            </div>

                            {/* Collapsible "What Happens When Enabled" Panel */}
                            {isExpanded && (
                              <div className="mt-3 pt-3 border-t border-border/80 space-y-2.5 text-xs bg-muted/50 p-3 rounded-lg animate-in fade-in duration-150">
                                <div>
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                    <Zap className="h-3 w-3 text-amber-500" /> What Happens When Enabled:
                                  </span>
                                  <p className="text-[11px] font-medium text-foreground mt-0.5 leading-snug">
                                    {impact.whatHappens}
                                  </p>
                                </div>

                                <div>
                                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                    <Unlock className="h-3 w-3 text-emerald-500" /> Unlocked Features & UI:
                                  </span>
                                  <div className="flex flex-wrap gap-1 mt-1">
                                    {impact.unlockedFeatures.map((feat, idx) => (
                                      <span
                                        key={idx}
                                        className="text-[10px] px-2 py-0.5 rounded-md bg-background border border-border font-medium text-foreground"
                                      >
                                        {feat}
                                      </span>
                                    ))}
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/50 text-[10px]">
                                  <div>
                                    <span className="text-muted-foreground">Data Scope: </span>
                                    <strong className="text-foreground">{impact.scope}</strong>
                                  </div>
                                  <div>
                                    <span className="text-muted-foreground">Best For: </span>
                                    <strong className="text-indigo-600 dark:text-indigo-400">{impact.recommendedFor}</strong>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: ASSIGNED ASSETS ─────────────────────────────────────── */}
      {activeTab === 'assets' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <Laptop className="h-5 w-5 text-indigo-500" />
                Assigned Hardware & IT Equipment
              </h3>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-muted">
                {(employee as any).assets?.length || 0} Device(s) Tracked
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {((employee as any).assets && (employee as any).assets.length > 0) ? (
                (employee as any).assets.map((asset: any) => (
                  <div key={asset.id} className="p-4 rounded-2xl border border-border bg-muted/40 space-y-1">
                    <p className="font-bold text-foreground text-xs">{asset.name}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">Serial: {asset.serialNumber} • {asset.category}</p>
                    <Badge variant="outline" className="text-[10px] font-bold text-emerald-500 border-emerald-500/30">{asset.status || 'Assigned'}</Badge>
                  </div>
                ))
              ) : (
                <div className="col-span-full p-6 rounded-2xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  No hardware assets assigned to this employee.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 4: DOCUMENTS & VAULT ──────────────────────────────────── */}
      {activeTab === 'documents' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-4 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-500" />
                Employment Documents &amp; Identity Proofs
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {(['OFFER_LETTER', 'APPOINTMENT_LETTER', 'RELIEVING_LETTER'] as const).map((letterType) => (
                  <Button
                    key={letterType}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="text-[11px] font-bold"
                    onClick={async () => {
                      try {
                        await CompanyApiService.generateEmployeeLetter(employee.id, letterType);
                        addToast({ type: 'success', title: 'PDF Letter Generated', message: `${letterType.replace('_', ' ')} saved to dossier.` });
                        loadEmployeeData();
                      } catch (err: any) {
                        addToast({ type: 'error', title: 'Generation Failed', message: err?.message || 'Could not generate PDF' });
                      }
                    }}
                  >
                    + {letterType.replace('_LETTER', '')} PDF
                  </Button>
                ))}
                <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">
                  {dossierDocs.length} Document(s)
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {dossierDocs.length > 0 ? (
                dossierDocs.map((doc: any) => (
                  <div key={doc.id} className="p-4 rounded-2xl border border-border bg-muted/40 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-foreground text-xs">{doc.title}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {doc.category} • {doc.verificationStatus || 'Pending'} {doc.fileSize ? `• ${doc.fileSize}` : ''}
                      </p>
                    </div>
                    <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
                  </div>
                ))
              ) : (
                <div className="col-span-full p-6 rounded-2xl border border-dashed border-border text-center text-xs text-muted-foreground">
                  No documents uploaded in this employee&apos;s dossier yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overflow-x-hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsResetModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-4 sm:p-6 space-y-4 sm:space-y-6 max-h-[90vh] flex flex-col my-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4 shrink-0">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <KeyRound className="h-5 w-5 text-amber-500 shrink-0" />
                <h3 className="text-sm sm:text-base font-bold">Reset Employee Password</h3>
              </div>
              <button 
                onClick={() => setIsResetModalOpen(false)} 
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs overflow-y-auto pr-1">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-xs leading-relaxed break-words">
                Resetting password for <strong>{employee.firstName} {employee.lastName}</strong> (<span className="break-all font-mono">{employee.email}</span>). They will use this new password to access the portal.
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase text-[10px] sm:text-xs">New Password *</label>
                <Input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                  placeholder="At least 6 characters"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase text-[10px] sm:text-xs">Confirm New Password *</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Re-enter new password"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-border shrink-0">
                <Button type="button" variant="outline" onClick={() => setIsResetModalOpen(false)} className="w-full sm:w-auto">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isResetting}
                  className="w-full sm:w-auto bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2"
                >
                  <Lock className="h-4 w-4" />
                  {isResetting ? 'Resetting Password...' : 'Confirm Reset Password'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Edit Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto overflow-x-hidden">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-4 sm:p-6 space-y-4 max-h-[90vh] flex flex-col my-auto">
            <div className="flex items-center justify-between border-b border-border pb-3 sm:pb-4 shrink-0">
              <h3 className="text-base font-bold text-foreground">Edit Employee Profile</h3>
              <button 
                onClick={() => setIsEditModalOpen(false)} 
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted transition-colors"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEmployee} className="space-y-4 text-xs overflow-y-auto pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">First Name *</label>
                  <Input value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} required className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Last Name *</label>
                  <Input value={editLastName} onChange={(e) => setEditLastName(e.target.value)} required className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Work Email *</label>
                  <Input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)} required className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Phone Number</label>
                  <Input value={editPhone} onChange={(e) => setEditPhone(e.target.value)} className="h-9 text-xs" />
                </div>
              </div>

              {/* Reporting Manager Select */}
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 text-indigo-500" />
                  Reporting Manager
                </label>
                <select
                  value={editManagerId}
                  onChange={(e) => setEditManagerId(e.target.value)}
                  className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                >
                  <option value="">No Direct Manager (Top Level / Self)</option>
                  {allEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId} - {emp.designation?.title || 'Employee'})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Department</label>
                  <select
                    value={editDeptId}
                    onChange={(e) => setEditDeptId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Department</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Designation / Role</label>
                  <select
                    value={editDesigId}
                    onChange={(e) => setEditDesigId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Designation</option>
                    {designations.map((ds) => (
                      <option key={ds.id} value={ds.id}>{ds.title}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Branch Location</label>
                  <select
                    value={editBranchId}
                    onChange={(e) => setEditBranchId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none"
                  >
                    <option value="">Select Branch</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Employment Status</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as any)}
                    className="w-full h-9 rounded-lg border border-border bg-background px-3 text-xs text-foreground focus:outline-none font-semibold"
                  >
                    <option value="Active">Active</option>
                    <option value="OnLeave">On Leave</option>
                    <option value="Deactivated">Deactivated</option>
                    <option value="Terminated">Terminated</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase">Annual Compensation ({currencySymbol})</label>
                <Input type="number" value={editSalary} onChange={(e) => setEditSalary(e.target.value)} className="h-9 text-xs font-mono font-bold" />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 pt-4 border-t border-border shrink-0">
                <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)} className="w-full sm:w-auto">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="w-full sm:w-auto bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  {isSaving ? 'Saving Changes...' : 'Save Profile Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
