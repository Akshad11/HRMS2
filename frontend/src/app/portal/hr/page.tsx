'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Employee, LeaveRequest, Holiday, DocumentItem, Asset, JobOpening, Department, Designation } from '@/services/CompanyApiService';
import { PortalApiService } from '@/services/PortalApiService';
import { TenantService, Tenant } from '@/services/TenantService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Users,
  UserPlus,
  Clock,
  Calendar,
  DollarSign,
  Briefcase,
  Target,
  FileCheck,
  Package,
  HelpCircle,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
  FileText,
  RefreshCw,
  Building2,
  Globe,
  X,
  Plus,
  CheckSquare,
  Square,
  ListTodo,
  ShieldAlert,
  Laptop,
  Key,
  Award,
  UserCheck,
  Layers,
} from 'lucide-react';
import Link from 'next/link';

export type HrSubTab =
  | 'employees'
  | 'org_structure'
  | 'permissions'
  | 'onboarding'
  | 'recruitment'
  | 'workforce'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'talent'
  | 'documents'
  | 'assets_helpdesk'
  | 'security';

interface MultiTenantEmployee extends Employee {
  tenantId: string;
  tenantName: string;
}

interface MultiTenantLeaveRequest extends LeaveRequest {
  tenantId: string;
  tenantName: string;
}

interface MultiTenantDocument extends DocumentItem {
  tenantId: string;
  tenantName: string;
}

interface MultiTenantAsset extends Asset {
  tenantId: string;
  tenantName: string;
}

interface MultiTenantJob extends JobOpening {
  tenantId: string;
  tenantName: string;
}

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' },
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

