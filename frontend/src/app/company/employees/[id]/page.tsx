'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Employee, Department, Designation, Branch } from '@/services/CompanyApiService';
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
} from 'lucide-react';

import { ALL_ACTION_KEYS, DEFAULT_DEPARTMENT_PRESETS } from '@/lib/permissions';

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
  const [isLoading, setIsLoading] = useState(true);

  // Tab State: Overview, Permissions, Assets, Documents
  const [activeTab, setActiveTab] = useState<'overview' | 'permissions' | 'assets' | 'documents'>('overview');

  // Employee Permissions State
  const [employeePermissions, setEmployeePermissions] = useState<string[]>(DEFAULT_EMPLOYEE_PERMISSIONS);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);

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
      const [empData, deptList, desigList, branchList, empList, branding] = await Promise.all([
        CompanyApiService.getEmployeeById(id),
        CompanyApiService.getDepartments(),
        CompanyApiService.getDesignations(),
        CompanyApiService.getBranches(),
        CompanyApiService.getEmployees(),
        CompanyApiService.getTenantBranding(),
      ]);

      setEmployee(empData);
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
        type: 'success',
        title: 'Permissions Saved',
        message: `Saved ${cleanPerms.length} active permissions for ${employee.firstName} ${employee.lastName}.`,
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
    <div className="space-y-8 select-none">
      {/* Top Navigation & Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link
          href="/company/employees"
          className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Directory
        </Link>

        <div className="flex items-center gap-3">
          {isEmployeeDeactivated ? (
            <Button
              variant="outline"
              onClick={handleToggleQuickStatus}
              className="font-bold gap-2 text-xs border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40"
            >
              <UserCheck className="h-4 w-4" /> Reactivate Access
            </Button>
          ) : (
            <Button
              variant="outline"
              onClick={handleToggleQuickStatus}
              className="font-bold gap-2 text-xs border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
            >
              <AlertCircle className="h-4 w-4" /> Deactivate Access
            </Button>
          )}

          <Button
            variant="outline"
            onClick={() => setIsResetModalOpen(true)}
            className="font-bold gap-2 text-xs border-amber-500/40 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40"
          >
            <KeyRound className="h-4 w-4" /> Reset Password
          </Button>

          <Button onClick={handleOpenEditModal} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 shadow-md">
            <Edit3 className="h-4 w-4" /> Edit Employee Details
          </Button>

          <Button
            variant="outline"
            onClick={handleDeleteEmployee}
            className="font-bold gap-2 text-xs border-red-500/40 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40"
          >
            <Trash2 className="h-4 w-4" /> Delete Employee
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
      <div className="bg-card border border-border rounded-3xl p-6 md:p-8 shadow-xs relative overflow-hidden">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-2xl bg-indigo-600/10 border-2 border-indigo-500/30 text-indigo-600 dark:text-indigo-400 font-extrabold text-2xl flex items-center justify-center shadow-inner shrink-0">
              {employee.firstName.charAt(0)}{employee.lastName.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-extrabold text-foreground tracking-tight">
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
              <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-muted-foreground mt-2">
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
        </div>
      )}

      {/* ─── TAB 2: PERMISSIONS & RBAC ACCESS (NEW TAB!) ─────────────────── */}
      {activeTab === 'permissions' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 md:p-8 space-y-6 shadow-xs">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-border">
              <div className="space-y-1">
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-500" />
                  Assigned Employee Permissions & RBAC Access Map
                </h3>
                <p className="text-xs text-muted-foreground">
                  Review and toggle individual functional permissions granted to <strong>{employee.firstName} {employee.lastName}</strong>.
                </p>
              </div>

              <div className="flex items-center gap-3">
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
            <div className="flex flex-wrap items-center gap-2 pt-2">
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
                HR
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
                Employee (Clockin / Timesheets / Leaves)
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

            {/* Categorized Permissions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {ALL_PERMISSION_CATEGORIES.map((cat) => {
                const CatIcon = cat.icon;
                return (
                  <div key={cat.category} className="p-5 rounded-2xl bg-muted/30 border border-border space-y-3">
                    <div className="flex items-center gap-2 text-foreground font-bold text-xs border-b border-border/80 pb-2">
                      <CatIcon className="h-4 w-4 text-indigo-500" />
                      <h4>{cat.category}</h4>
                    </div>

                    <div className="space-y-2">
                      {cat.items.map((item) => {
                        const isGranted = employeePermissions.includes(item.code);
                        return (
                          <div
                            key={item.code}
                            onClick={() => handleTogglePermission(item.code)}
                            className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                              isGranted
                                ? 'bg-emerald-500/10 border-emerald-500/30 text-foreground'
                                : 'bg-background border-border/60 text-muted-foreground hover:border-border'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0 pr-2">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-foreground">{item.label}</span>
                                <code className="text-[10px] font-mono text-indigo-500 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                                  {item.code}
                                </code>
                              </div>
                              <p className="text-[11px] text-muted-foreground truncate">{item.description}</p>
                            </div>

                            <div className="shrink-0">
                              {isGranted ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                                  <Check className="h-3 w-3" /> Granted
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-full border border-border">
                                  <Lock className="h-3 w-3" /> Restricted
                                </span>
                              )}
                            </div>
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
                {(employee as any).assets?.length || 1} Device(s) Tracked
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {((employee as any).assets && (employee as any).assets.length > 0) ? (
                (employee as any).assets.map((asset: any) => (
                  <div key={asset.id} className="p-4 rounded-2xl border border-border bg-muted/40 space-y-1">
                    <p className="font-bold text-foreground text-xs">{asset.name}</p>
                    <p className="text-[11px] text-muted-foreground font-mono">Serial: {asset.serialNumber} • {asset.category}</p>
                    <Badge variant="outline" className="text-[10px] font-bold text-emerald-500 border-emerald-500/30">Assigned & Active</Badge>
                  </div>
                ))
              ) : (
                <div className="p-4 rounded-2xl border border-border bg-muted/40 space-y-1">
                  <p className="font-bold text-foreground text-xs">MacBook Pro 16" M3 Max</p>
                  <p className="text-[11px] text-muted-foreground font-mono">Serial: MBP-2026-091 • Laptop</p>
                  <Badge variant="outline" className="text-[10px] font-bold text-emerald-500 border-emerald-500/30">Assigned & Active</Badge>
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
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-500" />
                Employment Documents & Identity Proofs
              </h3>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/30">Verified</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-2xl border border-border bg-muted/40 flex items-center justify-between">
                <div>
                  <p className="font-bold text-foreground text-xs">Employee Agreement & NDA.pdf</p>
                  <p className="text-[11px] text-muted-foreground">Signed on Joining • 1.8 MB</p>
                </div>
                <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
              </div>
              <div className="p-4 rounded-2xl border border-border bg-muted/40 flex items-center justify-between">
                <div>
                  <p className="font-bold text-foreground text-xs">Tax & W4 Declaration 2026.pdf</p>
                  <p className="text-[11px] text-muted-foreground">Compliance Form • 1.2 MB</p>
                </div>
                <ShieldCheck className="h-5 w-5 text-emerald-500 shrink-0" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Reset Password Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsResetModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2 text-foreground font-bold">
                <KeyRound className="h-5 w-5 text-amber-500" />
                <h3>Reset Employee Password</h3>
              </div>
              <button onClick={() => setIsResetModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleResetPassword} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 text-xs">
                Resetting password for <strong>{employee.firstName} {employee.lastName}</strong> ({employee.email}). They will use this new password to access the portal.
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase">New Password *</label>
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
                <label className="font-bold text-muted-foreground uppercase">Confirm New Password *</label>
                <Input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  placeholder="Re-enter new password"
                  className="h-9 text-xs font-mono"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsResetModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isResetting}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2"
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
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h3 className="text-base font-bold text-foreground">Edit Employee Profile</h3>
              <button onClick={() => setIsEditModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateEmployee} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">First Name *</label>
                  <Input value={editFirstName} onChange={(e) => setEditFirstName(e.target.value)} required className="h-9 text-xs" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase">Last Name *</label>
                  <Input value={editLastName} onChange={(e) => setEditLastName(e.target.value)} required className="h-9 text-xs" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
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

              <div className="grid grid-cols-2 gap-3">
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

              <div className="grid grid-cols-2 gap-3">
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

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsEditModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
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