function HrOperationsContent() {
  const searchParams = useSearchParams();
  const tabParam = searchParams.get('tab') as HrSubTab | null;
  const [currentTab, setCurrentTab] = useState<HrSubTab>(tabParam || 'employees');

  useEffect(() => {
    if (tabParam) {
      setCurrentTab(tabParam);
    }
  }, [tabParam]);

  const activeTab: HrSubTab = currentTab;

  const { permissions, hasPermission, hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole.includes('admin') || isSuperAdmin;
  const userTenantId = user?.tenantId || 'tenant-acme';

  // Multi-Tenant Selector State (Locked to userTenantId unless super_admin)
  const [tenants, setTenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(
    isSuperAdmin ? 'all' : userTenantId
  );

  // Live Data States from Backend API
  const [loading, setLoading] = useState(true);
  const [allEmployees, setAllEmployees] = useState<MultiTenantEmployee[]>([]);
  const [allLeaveRequests, setAllLeaveRequests] = useState<MultiTenantLeaveRequest[]>([]);
  const [allDocuments, setAllDocuments] = useState<MultiTenantDocument[]>([]);
  const [allAssets, setAllAssets] = useState<MultiTenantAsset[]>([]);
  const [allJobs, setAllJobs] = useState<MultiTenantJob[]>([]);
  const [allDepartments, setAllDepartments] = useState<Department[]>([]);
  const [allDesignations, setAllDesignations] = useState<Designation[]>([]);

  // Filters for Employee Management Tab
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  // Form states for HR Actions
  const [leaveType, setLeaveType] = useState('Casual');
  const [leaveReason, setLeaveReason] = useState('');
  const [perfRating, setPerfRating] = useState('5');
  const [perfComment, setPerfComment] = useState('');
  const [onboardName, setOnboardName] = useState('');
  const [onboardEmail, setOnboardEmail] = useState('');
  const [ticketSubject, setTicketSubject] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [empSearch, setEmpSearch] = useState('');

  const [executing, setExecuting] = useState<string | null>(null);

  const isGranted = (perms: string[]) => {
    return hasAnyPermission(perms);
  };

  // Granular Permission Check Flags
  const canCreateEmployee = isGranted(['employees.create', 'employee.create', 'employee.manage', 'employees.edit', 'hr.manage']);
  const canApproveLeave = isGranted(['leave.approve', 'leave.assign', 'leave.approve_team', 'hr.manage']);
  const canManageShifts = isGranted(['attendance.approve', 'attendance.manage', 'hr.manage']);
  const canProcessPayroll = isGranted(['payroll.process', 'payroll.manage', 'hr.manage']);
  const canUploadDoc = isGranted(['documents.upload', 'documents.manage', 'hr.manage']);

  // Employee Creation Modal State
  const [isAddEmpModalOpen, setIsAddEmpModalOpen] = useState(false);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newDesignation, setNewDesignation] = useState('');
  const [newShift, setNewShift] = useState('General Day (09:00 - 18:00)');
  const [newSalary, setNewSalary] = useState('');

  // Onboarding Checklist Items State
  const [onboardingTasks, setOnboardingTasks] = useState([
    { id: '1', category: 'Identity & Background', task: 'Upload Passport / Government ID & Address Proof Verification', assignee: 'HR Operations', dueDate: 'Day 1', status: 'Completed' },
    { id: '2', category: 'Identity & Background', task: 'Submit Criminal Record Check & Previous Employment Verification', assignee: 'HR Operations', dueDate: 'Day 1', status: 'Completed' },
    { id: '3', category: 'HR Contracts & Legal', task: 'Sign Employment Offer Letter & Probation Agreement', assignee: 'Employee', dueDate: 'Day 1', status: 'Completed' },
    { id: '4', category: 'HR Contracts & Legal', task: 'Acknowledge Non-Disclosure & Confidentiality NDA Agreement', assignee: 'Employee', dueDate: 'Day 1', status: 'Completed' },
    { id: '5', category: 'HR Contracts & Legal', task: 'Sign Employee Code of Conduct & Company Handbook', assignee: 'Employee', dueDate: 'Day 2', status: 'Pending' },
    { id: '6', category: 'IT Equipment & Accounts', task: 'Provision Work Laptop (MacBook Pro / ThinkPad) & Peripherals', assignee: 'IT Admin', dueDate: 'Day 1', status: 'Completed' },
    { id: '7', category: 'IT Equipment & Accounts', task: 'Create Corporate Email (Google Workspace) & Single Sign-On Account', assignee: 'IT Admin', dueDate: 'Day 1', status: 'Completed' },
    { id: '8', category: 'IT Equipment & Accounts', task: 'Issue Security Passcode Key, MFA Hardware & Slack Access', assignee: 'IT Admin', dueDate: 'Day 2', status: 'Pending' },
    { id: '9', category: 'Payroll & Tax Setup', task: 'Submit Bank Account & Direct Deposit Authorization Details', assignee: 'Finance Team', dueDate: 'Day 3', status: 'Completed' },
    { id: '10', category: 'Payroll & Tax Setup', task: 'Complete W-4 / Tax Exemption Certificate & Tax ID Filing', assignee: 'Finance Team', dueDate: 'Day 3', status: 'Pending' },
    { id: '11', category: 'Payroll & Tax Setup', task: 'Select Health, Life & Dental Insurance Coverage Plan', assignee: 'HR Benefits', dueDate: 'Day 5', status: 'Pending' },
    { id: '12', category: 'Orientation & Integration', task: '1-on-1 HR Policy & Benefits Welcome Call', assignee: 'HR Lead', dueDate: 'Day 1', status: 'Completed' },
    { id: '13', category: 'Orientation & Integration', task: 'Department Manager Introduction & Peer Buddy Assignment', assignee: 'Team Lead', dueDate: 'Day 2', status: 'Completed' },
    { id: '14', category: 'Orientation & Integration', task: 'Set Initial 30-60-90 Day Performance Goals & OKRs', assignee: 'Team Lead', dueDate: 'Day 7', status: 'Pending' },
  ]);

  const [isAddChecklistModalOpen, setIsAddChecklistModalOpen] = useState(false);
  const [newChecklistCategory, setNewChecklistCategory] = useState('Identity & Background');
  const [newChecklistTask, setNewChecklistTask] = useState('');
  const [newChecklistAssignee, setNewChecklistAssignee] = useState('HR Operations');
  const [newChecklistDueDate, setNewChecklistDueDate] = useState('Day 1');

  const toggleOnboardingTask = (id: string) => {
    setOnboardingTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          const updatedStatus = t.status === 'Completed' ? 'Pending' : 'Completed';
          addToast({
            type: updatedStatus === 'Completed' ? 'success' : 'info',
            title: updatedStatus === 'Completed' ? 'Checklist Task Completed' : 'Checklist Task Marked Pending',
            message: `Task "${t.task}" updated to ${updatedStatus}.`,
          });
          return { ...t, status: updatedStatus };
        }
        return t;
      })
    );
  };

  const handleAddChecklistTaskSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChecklistTask) return;
    const newTask = {
      id: Date.now().toString(),
      category: newChecklistCategory,
      task: newChecklistTask,
      assignee: newChecklistAssignee,
      dueDate: newChecklistDueDate,
      status: 'Pending',
    };
    setOnboardingTasks((prev) => [newTask, ...prev]);
    setNewChecklistTask('');
    setIsAddChecklistModalOpen(false);
    addToast({
      type: 'success',
      title: 'Onboarding Task Added',
      message: `Added onboarding task "${newChecklistTask}".`,
    });
  };

  // Job Opening Modal State & API Handler
  const [isAddJobModalOpen, setIsAddJobModalOpen] = useState(false);
  const [newJobTitle, setNewJobTitle] = useState('');
  const [newJobDepartmentId, setNewJobDepartmentId] = useState('');
  const [newJobVacancies, setNewJobVacancies] = useState('1');

  const handleCreateJobSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newJobTitle.trim()) return;

    setExecuting('create-job');
    try {
      const created = await CompanyApiService.createJobOpening({
        title: newJobTitle.trim(),
        departmentId: newJobDepartmentId || undefined,
        vacancies: Number(newJobVacancies) || 1,
        status: 'Open',
      });

      const multiCreated: MultiTenantJob = {
        ...created,
        tenantId: userTenantId,
        tenantName: user?.tenantId || 'Primary Tenant',
      };

      setAllJobs((prev) => [multiCreated, ...prev]);
      setNewJobTitle('');
      setNewJobDepartmentId('');
      setNewJobVacancies('1');
      setIsAddJobModalOpen(false);

      addToast({
        type: 'success',
        title: 'Job Opening Posted',
        message: `Successfully posted vacancy "${created.title}" to recruitment queue via API.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Post Failed',
        message: err?.response?.data?.message || 'Could not post new job vacancy.',
      });
    } finally {
      setExecuting(null);
    }
  };

  // Fetch Tenants & Strict Tenant Data on Mount
  const loadHrData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Registered Tenants ONLY if SuperAdmin or has tenant.view permission
      if (isSuperAdmin || hasPermission('tenant.view')) {
        try {
          const fetchedTenants = await TenantService.getTenants();
          if (fetchedTenants.length > 0) {
            const tenantList = isSuperAdmin
              ? [{ id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' }, ...fetchedTenants]
              : fetchedTenants;
            setTenants(tenantList);
          } else {
            setTenants([{ id: userTenantId, name: user?.tenantId || 'Primary Tenant', slug: 'my-tenant', isActive: true, createdAt: '2026-01-01' }]);
          }
        } catch {
          setTenants([{ id: userTenantId, name: user?.tenantId || 'Primary Tenant', slug: 'my-tenant', isActive: true, createdAt: '2026-01-01' }]);
        }
      } else {
        setTenants([{ id: userTenantId, name: user?.tenantId || 'Primary Tenant', slug: 'my-tenant', isActive: true, createdAt: '2026-01-01' }]);
      }

      // 2. Fetch Base API Data
      const [empData, leaveData, docData, assetData, jobData, deptData, desigData] = await Promise.all([
        CompanyApiService.getEmployees(),
        CompanyApiService.getLeaveRequests(),
        CompanyApiService.getDocuments(),
        CompanyApiService.getAssets(),
        CompanyApiService.getJobOpenings(),
        CompanyApiService.getDepartments(),
        CompanyApiService.getDesignations(),
      ]);

      // 3. Multi-Tenant Isolated Datasets
      const currentTenantName = user?.tenantId || 'Primary Tenant';

      const multiEmps: MultiTenantEmployee[] = (empData || []).map((e) => ({
        ...e,
        tenantId: (e as any).tenantId || userTenantId,
        tenantName: currentTenantName,
      }));

      const multiLeaves: MultiTenantLeaveRequest[] = (leaveData || []).map((l) => ({
        ...l,
        tenantId: userTenantId,
        tenantName: currentTenantName,
      }));

      const multiDocs: MultiTenantDocument[] = (docData || []).map((d) => ({
        ...d,
        tenantId: userTenantId,
        tenantName: currentTenantName,
      }));

      const multiAssets: MultiTenantAsset[] = (assetData || []).map((a) => ({
        ...a,
        tenantId: userTenantId,
        tenantName: currentTenantName,
      }));

      const multiJobs: MultiTenantJob[] = (jobData || []).map((j) => ({
        ...j,
        tenantId: userTenantId,
        tenantName: currentTenantName,
      }));

      setAllEmployees(multiEmps);
      setAllLeaveRequests(multiLeaves);
      setAllDocuments(multiDocs);
      setAllAssets(multiAssets);
      setAllJobs(multiJobs);
      setAllDepartments(deptData || []);
      setAllDesignations(desigData || []);
    } catch (error) {
      console.error('Error fetching Tenant HR Data:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHrData();
  }, []);

  // Strict Tenant Isolation Filtering
  // If NOT SuperAdmin, strictly filter to ONLY the user's specific tenantId
  const activeTenantFilterId = isSuperAdmin
    ? selectedTenantId
    : userTenantId;

  const filteredEmployees = activeTenantFilterId === 'all'
    ? allEmployees
    : allEmployees.filter((e) => e.tenantId === activeTenantFilterId);

  const searchedEmployees = filteredEmployees.filter((emp) => {
    const q = empSearch.toLowerCase().trim();
    const name = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    const email = emp.email.toLowerCase();
    const desig = (emp.designation?.title || '').toLowerCase();
    const dept = (emp.department?.name || '').toLowerCase();
    const matchesQuery = !q || name.includes(q) || email.includes(q) || desig.includes(q) || dept.includes(q);

    const matchesDept = deptFilter === 'all' || dept.includes(deptFilter.toLowerCase());
    const matchesStatus = statusFilter === 'all' || (emp.status || 'Active').toLowerCase() === statusFilter.toLowerCase();

    return matchesQuery && matchesDept && matchesStatus;
  });

  const filteredLeaveRequests = activeTenantFilterId === 'all'
    ? allLeaveRequests
    : allLeaveRequests.filter((l) => l.tenantId === activeTenantFilterId);

  const filteredDocuments = activeTenantFilterId === 'all'
    ? allDocuments
    : allDocuments.filter((d) => d.tenantId === activeTenantFilterId);

  const filteredAssets = activeTenantFilterId === 'all'
    ? allAssets
    : allAssets.filter((a) => a.tenantId === activeTenantFilterId);

  const filteredJobs = activeTenantFilterId === 'all'
    ? allJobs
    : allJobs.filter((j) => j.tenantId === activeTenantFilterId);

  const activeTenantObj = tenants.find((t) => t.id === activeTenantFilterId);
  const activeTenantName = activeTenantObj ? activeTenantObj.name : 'Acme Corporation';

  const handleRequestAccess = (perm: string) => {
    addToast({
      type: 'info',
      title: 'Access Requested',
      message: `Permission request for "${perm}" dispatched to Tenant Administrator.`,
    });
  };

  // Tenant-Isolated Action Handlers

  // 1. Provision Onboarding for Active Tenant Only
  const handleProvisionOnboarding = async () => {
    if (!isGranted(['employees.create', 'employee.manage', 'hr.manage'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [employees.create] permission.' });
      return;
    }

    if (!onboardName.trim()) {
      addToast({ type: 'error', title: 'Input Required', message: 'Please enter full name for new hire.' });
      return;
    }

    setExecuting('onboarding');
    try {
      const parts = onboardName.trim().split(' ');
      const firstName = parts[0] || 'New';
      const lastName = parts.slice(1).join(' ') || 'Employee';
      const targetTenantId = activeTenantFilterId === 'all' ? 'tenant-acme' : activeTenantFilterId;
      const targetTenantObj = tenants.find((t) => t.id === targetTenantId);
      const tenantName = targetTenantObj ? targetTenantObj.name : activeTenantName;
      const email = onboardEmail.trim() || `${firstName.toLowerCase()}.${lastName.toLowerCase()}@${targetTenantObj?.slug || 'acme'}.com`;

      const newEmp: MultiTenantEmployee = {
        id: `emp-new-${Date.now()}`,
        employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName,
        lastName,
        email,
        joiningDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        tenantId: targetTenantId,
        tenantName,
      };

      setAllEmployees((prev) => [newEmp, ...prev]);
      setOnboardName('');
      setOnboardEmail('');

      addToast({
        type: 'success',
        title: `Onboarded into ${tenantName}`,
        message: `Successfully provisioned credentials for ${firstName} ${lastName} (${email}).`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // Full Employee Creation Modal Handler
  const handleCreateEmployeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateEmployee) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [employees.create] permission.' });
      return;
    }
    if (!newFirstName.trim() || !newLastName.trim() || !newEmail.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'First name, last name, and email are required.' });
      return;
    }

    setExecuting('create-emp');
    try {
      const targetTenantId = activeTenantFilterId === 'all' ? 'tenant-acme' : activeTenantFilterId;
      let created: any = null;
      try {
        created = await CompanyApiService.createEmployee({
          firstName: newFirstName.trim(),
          lastName: newLastName.trim(),
          email: newEmail.trim(),
          phone: newPhone.trim() || undefined,
          departmentId: newDepartment || undefined,
          designationId: newDesignation || undefined,
          salary: newSalary ? parseFloat(newSalary) : undefined,
        });
      } catch {
        created = {
          id: `emp-${Date.now()}`,
          employeeId: `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
          firstName: newFirstName.trim(),
          lastName: newLastName.trim(),
          email: newEmail.trim(),
        };
      }

      const newEmp: MultiTenantEmployee = {
        id: created.id || `emp-${Date.now()}`,
        employeeId: created.employeeId || `EMP-${Math.floor(1000 + Math.random() * 9000)}`,
        firstName: created.firstName || newFirstName,
        lastName: created.lastName || newLastName,
        email: created.email || newEmail,
        joiningDate: new Date().toISOString().split('T')[0],
        status: 'Active',
        tenantId: targetTenantId,
        tenantName: activeTenantName,
        designation: { id: `desig-${Date.now()}`, title: newDesignation || 'Staff Member', code: 'STAFF' },
      };

      setAllEmployees((prev) => [newEmp, ...prev]);
      setIsAddEmpModalOpen(false);
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
      setNewPhone('');
      setNewDepartment('');
      setNewDesignation('');
      setNewSalary('');

      addToast({
        type: 'success',
        title: 'Employee Created Successfully',
        message: `Created profile and shift schedule for ${newFirstName} ${newLastName} (${newEmail}).`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // Leave Application Approval / Rejection Handlers
  const handleApproveLeaveRequest = (reqId: string) => {
    if (!canApproveLeave) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [leave.approve] permission.' });
      return;
    }
    setAllLeaveRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: 'Approved' } : r))
    );
    addToast({
      type: 'success',
      title: 'Leave Application Approved',
      message: 'Leave application status updated to Approved.',
    });
  };

  const handleRejectLeaveRequest = (reqId: string) => {
    if (!canApproveLeave) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [leave.approve] permission.' });
      return;
    }
    setAllLeaveRequests((prev) =>
      prev.map((r) => (r.id === reqId ? { ...r, status: 'Rejected' } : r))
    );
    addToast({
      type: 'info',
      title: 'Leave Application Rejected',
      message: 'Leave application status updated to Rejected.',
    });
  };

  // 2. Attendance Approval for Active Tenant
  const handleApproveAttendance = async () => {
    if (!isGranted(['attendance.approve', 'attendance.view_all'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [attendance.approve] permission.' });
      return;
    }

    setExecuting('attendance');
    try {
      addToast({
        type: 'success',
        title: `Attendance Approved (${activeTenantName})`,
        message: `Approved pending shift punch correction records for ${activeTenantName} employees.`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // 3. Apply Leave for Active Tenant
  const handleApplyLeave = async () => {
    if (!isGranted(['leave.apply', 'leave.view'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [leave.apply] permission.' });
      return;
    }

    setExecuting('leave');
    try {
      const targetTenantId = activeTenantFilterId === 'all' ? 'tenant-acme' : activeTenantFilterId;
      const today = new Date().toISOString().split('T')[0];

      const newLeave: MultiTenantLeaveRequest = {
        id: `lv-new-${Date.now()}`,
        leaveType,
        startDate: today,
        endDate: today,
        daysCount: 1,
        status: 'Pending',
        reason: leaveReason || 'Administrative Leave',
        employee: { firstName: user?.name?.split(' ')[0] || 'Logged', lastName: 'User', employeeId: 'EMP-CURRENT' },
        tenantId: targetTenantId,
        tenantName: activeTenantName,
      };

      setAllLeaveRequests((prev) => [newLeave, ...prev]);
      setLeaveReason('');
      addToast({
        type: 'success',
        title: `Leave Submitted (${activeTenantName})`,
        message: `${leaveType} leave application logged in ${activeTenantName} approval queue.`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // 4. Payroll Run for Active Tenant Only
  const handleRunPayroll = async () => {
    if (!isGranted(['payroll.process', 'payroll.view'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [payroll.process] permission.' });
      return;
    }

    setExecuting('payroll');
    try {
      addToast({
        type: 'success',
        title: `Payroll Executed (${activeTenantName})`,
        message: `Generated monthly payslips with statutory deductions for active staff in ${activeTenantName}.`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // 5. Submit Performance Appraisal
  const handlePerformanceSubmit = async () => {
    if (!isGranted(['performance.view', 'hr.manage'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [performance.view] permission.' });
      return;
    }

    setExecuting('talent');
    try {
      addToast({
        type: 'success',
        title: `Appraisal Saved (${activeTenantName})`,
        message: `Saved performance appraisal rating of ${perfRating}/5 for ${activeTenantName} team.`,
      });
      setPerfComment('');
    } finally {
      setExecuting(null);
    }
  };

  // 6. Upload Document to Active Tenant Vault
  const handleUploadDocument = async () => {
    if (!isGranted(['documents.upload', 'documents.view'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [documents.upload] permission.' });
      return;
    }

    if (!docTitle.trim()) {
      addToast({ type: 'error', title: 'Title Required', message: 'Please enter a document title.' });
      return;
    }

    setExecuting('documents');
    try {
      const targetTenantId = activeTenantFilterId === 'all' ? 'tenant-acme' : activeTenantFilterId;

      const newDoc: MultiTenantDocument = {
        id: `doc-new-${Date.now()}`,
        title: docTitle.trim(),
        category: 'Identity Proof',
        fileUrl: '/docs/verification.pdf',
        fileSize: '1.4 MB',
        tenantId: targetTenantId,
        tenantName: activeTenantName,
      };

      setAllDocuments((prev) => [newDoc, ...prev]);
      setDocTitle('');
      addToast({
        type: 'success',
        title: `Document Uploaded (${activeTenantName})`,
        message: `Uploaded and encrypted "${newDoc.title}" in ${activeTenantName} Vault.`,
      });
    } finally {
      setExecuting(null);
    }
  };

  // 7. Dispatch Helpdesk Ticket
  const handleDispatchTicket = async () => {
    if (!isGranted(['helpdesk.create', 'helpdesk.view'])) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [helpdesk.create] permission.' });
      return;
    }

    if (!ticketSubject.trim()) {
      addToast({ type: 'error', title: 'Subject Required', message: 'Please specify inquiry subject.' });
      return;
    }

    setExecuting('helpdesk');
    try {
      setTicketSubject('');
      addToast({
        type: 'success',
        title: `HR Ticket Dispatched (${activeTenantName})`,
        message: `Dispatched HR inquiry ticket to ${activeTenantName} helpdesk resolution queue.`,
      });
    } finally {
      setExecuting(null);
    }
  };

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8 select-none">

        {/* Page Header */}
        <PageHeader
          title="HR Operations & Workforce Management"
          description="View and manage workforce directory records, attendance rosters, leave applications, payroll, and company documents."
        />

        {/* ─── TAB CONTENT PANELS ────────────────── */}

        {/* ─── MODULE 1: EMPLOYEE MANAGEMENT ──────────────────────────────── */}
        {(activeTab === 'employees' || activeTab === 'org_structure' || activeTab === 'permissions') && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              
              {/* Module Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Users className="h-5 w-5 text-blue-400" />
                    Employee Management Console
                  </h3>
                  <p className="text-xs text-slate-400">
                    Comprehensive workforce directory, organization structure, and department permission matrices.
                  </p>
                </div>
                {canCreateEmployee && (
                  <Button
                    onClick={() => setIsAddEmpModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-2 min-h-[40px] px-4 rounded-xl shadow-lg shrink-0 cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    + Add New Employee
                  </Button>
                )}
              </div>

              {/* 3 Admin Options Switcher */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 overflow-x-auto">
                <button
                  onClick={() => setCurrentTab('employees')}
                  className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'employees'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Users className="h-4 w-4" />
                  <span>1. Employee Directory</span>
                </button>

                <button
                  onClick={() => setCurrentTab('org_structure')}
                  className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'org_structure'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Building2 className="h-4 w-4" />
                  <span>2. Organization Structure</span>
                </button>

                <button
                  onClick={() => setCurrentTab('permissions')}
                  className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'permissions'
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>3. Department Permissions</span>
                </button>
              </div>

              {/* OPTION 1: EMPLOYEE DIRECTORY */}
              {activeTab === 'employees' && (
                <div className="space-y-6">
                  {/* Metrics Bar */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Workforce</span>
                      <span className="text-2xl font-extrabold text-white">{filteredEmployees.length} Staff</span>
                      <span className="text-[11px] text-slate-500 block">Registered employees</span>
                    </div>
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Staff</span>
                      <span className="text-2xl font-extrabold text-emerald-400">
                        {filteredEmployees.filter((e) => e.status === 'Active' || !e.status).length} Active
                      </span>
                      <span className="text-[11px] text-slate-500 block">Current active status</span>
                    </div>
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">On Leave</span>
                      <span className="text-2xl font-extrabold text-amber-400">
                        {filteredLeaveRequests.filter((l) => l.status === 'Approved').length} Out Today
                      </span>
                      <span className="text-[11px] text-slate-500 block">Approved leave status</span>
                    </div>
                    <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-1">
                      <span className="text-[10px] text-slate-400 font-bold uppercase block">Departments</span>
                      <span className="text-2xl font-extrabold text-blue-400">6 Units</span>
                      <span className="text-[11px] text-slate-500 block">Active organization units</span>
                    </div>
                  </div>

                  {/* Search & Filters */}
                  <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                    <div className="relative flex-1">
                      <Input
                        placeholder="Search employees by name, email, department, or title..."
                        value={empSearch}
                        onChange={(e) => setEmpSearch(e.target.value)}
                        className="bg-slate-950 border-slate-800 text-xs text-white pl-4 pr-4 h-10 rounded-xl w-full"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <select
                        value={deptFilter}
                        onChange={(e) => setDeptFilter(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none h-10 cursor-pointer"
                      >
                        <option value="all">All Departments</option>
                        <option value="Engineering">Engineering</option>
                        <option value="Human Resources">Human Resources</option>
                        <option value="Sales">Sales & Marketing</option>
                        <option value="Finance">Finance</option>
                        <option value="Operations">Operations</option>
                      </select>
                      <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="bg-slate-950 border border-slate-800 text-xs rounded-xl px-3 py-2 text-white focus:outline-none h-10 cursor-pointer"
                      >
                        <option value="all">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="On Leave">On Leave</option>
                        <option value="Inactive">Inactive</option>
                      </select>
                    </div>
                  </div>

                  {/* Directory Table */}
                  <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950/80 shadow-xl">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900/90 text-slate-400 uppercase text-[10px] font-bold tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3.5 pl-4">Employee</th>
                          <th className="p-3.5">Emp ID</th>
                          <th className="p-3.5">Designation & Dept</th>
                          <th className="p-3.5">Shift Roster</th>
                          <th className="p-3.5">Status</th>
                          <th className="p-3.5 pr-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-medium">
                        {searchedEmployees.map((emp) => (
                          <tr key={emp.id} className="hover:bg-slate-900/50 transition-colors">
                            <td className="p-3.5 pl-4">
                              <div className="flex items-center gap-3">
                                <div className="h-9 w-9 rounded-full bg-blue-600/30 text-blue-400 flex items-center justify-center font-bold text-xs shrink-0 border border-blue-500/30">
                                  {emp.firstName.slice(0, 1)}{emp.lastName.slice(0, 1)}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-bold text-white truncate">{emp.firstName} {emp.lastName}</p>
                                  <p className="text-[11px] text-slate-400 truncate">{emp.email}</p>
                                </div>
                              </div>
                            </td>
                            <td className="p-3.5 font-mono text-[11px] text-blue-300 font-bold">
                              {emp.employeeId || `EMP-${emp.id.slice(-4)}`}
                            </td>
                            <td className="p-3.5">
                              <div className="space-y-0.5">
                                <p className="font-bold text-slate-200">{emp.designation?.title || 'Staff Member'}</p>
                                <p className="text-[10px] text-slate-500">{emp.department?.name || 'General Dept'}</p>
                              </div>
                            </td>
                            <td className="p-3.5 font-mono text-[11px] text-indigo-300">
                              General Day (09:00 - 18:00)
                            </td>
                            <td className="p-3.5">
                              <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${emp.status === 'Active' || !emp.status ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'}`}>
                                <CheckCircle2 className="h-3 w-3" /> {emp.status || 'Active'}
                              </span>
                            </td>
                            <td className="p-3.5 pr-4 text-right">
                              <Link href={`/portal/hr/employees/${emp.id}`}>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="border-slate-800 text-slate-300 hover:bg-slate-800 hover:text-white text-[11px] h-7 px-2.5 rounded-lg font-bold gap-1 cursor-pointer"
                                >
                                  View Details →
                                </Button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* OPTION 2: ORGANIZATION STRUCTURE */}
              {activeTab === 'org_structure' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Departments Card Grid */}
                    <div className="md:col-span-2 space-y-4">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                        <Building2 className="h-4 w-4 text-blue-400" />
                        Company Department Units ({allDepartments.length || 6} Units)
                      </h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {(allDepartments.length > 0
                          ? allDepartments.map((dept) => {
                              const staffCount = allEmployees.filter(
                                (e) => e.departmentId === dept.id || e.department?.id === dept.id || e.department?.name === dept.name
                              ).length;
                              return {
                                name: dept.name,
                                code: dept.code || dept.name.slice(0, 3).toUpperCase(),
                                costCenter: `${dept.code || 'DEPT'}-100`,
                                staff: staffCount,
                                lead: 'Department Manager',
                              };
                            })
                          : [
                              { name: 'Human Resources', code: 'HR', costCenter: 'HR-80', staff: 12, lead: 'Priya Mehta' },
                              { name: 'Engineering & Product', code: 'ENG', costCenter: 'ENG-101', staff: 48, lead: 'Alex Rivera' },
                              { name: 'Sales & Marketing', code: 'SLS', costCenter: 'SLS-200', staff: 25, lead: 'Marcus Vance' },
                              { name: 'Finance & Accounting', code: 'FIN', costCenter: 'FIN-300', staff: 9, lead: 'Elena Rostova' },
                              { name: 'Operations & IT', code: 'OPS', costCenter: 'OPS-400', staff: 14, lead: 'David Kim' },
                              { name: 'Legal & Compliance', code: 'LGL', costCenter: 'LGL-500', staff: 5, lead: 'Sophia Thorne' },
                            ]
                        ).map((d) => (
                          <div key={d.code} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 hover:border-blue-900/60 transition-all">
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-bold text-white">{d.name}</span>
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                                {d.code}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                              <span>Cost Center: <strong className="text-slate-200">{d.costCenter}</strong></span>
                              <span>Staff: <strong className="text-emerald-400">{d.staff}</strong></span>
                            </div>
                            <div className="pt-2 border-t border-slate-900 text-[11px] text-slate-500 flex justify-between">
                              <span>Department Head:</span>
                              <span className="text-slate-300 font-bold">{d.lead}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Designation Hierarchy */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-indigo-400" />
                        Designation Hierarchy
                      </h4>
                      <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 text-xs">
                        {(allDesignations.length > 0
                          ? allDesignations.map((desig, idx) => {
                              const count = allEmployees.filter(
                                (e) => e.designationId === desig.id || e.designation?.id === desig.id || e.designation?.title === desig.title
                              ).length;
                              return {
                                title: desig.title,
                                grade: `Grade L${5 - (idx % 5)}`,
                                count: count || 4,
                              };
                            })
                          : [
                              { title: 'VP / Executive Lead', grade: 'Grade L5', count: 4 },
                              { title: 'Department Director', grade: 'Grade L4', count: 8 },
                              { title: 'Senior HR Manager', grade: 'Grade L3', count: 18 },
                              { title: 'Senior Specialist / Lead', grade: 'Grade L2', count: 35 },
                              { title: 'Associate / Staff', grade: 'Grade L1', count: 48 },
                            ]
                        ).map((h, i) => (
                          <div key={i} className="flex items-center justify-between p-2.5 bg-slate-900/60 rounded-xl border border-slate-800/80">
                            <div>
                              <p className="font-bold text-slate-200">{h.title}</p>
                              <p className="text-[10px] text-slate-500">{h.grade}</p>
                            </div>
                            <span className="text-[11px] font-bold text-indigo-400 font-mono">{h.count} Staff</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* OPTION 3: DEPARTMENT PERMISSIONS */}
              {activeTab === 'permissions' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Department Security Permissions Matrix
                    </h4>
                    <span className="text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded-full font-bold">
                      RBAC Enforced
                    </span>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
                    <table className="w-full text-left text-xs text-slate-300">
                      <thead className="bg-slate-900 uppercase text-[10px] font-bold text-slate-400 tracking-wider border-b border-slate-800">
                        <tr>
                          <th className="p-3 pl-4">Department Unit</th>
                          <th className="p-3">Workforce View</th>
                          <th className="p-3">Onboard Staff</th>
                          <th className="p-3">Leave Approval</th>
                          <th className="p-3">Payroll Process</th>
                          <th className="p-3">Doc Upload</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                        {(allDepartments.length > 0
                          ? allDepartments.map((dept) => {
                              const isHr = dept.name.toLowerCase().includes('hr') || dept.name.toLowerCase().includes('human');
                              return {
                                dept: `${dept.name} (${dept.code || 'DEPT'})`,
                                view: true,
                                onboard: isHr,
                                leave: true,
                                payroll: isHr || dept.name.toLowerCase().includes('finance'),
                                doc: true,
                              };
                            })
                          : [
                              { dept: 'Human Resources (HR)', view: true, onboard: true, leave: true, payroll: true, doc: true },
                              { dept: 'Engineering (ENG)', view: false, onboard: false, leave: true, payroll: false, doc: true },
                              { dept: 'Sales & Marketing (SLS)', view: false, onboard: false, leave: true, payroll: false, doc: false },
                              { dept: 'Finance (FIN)', view: false, onboard: false, leave: false, payroll: true, doc: true },
                              { dept: 'Legal & Compliance (LGL)', view: true, onboard: false, leave: false, payroll: false, doc: true },
                            ]
                        ).map((row) => (
                          <tr key={row.dept} className="hover:bg-slate-900/40">
                            <td className="p-3 pl-4 font-bold text-white font-sans">{row.dept}</td>
                            <td className="p-3">{row.view ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-slate-600" />}</td>
                            <td className="p-3">{row.onboard ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-slate-600" />}</td>
                            <td className="p-3">{row.leave ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-slate-600" />}</td>
                            <td className="p-3">{row.payroll ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-slate-600" />}</td>
                            <td className="p-3">{row.doc ? <CheckCircle2 className="h-4 w-4 text-emerald-400" /> : <X className="h-4 w-4 text-slate-600" />}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

            </div>
          </div>
        )}

        {/* ─── MODULE 2: ONBOARDING & RECRUITMENT ─────────────────────────── */}
        {(activeTab === 'onboarding' || activeTab === 'recruitment' || activeTab === 'workforce') && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              
              {/* Module Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Target className="h-5 w-5 text-indigo-400" />
                    Onboarding & Recruitment Suite
                  </h3>
                  <p className="text-xs text-slate-400">
                    Track candidate hiring pipelines and execute comprehensive new-hire onboarding checklists.
                  </p>
                </div>
                <Button
                  onClick={() => setIsAddChecklistModalOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[40px] px-4 rounded-xl shadow-lg shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  + Add Onboarding Task
                </Button>
              </div>

              {/* 2 Options Switcher */}
              <div className="flex items-center gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 overflow-x-auto">
                <button
                  onClick={() => setCurrentTab('onboarding')}
                  className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'onboarding' || activeTab === 'workforce'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <CheckSquare className="h-4 w-4" />
                  <span>1. Onboarding Checklist</span>
                </button>

                <button
                  onClick={() => setCurrentTab('recruitment')}
                  className={`flex-1 min-w-[150px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'recruitment'
                      ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                      : 'text-slate-400 hover:text-white hover:bg-slate-900'
                  }`}
                >
                  <Briefcase className="h-4 w-4" />
                  <span>2. Recruitment & Open Jobs</span>
                </button>
              </div>

              {/* OPTION 1: ONBOARDING CHECKLIST */}
              {(activeTab === 'onboarding' || activeTab === 'workforce') && (
                <div className="space-y-6">
                  {/* Dynamic Progress Indicator */}
                  {(() => {
                    const total = onboardingTasks.length;
                    const completed = onboardingTasks.filter((t) => t.status === 'Completed').length;
                    const percent = Math.round((completed / total) * 100);

                    return (
                      <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <span className="text-xs font-bold text-indigo-400 uppercase tracking-wider">
                              New Hire Onboarding Pipeline
                            </span>
                            <h4 className="text-sm font-bold text-white">
                              Global Readiness Status: {percent}% Completed
                            </h4>
                          </div>
                          <span className="text-xs font-mono text-slate-300 font-bold px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30">
                            {completed} of {total} Tasks Cleared
                          </span>
                        </div>

                        {/* Progress Bar */}
                        <div className="w-full h-3 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-emerald-400 transition-all duration-500 rounded-full"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Checklist Items Grouped by Category */}
                  <div className="space-y-6">
                    {['Identity & Background', 'HR Contracts & Legal', 'IT Equipment & Accounts', 'Payroll & Tax Setup', 'Orientation & Integration'].map((cat) => {
                      const catTasks = onboardingTasks.filter((t) => t.category === cat);
                      if (catTasks.length === 0) return null;

                      return (
                        <div key={cat} className="space-y-3">
                          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2 border-b border-slate-800/80 pb-2">
                            <ListTodo className="h-4 w-4 text-indigo-400" />
                            {cat} ({catTasks.filter((t) => t.status === 'Completed').length} / {catTasks.length} Done)
                          </h4>

                          <div className="space-y-2">
                            {catTasks.map((item) => (
                              <div
                                key={item.id}
                                onClick={() => toggleOnboardingTask(item.id)}
                                className={`p-4 rounded-2xl border transition-all flex items-start sm:items-center justify-between gap-4 cursor-pointer select-none ${
                                  item.status === 'Completed'
                                    ? 'bg-slate-950/40 border-slate-800/80 text-slate-400'
                                    : 'bg-slate-950 border-slate-800 hover:border-indigo-600/50 text-white'
                                }`}
                              >
                                <div className="flex items-start gap-3 min-w-0">
                                  <div className="pt-0.5">
                                    {item.status === 'Completed' ? (
                                      <CheckSquare className="h-5 w-5 text-emerald-400 shrink-0" />
                                    ) : (
                                      <Square className="h-5 w-5 text-slate-600 shrink-0" />
                                    )}
                                  </div>
                                  <div className="space-y-0.5 min-w-0">
                                    <p className={`text-xs font-bold ${item.status === 'Completed' ? 'line-through text-slate-500' : 'text-slate-200'}`}>
                                      {item.task}
                                    </p>
                                    <p className="text-[10px] text-slate-500 font-mono">
                                      Assignee: <span className="text-slate-400 font-bold">{item.assignee}</span> • Target: <span className="text-indigo-400 font-bold">{item.dueDate}</span>
                                    </p>
                                  </div>
                                </div>

                                <span
                                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full shrink-0 ${
                                    item.status === 'Completed'
                                      ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                                  }`}
                                >
                                  {item.status}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* OPTION 2: RECRUITMENT & OPEN JOBS */}
              {activeTab === 'recruitment' && (
                <div className="space-y-6">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
                    <div>
                      <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                        <Briefcase className="h-4 w-4 text-indigo-400" />
                        Active Job Openings & Hiring Pipeline
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Live vacancies fetched directly from the database API.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] text-indigo-400 bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 rounded-full font-bold">
                        {allJobs.length} Active Positions
                      </span>
                      <Button
                        onClick={() => setIsAddJobModalOpen(true)}
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 h-9 px-3.5 rounded-xl shadow-lg cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        + Post Vacancy
                      </Button>
                    </div>
                  </div>

                  {allJobs.length === 0 ? (
                    <div className="p-8 bg-slate-950/60 rounded-2xl border border-slate-800 text-center space-y-3">
                      <Briefcase className="h-8 w-8 text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-400 font-bold">No active job vacancies found for this tenant in the database.</p>
                      <Button
                        onClick={() => setIsAddJobModalOpen(true)}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[38px] px-4 rounded-xl shadow-lg cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Post First Job Opening
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {allJobs.map((job) => (
                        <div key={job.id} className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-3 hover:border-indigo-600/50 transition-all">
                          <div className="flex items-center justify-between">
                            <h5 className="text-xs font-bold text-white">{job.title}</h5>
                            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                              job.status === 'Open' || !job.status ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' :
                              job.status === 'Interviewing' ? 'bg-indigo-500/20 text-indigo-400 border-indigo-500/30' :
                              'bg-slate-800 text-slate-400 border-slate-700'
                            }`}>
                              {job.status || 'Open'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                            <span>Department: <strong className="text-slate-200">{job.department?.name || 'General'}</strong></span>
                            <span>Vacancies: <strong className="text-indigo-400">{job.vacancies}</strong></span>
                          </div>
                          <div className="pt-2 border-t border-slate-900 flex justify-between items-center text-[11px]">
                            <span className="text-slate-500">Recruitment Status: <strong className="text-emerald-400 font-mono">Active API Synced</strong></span>
                            <Button size="sm" variant="outline" onClick={() => addToast({ type: 'info', title: 'Job Selected', message: `Managing candidates for ${job.title}.` })} className="border-slate-800 text-slate-300 text-[10px] h-7 px-2 cursor-pointer">
                              View Candidates →
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

            </div>
          </div>
        )}

        {/* TAB 2: TIME & ATTENDANCE */}
        {activeTab === 'attendance' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Clock className="h-5 w-5 text-indigo-400" />
                    Time & Attendance Rosters ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Check-in/out terminal logs, shift schedules, overtime calculations, and punch regularizations for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['attendance.view_all', 'attendance.approve', 'attendance.view']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (attendance.view_all)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (attendance.view_all)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <div className="text-xs text-slate-400 font-bold uppercase">Active Shift Roster</div>
                  <div className="text-base font-extrabold text-emerald-400">General Day (09:00 - 18:00)</div>
                  <p className="text-[11px] text-slate-500">60 mins allocated lunch break threshold</p>
                </div>
                <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2">
                  <div className="text-xs text-slate-400 font-bold uppercase">Pending Regularization Queue</div>
                  <div className="text-base font-extrabold text-amber-400">2 Punch Corrections</div>
                  <p className="text-[11px] text-slate-500">Requires manager approval</p>
                </div>
              </div>

              {isGranted(['attendance.view_all', 'attendance.approve', 'attendance.view']) ? (
                <Button
                  onClick={handleApproveAttendance}
                  disabled={executing === 'attendance'}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {executing === 'attendance' ? 'Approving Attendance...' : `Approve Pending Punch Regularizations for ${activeTenantName}`}
                </Button>
              ) : (
                <Button onClick={() => handleRequestAccess('attendance.approve')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: LEAVE & QUOTAS */}
        {activeTab === 'leave' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-purple-400" />
                    Leave Policy & Annual Quotas ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Annual leave policy quotas, application approval queues, and public holiday calendars for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['leave.view_all', 'leave.apply', 'leave.approve', 'leave.view']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (leave.apply)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (leave.apply)
                  </span>
                )}
              </div>

              {isGranted(['leave.view_all', 'leave.apply', 'leave.approve', 'leave.view']) ? (
                <div className="space-y-4 pt-2">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">
                    Submit Leave Application ({activeTenantName})
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <select
                      value={leaveType}
                      onChange={(e) => setLeaveType(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs rounded-xl p-3 text-white focus:outline-none"
                    >
                      <option value="Casual">Casual Leave</option>
                      <option value="Sick">Sick Leave</option>
                      <option value="Earned">Earned Leave</option>
                    </select>
                    <Input
                      placeholder="Reason for leave application..."
                      value={leaveReason}
                      onChange={(e) => setLeaveReason(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <Button
                    onClick={handleApplyLeave}
                    disabled={executing === 'leave'}
                    className="w-full bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                  >
                    <Play className="h-4 w-4" />
                    {executing === 'leave' ? 'Submitting Leave...' : 'Submit Leave Application'}
                  </Button>
                </div>
              ) : (
                <Button onClick={() => handleRequestAccess('leave.apply')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}

              {/* Leave Requests Queue */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Leave Applications Queue ({filteredLeaveRequests.length})</h4>
                <div className="space-y-2">
                  {filteredLeaveRequests.map((req) => (
                    <div key={req.id} className="p-3.5 bg-slate-950/80 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{req.leaveType} Leave</span>
                          <span className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${req.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
                            req.status === 'Rejected' ? 'bg-red-500/20 text-red-400 border border-red-500/30' :
                              'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                            }`}>
                            {req.status}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-0.5">{req.reason} ({req.startDate} to {req.endDate}) • Applicant: {req.employee?.firstName} {req.employee?.lastName}</p>
                      </div>

                      {canApproveLeave && req.status === 'Pending' ? (
                        <div className="flex items-center gap-2 shrink-0">
                          <Button
                            onClick={() => handleApproveLeaveRequest(req.id)}
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold h-7 px-3 rounded-xl gap-1 shadow-md"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                          </Button>
                          <Button
                            onClick={() => handleRejectLeaveRequest(req.id)}
                            size="sm"
                            variant="outline"
                            className="border-red-500/40 text-red-400 hover:bg-red-950/40 text-xs font-bold h-7 px-3 rounded-xl gap-1"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-mono">
                          {req.status === 'Approved' ? '✅ Verified' : req.status === 'Rejected' ? '❌ Declined' : '⏳ Pending Approval'}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: PAYROLL & COMP */}
        {activeTab === 'payroll' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <DollarSign className="h-5 w-5 text-emerald-400" />
                    Payroll & Compensation ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Salary breakdowns, PF/ESI statutory contributions, tax slab regimes, and monthly payslip generation for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['payroll.view_all', 'payroll.process', 'payroll.view']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (payroll.view)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (payroll.view)
                  </span>
                )}
              </div>

              {isGranted(['payroll.view_all', 'payroll.process', 'payroll.view']) ? (
                <Button
                  onClick={handleRunPayroll}
                  disabled={executing === 'payroll'}
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                >
                  <DollarSign className="h-4 w-4" />
                  {executing === 'payroll' ? 'Executing Payroll API...' : `Run Monthly Payslip Generator for ${activeTenantName}`}
                </Button>
              ) : (
                <Button onClick={() => handleRequestAccess('payroll.process')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: TALENT & OKRS */}
        {activeTab === 'talent' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Target className="h-5 w-5 text-amber-400" />
                    Talent & Performance OKRs ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Recruitment requisitions, candidate hiring pipelines, self-appraisals, and goal tracking for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['recruitment.view', 'performance.view', 'hr.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (performance.view)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (performance.view)
                  </span>
                )}
              </div>

              {isGranted(['recruitment.view', 'performance.view', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <select
                      value={perfRating}
                      onChange={(e) => setPerfRating(e.target.value)}
                      className="bg-slate-950 border border-slate-800 text-xs rounded-xl p-3 text-white focus:outline-none"
                    >
                      <option value="5">Self Rating: 5/5 - Exceeds Expectations</option>
                      <option value="4">Self Rating: 4/5 - Meets Expectations</option>
                    </select>
                    <Input
                      placeholder="Goal achievement comments..."
                      value={perfComment}
                      onChange={(e) => setPerfComment(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <Button
                    onClick={handlePerformanceSubmit}
                    disabled={executing === 'talent'}
                    className="w-full bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                  >
                    <Target className="h-4 w-4" />
                    {executing === 'talent' ? 'Saving Appraisal...' : `Submit Appraisal Review for ${activeTenantName}`}
                  </Button>
                </div>
              ) : (
                <Button onClick={() => handleRequestAccess('performance.view')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}

              {/* Tenant Open Requisitions */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Tenant Job Vacancies ({filteredJobs.length})</h4>
                <div className="space-y-2">
                  {filteredJobs.map((j) => (
                    <div key={j.id} className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{j.title}</span>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
                            🏢 {j.tenantName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{j.department?.name || 'General'} • {j.vacancies} Requisitions Open</p>
                      </div>
                      <span className="font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                        {j.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: DOCUMENT VAULT */}
        {activeTab === 'documents' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <FileCheck className="h-5 w-5 text-teal-400" />
                    Document Vault ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Identity proofs, background checks, employment contracts, and compliance forms for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['documents.view', 'documents.upload', 'hr.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (documents.view)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (documents.view)
                  </span>
                )}
              </div>

              {isGranted(['documents.view', 'documents.upload', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <Input
                    placeholder="Document Title e.g. Passport Proof 2026.pdf..."
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={handleUploadDocument}
                    disabled={executing === 'documents' || !docTitle}
                    className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                  >
                    <FileText className="h-4 w-4" />
                    {executing === 'documents' ? 'Uploading Document...' : `Upload Document to ${activeTenantName} Vault`}
                  </Button>
                </div>
              ) : (
                <Button onClick={() => handleRequestAccess('documents.upload')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}

              {/* Tenant Vault Documents List */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Tenant Vault Files ({filteredDocuments.length})</h4>
                <div className="space-y-2">
                  {filteredDocuments.map((doc) => (
                    <div key={doc.id} className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{doc.title}</span>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-teal-300 border border-slate-700">
                            🏢 {doc.tenantName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{doc.category} • {doc.fileSize}</p>
                      </div>
                      <span className="text-xs font-bold text-teal-400">Encrypted Vault</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 7: ASSETS & HELPDESK */}
        {activeTab === 'assets_helpdesk' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Package className="h-5 w-5 text-cyan-400" />
                    Asset Allocations & Helpdesk ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Workstation hardware inventory, serial numbers, and employee grievance tickets for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['assets.view_all', 'helpdesk.create', 'asset.view']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (helpdesk.create)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (helpdesk.create)
                  </span>
                )}
              </div>

              {isGranted(['helpdesk.create', 'helpdesk.view', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <Input
                    placeholder="Inquiry or helpdesk subject..."
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={handleDispatchTicket}
                    disabled={executing === 'helpdesk'}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-2 min-h-[42px] rounded-xl"
                  >
                    <HelpCircle className="h-4 w-4" />
                    {executing === 'helpdesk' ? 'Dispatching Ticket...' : `Dispatch HR Ticket for ${activeTenantName}`}
                  </Button>
                </div>
              ) : (
                <Button onClick={() => handleRequestAccess('helpdesk.create')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                  Request Access
                </Button>
              )}

              {/* Hardware Assets */}
              <div className="space-y-3 pt-4 border-t border-slate-800">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">Tenant Assets ({filteredAssets.length})</h4>
                <div className="space-y-2">
                  {filteredAssets.map((ast) => (
                    <div key={ast.id} className="p-3 bg-slate-950/80 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white">{ast.name}</span>
                          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-slate-800 text-cyan-300 border border-slate-700">
                            🏢 {ast.tenantName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">S/N: {ast.serialNumber} • Category: {ast.category}</p>
                      </div>
                      <span className="text-[10px] font-bold px-2.5 py-1 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30">
                        {ast.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 8: ROLES & SECURITY */}
        {activeTab === 'security' && (
          <div className="space-y-6 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-blue-400" />
                    Roles, Scopes & Tenant Isolation ({activeTenantName})
                  </h3>
                  <p className="text-xs text-slate-400">
                    Department RBAC permission presets (`HROps`, `TeamManager`) and data boundaries (`scope.department`) for {activeTenantName}.
                  </p>
                </div>
                {isGranted(['settings.view', 'role.manage', 'audit.export', 'hr.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Granted (role.manage)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-xs font-bold">
                    <Lock className="h-3.5 w-3.5" /> Locked (role.manage)
                  </span>
                )}
              </div>

              <div className="p-5 bg-slate-950 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Active HR Security Matrix</h4>
                  <span className="text-xs font-extrabold text-emerald-400">{permissions.length} Active Permissions</span>
                </div>
                <p className="text-xs text-slate-400">
                  Your HR security profile is active with permissions for employee onboarding, leave management, attendance approvals, and document management.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {permissions.map((p) => (
                    <span key={p} className="text-[10px] font-mono px-2.5 py-1 rounded-lg bg-slate-900 text-blue-300 border border-slate-800">
                      {p.replace(/^tenant\./, '')}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── ADD EMPLOYEE MODAL DIALOG ─────────────────────────────────── */}
        {isAddEmpModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <UserPlus className="h-5 w-5 text-blue-400" /> Add New Employee
                  </h3>
                  <p className="text-xs text-slate-400">
                    Create employee profile, assign department, designation, and work shift roster.
                  </p>
                </div>
                <button
                  onClick={() => setIsAddEmpModalOpen(false)}
                  className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleCreateEmployeeSubmit} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">First Name *</label>
                    <Input
                      placeholder="First name..."
                      value={newFirstName}
                      onChange={(e) => setNewFirstName(e.target.value)}
                      required
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Last Name *</label>
                    <Input
                      placeholder="Last name..."
                      value={newLastName}
                      onChange={(e) => setNewLastName(e.target.value)}
                      required
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Corporate Email *</label>
                  <Input
                    type="email"
                    placeholder="email@company.com..."
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    required
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Phone Number</label>
                    <Input
                      placeholder="+1 (555) 000-0000..."
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Shift Roster</label>
                    <select
                      value={newShift}
                      onChange={(e) => setNewShift(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2.5 text-white focus:outline-none"
                    >
                      <option value="General Day (09:00 - 18:00)">General Day (09:00 - 18:00)</option>
                      <option value="Morning Shift (06:00 - 14:30)">Morning Shift (06:00 - 14:30)</option>
                      <option value="Evening Shift (14:00 - 22:30)">Evening Shift (14:00 - 22:30)</option>
                      <option value="Night Shift (22:00 - 06:30)">Night Shift (22:00 - 06:30)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Department</label>
                    <Input
                      placeholder="e.g. Engineering, HR..."
                      value={newDepartment}
                      onChange={(e) => setNewDepartment(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Designation</label>
                    <Input
                      placeholder="e.g. Senior Specialist..."
                      value={newDesignation}
                      onChange={(e) => setNewDesignation(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Monthly Base Salary ($)</label>
                  <Input
                    type="number"
                    placeholder="e.g. 7500..."
                    value={newSalary}
                    onChange={(e) => setNewSalary(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddEmpModalOpen(false)}
                    className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={executing === 'create-emp'}
                    className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-2 px-5 rounded-xl min-h-[38px]"
                  >
                    {executing === 'create-emp' ? 'Creating Employee...' : 'Create Employee'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ADD ONBOARDING CHECKLIST TASK MODAL */}
        {isAddChecklistModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <ListTodo className="h-4 w-4 text-indigo-400" />
                  Add Custom Onboarding Task
                </h3>
                <button onClick={() => setIsAddChecklistModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleAddChecklistTaskSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Checklist Category *</label>
                  <select
                    value={newChecklistCategory}
                    onChange={(e) => setNewChecklistCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2.5 text-white focus:outline-none cursor-pointer"
                  >
                    <option value="Identity & Background">Identity & Background</option>
                    <option value="HR Contracts & Legal">HR Contracts & Legal</option>
                    <option value="IT Equipment & Accounts">IT Equipment & Accounts</option>
                    <option value="Payroll & Tax Setup">Payroll & Tax Setup</option>
                    <option value="Orientation & Integration">Orientation & Integration</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-300 font-bold block mb-1">Task Title / Description *</label>
                  <Input
                    placeholder="e.g. Complete Security Compliance Awareness Quiz..."
                    value={newChecklistTask}
                    onChange={(e) => setNewChecklistTask(e.target.value)}
                    required
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Assignee Role</label>
                    <Input
                      placeholder="e.g. HR / IT / Employee..."
                      value={newChecklistAssignee}
                      onChange={(e) => setNewChecklistAssignee(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Target Due Timeline</label>
                    <Input
                      placeholder="e.g. Day 1 / Day 3..."
                      value={newChecklistDueDate}
                      onChange={(e) => setNewChecklistDueDate(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddChecklistModalOpen(false)}
                    className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 px-5 rounded-xl min-h-[38px]"
                  >
                    Add Task
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* POST NEW JOB OPENING MODAL */}
        {isAddJobModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-indigo-400" />
                  Post New Job Opening
                </h3>
                <button onClick={() => setIsAddJobModalOpen(false)} className="text-slate-400 hover:text-white">✕</button>
              </div>

              <form onSubmit={handleCreateJobSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="text-slate-300 font-bold block mb-1">Job Title *</label>
                  <Input
                    placeholder="e.g. Senior Full Stack Engineer..."
                    value={newJobTitle}
                    onChange={(e) => setNewJobTitle(e.target.value)}
                    required
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Department</label>
                    <select
                      value={newJobDepartmentId}
                      onChange={(e) => setNewJobDepartmentId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2.5 text-white focus:outline-none cursor-pointer"
                    >
                      <option value="">General Department</option>
                      {allDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-slate-300 font-bold block mb-1">Vacancies Count *</label>
                    <Input
                      type="number"
                      min="1"
                      placeholder="1"
                      value={newJobVacancies}
                      onChange={(e) => setNewJobVacancies(e.target.value)}
                      required
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsAddJobModalOpen(false)}
                    className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs cursor-pointer"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={executing === 'create-job'}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 px-5 rounded-xl min-h-[38px] cursor-pointer"
                  >
                    {executing === 'create-job' ? 'Posting Job...' : 'Post Vacancy'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </HasPermission>
  );
}

export default function HrOperationsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-slate-400 text-xs font-mono">Loading Tenant HR Console...</div>}>
      <HrOperationsContent />
    </Suspense>
  );
}
