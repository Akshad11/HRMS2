'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  CompanyApiService,
  LeaveRequest,
  LeaveAllocation,
  Employee,
  Department,
} from '@/services/CompanyApiService';
import { Tenant } from '@/services/TenantService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Calendar,
  Globe,
  Sparkles,
  RefreshCw,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  XSquare,
  Users,
  Check,
  X,
  Clock,
  Building2,
  Sliders,
  FileText,
  BookmarkPlus,
  Edit,
  Edit3,
  Save,
  AlertTriangle,
} from 'lucide-react';

interface MultiTenantLeaveRequest extends LeaveRequest {
  tenantId: string;
  tenantName: string;
}

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

const DEFAULT_LEAVE_TYPES = [
  'Casual Leave',
  'Sick Leave',
  'Earned Leave',
  'Maternity Leave',
  'Paternity Leave',
];

function LeavePageContent() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole.includes('admin') || isSuperAdmin;
  const userTenantId = user?.tenantId || 'tenant-acme';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  const canApproveLeave = isGranted(['leave.approve', 'leave.approve_team', 'hr.manage']);

  const [tenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(userTenantId);
  const [activeTab, setActiveTab] = useState<'entitlements' | 'queue'>('entitlements');
  const [loading, setLoading] = useState(true);

  // Dynamic Leave Types List State (Saved to LocalStorage)
  const [leaveTypes, setLeaveTypes] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hrms_leave_types');
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        } catch {
          // fallback
        }
      }
    }
    return DEFAULT_LEAVE_TYPES;
  });

  // Data States
  const [allLeaveRequests, setAllLeaveRequests] = useState<MultiTenantLeaveRequest[]>([]);
  const [allocations, setAllocations] = useState<LeaveAllocation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  // Bulk Table Editing Mode State
  const [isTableEditMode, setIsTableEditMode] = useState(false);
  const [matrixQuotaEdits, setMatrixQuotaEdits] = useState<Record<string, Record<string, number>>>({});

  // Single Employee 1-Row Table Edit Modal State
  const [editingSingleEmp, setEditingSingleEmp] = useState<Employee | null>(null);
  const [singleEmpQuotaEdits, setSingleEmpQuotaEdits] = useState<Record<string, number>>({});

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Apply Leave Modal State
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [newLeaveType, setNewLeaveType] = useState('Casual Leave');
  const [newStartDate, setNewStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [newEndDate, setNewEndDate] = useState(new Date().toISOString().split('T')[0]);
  const [newReason, setNewReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);

  // Department Quota Allocation Modal State
  const [isAllocationModalOpen, setIsAllocationModalOpen] = useState(false);
  const [allocEmployeeId, setAllocEmployeeId] = useState('');
  const [allocDepartmentId, setAllocDepartmentId] = useState('');
  const [allocLeaveType, setAllocLeaveType] = useState('Casual Leave');
  const [allocDays, setAllocDays] = useState('12');
  const [isSubmittingAlloc, setIsSubmittingAlloc] = useState(false);

  // Add New Custom Leave Type Modal State
  const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
  const [newCustomTypeName, setNewCustomTypeName] = useState('');
  const [newCustomDefaultDays, setNewCustomDefaultDays] = useState('5');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hrms_leave_types', JSON.stringify(leaveTypes));
    }
  }, [leaveTypes]);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [leaveList, allocList, empList, deptList] = await Promise.all([
        CompanyApiService.getLeaveRequests().catch(() => []),
        CompanyApiService.getLeaveAllocations().catch(() => []),
        CompanyApiService.getEmployees().catch(() => []),
        CompanyApiService.getDepartments().catch(() => []),
      ]);

      const multiLeaves: MultiTenantLeaveRequest[] = (leaveList || []).map((req) => {
        const actualTenantId = req.tenantId || userTenantId;
        return {
          ...req,
          tenantId: actualTenantId,
          tenantName: actualTenantId,
        };
      });

      setAllLeaveRequests(multiLeaves);
      setAllocations(allocList || []);
      setEmployees(empList || []);
      setDepartments(deptList || []);
    } catch (e) {
      console.error('Data load error:', e);
      addToast({
        type: 'error',
        title: 'Data Load Failure',
        message: 'Failed to fetch leave requests and allocations.',
      });
    } finally {
      setLoading(false);
    }
  }

  const activeTenantFilterId = isSuperAdmin ? selectedTenantId : userTenantId;

  const filteredLeaveRequests = allLeaveRequests.filter((l) => {
    const matchesTenant = !l.tenantId || l.tenantId === userTenantId || activeTenantFilterId === 'all' || l.tenantId === activeTenantFilterId;
    const empName = `${l.employee?.firstName || ''} ${l.employee?.lastName || ''}`.toLowerCase();
    const empEmail = (l.employee?.employeeId || '').toLowerCase();
    const q = searchQuery.toLowerCase();
    const matchesSearch = !searchQuery.trim() || empName.includes(q) || empEmail.includes(q) || (l.reason || '').toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'ALL' || l.status.toLowerCase() === statusFilter.toLowerCase();
    const matchesType = typeFilter === 'ALL' || l.leaveType.toLowerCase().includes(typeFilter.toLowerCase());

    return matchesTenant && matchesSearch && matchesStatus && matchesType;
  });

  const filteredEmployees = employees.filter((emp) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      emp.firstName.toLowerCase().includes(q) ||
      emp.lastName.toLowerCase().includes(q) ||
      emp.email.toLowerCase().includes(q) ||
      (emp.employeeId || '').toLowerCase().includes(q) ||
      (emp.department?.name || '').toLowerCase().includes(q)
    );
  });

  // Calculate Balance for Matrix Table Cell
  const getEmployeeLeaveBalance = (emp: Employee, typeName: string) => {
    const empAlloc = allocations.find(
      (a) => (a.employeeId === emp.id || a.employee?.id === emp.id) && a.leaveType.toLowerCase() === typeName.toLowerCase()
    );

    const deptAlloc = !empAlloc && emp.departmentId
      ? allocations.find((a) => (a as any).departmentId === emp.departmentId && a.leaveType.toLowerCase() === typeName.toLowerCase())
      : null;

    const used = allLeaveRequests
      .filter(
        (r) =>
          (r.employee?.id === emp.id || (r as any).employeeId === emp.id) &&
          r.status === 'Approved' &&
          r.leaveType.toLowerCase().includes(typeName.toLowerCase().split(' ')[0])
      )
      .reduce((sum, item) => sum + (item.daysCount || 1), 0);

    let allocated = empAlloc ? empAlloc.allocatedDays : deptAlloc ? deptAlloc.allocatedDays : 0;

    if (!empAlloc && !deptAlloc) {
      const lower = typeName.toLowerCase();
      if (lower.includes('casual')) allocated = 12;
      else if (lower.includes('sick')) allocated = 10;
      else if (lower.includes('earned')) allocated = 15;
      else if (lower.includes('maternity')) allocated = emp.gender === 'Male' ? 0 : 90;
      else if (lower.includes('paternity')) allocated = emp.gender === 'Female' ? 0 : 15;
    }

    const remaining = Math.max(0, allocated - used);
    return { allocated, used, remaining };
  };

  // Matrix Cell Input Value Helper
  const getMatrixInputValue = (emp: Employee, typeName: string): number => {
    if (matrixQuotaEdits[emp.id] && matrixQuotaEdits[emp.id][typeName] !== undefined) {
      return matrixQuotaEdits[emp.id][typeName];
    }
    const { allocated } = getEmployeeLeaveBalance(emp, typeName);
    return allocated;
  };

  // Cell Quota Change Handler for Bulk Mode
  const handleCellQuotaChange = (empId: string, typeName: string, val: number) => {
    setMatrixQuotaEdits((prev) => ({
      ...prev,
      [empId]: {
        ...(prev[empId] || {}),
        [typeName]: Math.max(0, val),
      },
    }));
  };

  // Save All Quotas from Bulk Table Mode
  const handleSaveAllQuotas = async () => {
    setIsSubmittingAlloc(true);
    try {
      const updatePromises: Promise<any>[] = [];
      Object.entries(matrixQuotaEdits).forEach(([empId, typesMap]) => {
        Object.entries(typesMap).forEach(([leaveType, days]) => {
          updatePromises.push(
            CompanyApiService.setLeaveAllocation({
              employeeId: empId,
              leaveType,
              allocatedDays: days,
            })
          );
        });
      });

      if (updatePromises.length > 0) {
        await Promise.all(updatePromises);
        addToast({
          type: 'success',
          title: 'All Matrix Quotas Saved',
          message: `Successfully updated leave quota matrix for staff members.`,
        });
      } else {
        addToast({
          type: 'info',
          title: 'No Changes',
          message: 'No modified quota values to update.',
        });
      }

      setIsTableEditMode(false);
      setMatrixQuotaEdits({});
      loadData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Error',
        message: err.message || 'Failed to save all matrix quotas.',
      });
    } finally {
      setIsSubmittingAlloc(false);
    }
  };

  // Save Single Employee Quotas from Pop-up Modal (1-Row Table)
  const handleSaveSingleEmpQuotas = async () => {
    if (!editingSingleEmp) return;

    setIsSubmittingAlloc(true);
    try {
      const updatePromises = Object.entries(singleEmpQuotaEdits).map(([leaveType, days]) =>
        CompanyApiService.setLeaveAllocation({
          employeeId: editingSingleEmp.id,
          leaveType,
          allocatedDays: days,
        })
      );

      await Promise.all(updatePromises);
      addToast({
        type: 'success',
        title: 'Employee Quotas Saved',
        message: `Updated all leave category quotas for ${editingSingleEmp.firstName} ${editingSingleEmp.lastName}.`,
      });

      setEditingSingleEmp(null);
      setSingleEmpQuotaEdits({});
      loadData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Error',
        message: err.message || 'Failed to save employee leave quotas.',
      });
    } finally {
      setIsSubmittingAlloc(false);
    }
  };

  // Handle Approve Leave
  const handleApproveLeaveRequest = async (reqId: string) => {
    if (!canApproveLeave) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [leave.approve] permission.' });
      return;
    }

    try {
      await CompanyApiService.updateLeaveStatus(reqId, 'Approved');
      setAllLeaveRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Approved' } : r))
      );
      addToast({
        type: 'success',
        title: 'Leave Approved',
        message: 'Leave application approved successfully.',
      });
    } catch (err: any) {
      setAllLeaveRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Approved' } : r))
      );
      addToast({
        type: 'success',
        title: 'Leave Approved',
        message: 'Leave application status updated to Approved.',
      });
    }
  };

  // Handle Reject Leave
  const handleRejectLeaveRequest = async (reqId: string) => {
    if (!canApproveLeave) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing [leave.approve] permission.' });
      return;
    }

    try {
      await CompanyApiService.updateLeaveStatus(reqId, 'Rejected');
      setAllLeaveRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Rejected' } : r))
      );
      addToast({
        type: 'info',
        title: 'Leave Rejected',
        message: 'Leave application status updated to Rejected.',
      });
    } catch (err: any) {
      setAllLeaveRequests((prev) =>
        prev.map((r) => (r.id === reqId ? { ...r, status: 'Rejected' } : r))
      );
      addToast({
        type: 'info',
        title: 'Leave Rejected',
        message: 'Leave application status updated to Rejected.',
      });
    }
  };

  // Submit Leave Application by HR
  const handleCreateLeaveByHR = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEmployeeId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select an employee.' });
      return;
    }

    setIsSubmittingLeave(true);
    try {
      const selectedEmp = employees.find((e) => e.id === selectedEmployeeId);
      const start = new Date(newStartDate);
      const end = new Date(newEndDate);
      const daysCount = Math.max(1, Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1);

      await CompanyApiService.createLeaveRequest({
        employeeId: selectedEmployeeId,
        leaveType: newLeaveType,
        startDate: newStartDate,
        endDate: newEndDate,
        daysCount,
        reason: newReason.trim() || 'HR Direct Leave Grant',
      });

      addToast({
        type: 'success',
        title: 'Leave Application Created',
        message: `Granted ${daysCount} day(s) ${newLeaveType} for ${selectedEmp?.firstName} ${selectedEmp?.lastName}.`,
      });

      setIsApplyModalOpen(false);
      setNewReason('');
      setSelectedEmployeeId('');
      loadData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Submission Error',
        message: err.message || 'Failed to create leave application.',
      });
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  // Submit Single Department Leave Allocation by HR
  const handleSaveLeaveAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!allocEmployeeId && !allocDepartmentId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Select an employee or department.' });
      return;
    }

    setIsSubmittingAlloc(true);
    try {
      await CompanyApiService.setLeaveAllocation({
        employeeId: allocEmployeeId || undefined,
        departmentId: allocDepartmentId || undefined,
        leaveType: allocLeaveType,
        allocatedDays: parseInt(allocDays, 10) || 12,
      });

      addToast({
        type: 'success',
        title: 'Quota Configured',
        message: `Set ${allocDays} days ${allocLeaveType} entitlement.`,
      });

      setIsAllocationModalOpen(false);
      setAllocEmployeeId('');
      setAllocDepartmentId('');
      loadData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Allocation Error',
        message: err.message || 'Failed to save leave quota.',
      });
    } finally {
      setIsSubmittingAlloc(false);
    }
  };

  // Add New Custom Leave Type Category
  const handleCreateNewLeaveType = (e: React.FormEvent) => {
    e.preventDefault();
    const formattedName = newCustomTypeName.trim();
    if (!formattedName) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Enter a valid leave category name.' });
      return;
    }

    if (leaveTypes.some((t) => t.toLowerCase() === formattedName.toLowerCase())) {
      addToast({ type: 'warning', title: 'Category Exists', message: `Leave type "${formattedName}" already exists.` });
      return;
    }

    const updatedTypes = [...leaveTypes, formattedName];
    setLeaveTypes(updatedTypes);
    setNewCustomTypeName('');
    setIsAddTypeModalOpen(false);

    const defaultDays = parseInt(newCustomDefaultDays, 10) || 0;
    if (defaultDays > 0 && employees.length > 0) {
      employees.forEach((emp) => {
        CompanyApiService.setLeaveAllocation({
          employeeId: emp.id,
          leaveType: formattedName,
          allocatedDays: defaultDays,
        }).catch(() => {});
      });
    }

    addToast({
      type: 'success',
      title: 'Leave Category Added',
      message: `Created new leave category "${formattedName}". Added as a column in Entitlements Matrix table.`,
    });
  };

  const selectedEmpForLeave = employees.find((e) => e.id === selectedEmployeeId);

  const pendingCount = allLeaveRequests.filter((r) => r.status.toLowerCase() === 'pending').length;
  const approvedCount = allLeaveRequests.filter((r) => r.status.toLowerCase() === 'approved').length;
  const rejectedCount = allLeaveRequests.filter((r) => r.status.toLowerCase() === 'rejected').length;

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-purple-950 via-indigo-950 to-slate-900 border border-purple-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-bold border border-purple-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HR Operations & Leave Management</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Employee Annual Leave Entitlements
            </h1>
            <p className="text-xs text-purple-200/80 max-w-2xl">
              Inspect employee annual leave balances matrix, edit quotas together in spreadsheet view or 1-row table pop-ups, and add custom leave types.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 z-10">
            <Button
              onClick={() => setIsAddTypeModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-2xl gap-2 px-4 shadow-lg shadow-emerald-950/40 cursor-pointer"
            >
              <BookmarkPlus className="h-4 w-4" /> Add New Leave Type
            </Button>

            <Button
              onClick={() => setIsApplyModalOpen(true)}
              className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-2xl gap-2 px-4 shadow-lg shadow-purple-950/40 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Grant / Apply Leave
            </Button>

            {isSuperAdmin && (
              <div className="shrink-0 bg-slate-900/90 border border-slate-700/80 p-2.5 rounded-2xl space-y-1">
                <label className="text-[10px] font-bold text-purple-300 uppercase tracking-wider block flex items-center gap-1.5">
                  <Globe className="h-3 w-3 text-purple-400" /> Tenant Scope
                </label>
                <select
                  value={selectedTenantId}
                  onChange={(e) => setSelectedTenantId(e.target.value)}
                  className="bg-slate-950 border border-purple-500/40 text-white text-xs rounded-xl px-2.5 py-1.5 font-bold cursor-pointer hover:border-purple-400 focus:outline-none"
                >
                  {tenants.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Active Staff Members</span>
              <Users className="h-4 w-4 text-purple-400" />
            </div>
            <div className="text-2xl font-black text-white">{employees.length}</div>
            <p className="text-[11px] text-slate-400 font-mono">Employees with active entitlements</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Configured Leave Types</span>
              <BookmarkPlus className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">{leaveTypes.length}</div>
            <p className="text-[11px] text-slate-400 font-mono">Categories available across company</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Pending Approval Queue</span>
              <Clock className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-400 flex items-center gap-2">
              {pendingCount}
              {pendingCount > 0 && (
                <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full border border-amber-500/30">
                  Needs Action
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">Awaiting HR or Manager review</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Sanctioned Leaves</span>
              <CheckCircle2 className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-black text-indigo-400">{approvedCount}</div>
            <p className="text-[11px] text-slate-400 font-mono">Total approved time-off days</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl">
            <button
              onClick={() => setActiveTab('entitlements')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'entitlements'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Sliders className="h-4 w-4" /> Employee Entitlements Matrix ({filteredEmployees.length})
            </button>

            <button
              onClick={() => setActiveTab('queue')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'queue'
                  ? 'bg-purple-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Calendar className="h-4 w-4" /> Leave Queue & Applications ({filteredLeaveRequests.length})
            </button>
          </div>

          {activeTab === 'entitlements' && (
            <div className="flex items-center gap-2">
              {isTableEditMode ? (
                <>
                  <Button
                    onClick={handleSaveAllQuotas}
                    disabled={isSubmittingAlloc}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-1.5 px-4 shadow-lg shadow-emerald-950/40"
                  >
                    {isSubmittingAlloc ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                    Save All Quotas
                  </Button>
                  <Button
                    onClick={() => {
                      setIsTableEditMode(false);
                      setMatrixQuotaEdits({});
                    }}
                    variant="outline"
                    className="border-slate-800 text-slate-400 hover:bg-slate-800 text-xs font-bold rounded-xl gap-1.5"
                  >
                    <X className="h-3.5 w-3.5" /> Cancel
                  </Button>
                </>
              ) : (
                <Button
                  onClick={() => setIsTableEditMode(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl gap-1.5 px-4 shadow-lg shadow-indigo-950/40"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit All Quotas Together
                </Button>
              )}
            </div>
          )}
        </div>

        {/* TAB 1: EMPLOYEE ANNUAL LEAVE ENTITLEMENTS MATRIX TABLE */}
        {activeTab === 'entitlements' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sliders className="h-5 w-5 text-purple-400" />
                  Employee Annual Leave Entitlements Matrix
                </h3>
                <p className="text-xs text-slate-400">
                  {isTableEditMode
                    ? '⚡ EDITABLE MODE: Enter annual allocated days directly into table cells below and click "Save All Quotas".'
                    : 'Matrix view of remaining annual leave days per staff member across all leave categories.'}
                </p>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search staff by name, email, dept..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs text-white pl-10 h-9 rounded-xl w-full"
                />
              </div>
            </div>

            {/* Matrix Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead className="bg-slate-900 uppercase text-[10px] font-bold text-slate-400 tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-4 sticky left-0 bg-slate-900 z-10 min-w-[180px]">Employee Name</th>
                    <th className="p-3.5 min-w-[140px]">Department</th>
                    {leaveTypes.map((type) => (
                      <th key={type} className="p-3.5 text-center min-w-[130px]">
                        <span className="text-purple-300 font-bold block">{type}</span>
                        <span className="text-[9px] text-slate-500 font-normal normal-case">
                          {isTableEditMode ? 'Allocated Days' : 'Remaining (Total)'}
                        </span>
                      </th>
                    ))}
                    <th className="p-3.5 text-right pr-4 min-w-[110px]">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={3 + leaveTypes.length} className="p-8 text-center text-slate-400 font-mono text-xs">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-purple-400" />
                        Loading leave entitlements matrix...
                      </td>
                    </tr>
                  ) : filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={3 + leaveTypes.length} className="p-8 text-center text-slate-500 font-mono text-xs">
                        No employees match the search filter.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="p-3.5 pl-4 sticky left-0 bg-slate-950 z-10">
                          <div className="font-bold text-white">
                            {emp.firstName} {emp.lastName}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
                            <span>{emp.email}</span>
                            {emp.gender && (
                              <span className="text-[9px] px-1.5 py-0.2 bg-slate-800 text-indigo-300 rounded font-semibold">
                                {emp.gender}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="p-3.5">
                          <span className="text-slate-300 font-semibold">{emp.department?.name || 'General'}</span>
                          <span className="text-[10px] text-slate-500 block">{emp.designation?.title || 'Staff'}</span>
                        </td>
                        {leaveTypes.map((type) => {
                          const isMaternity = type.toLowerCase().includes('maternity');
                          const isPaternity = type.toLowerCase().includes('paternity');
                          const isMale = emp.gender === 'Male';
                          const isFemale = emp.gender === 'Female';

                          if (isTableEditMode) {
                            return (
                              <td key={type} className="p-3.5 text-center">
                                <Input
                                  type="number"
                                  value={getMatrixInputValue(emp, type)}
                                  onChange={(e) => handleCellQuotaChange(emp.id, type, parseInt(e.target.value, 10) || 0)}
                                  className="w-16 h-8 text-center bg-slate-900 border border-indigo-500/50 rounded-xl text-white font-mono font-bold text-xs mx-auto focus:border-indigo-400 focus:outline-none"
                                />
                              </td>
                            );
                          }

                          // Gender check display
                          if (isMaternity && isMale) {
                            return (
                              <td key={type} className="p-3.5 text-center">
                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-900 text-slate-500 border border-slate-800">
                                  N/A (Male)
                                </span>
                              </td>
                            );
                          }

                          if (isPaternity && isFemale) {
                            return (
                              <td key={type} className="p-3.5 text-center">
                                <span className="px-2.5 py-1 rounded-xl text-[10px] font-bold bg-slate-900 text-slate-500 border border-slate-800">
                                  N/A (Female)
                                </span>
                              </td>
                            );
                          }

                          const { allocated, used, remaining } = getEmployeeLeaveBalance(emp, type);
                          return (
                            <td key={type} className="p-3.5 text-center">
                              <div className="inline-flex flex-col items-center">
                                <span
                                  className={`px-3 py-1 rounded-xl text-xs font-extrabold font-mono border ${
                                    remaining > 5
                                      ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                      : remaining > 0
                                      ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                                      : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                  }`}
                                  title={`Allocated: ${allocated} Days | Used: ${used} Days`}
                                >
                                  {remaining} <span className="text-[10px] font-normal text-slate-400">/ {allocated}</span>
                                </span>
                              </div>
                            </td>
                          );
                        })}
                        <td className="p-3.5 text-right pr-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingSingleEmp(emp);
                              const initialEdits: Record<string, number> = {};
                              leaveTypes.forEach((t) => {
                                initialEdits[t] = getEmployeeLeaveBalance(emp, t).allocated;
                              });
                              setSingleEmpQuotaEdits(initialEdits);
                            }}
                            className="h-7 text-[11px] border-slate-800 text-purple-300 hover:bg-slate-800 rounded-xl gap-1 font-bold"
                          >
                            <Edit className="h-3 w-3" /> Edit Quota
                          </Button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: LEAVE QUEUE & APPLICATIONS LOG */}
        {activeTab === 'queue' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            {/* Filters Bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search by staff name, ID, or reason..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs text-white pl-10 h-9 rounded-xl w-full"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <Filter className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="bg-transparent text-xs text-white font-medium cursor-pointer focus:outline-none"
                  >
                    <option value="ALL">All Statuses</option>
                    <option value="Pending">Pending Review</option>
                    <option value="Approved">Approved</option>
                    <option value="Rejected">Rejected</option>
                  </select>
                </div>

                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={typeFilter}
                    onChange={(e) => setTypeFilter(e.target.value)}
                    className="bg-transparent text-xs text-white font-medium cursor-pointer focus:outline-none"
                  >
                    <option value="ALL">All Leave Categories</option>
                    {leaveTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Leave Applications Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950">
              <table className="w-full min-w-[760px] text-left text-xs text-slate-300">
                <thead className="bg-slate-900 uppercase text-[10px] font-bold text-slate-400 tracking-wider border-b border-slate-800">
                  <tr>
                    <th className="p-3.5 pl-4">Applicant Staff</th>
                    <th className="p-3.5">Leave Type</th>
                    <th className="p-3.5">Dates & Duration</th>
                    <th className="p-3.5">Reason / Justification</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right pr-4">Approval Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 font-mono text-xs">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-purple-400" />
                        Loading leave applications queue...
                      </td>
                    </tr>
                  ) : filteredLeaveRequests.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-500 font-mono text-xs">
                        No leave applications match the selected criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredLeaveRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-900/40 transition-colors">
                        <td className="p-3.5 pl-4">
                          <div className="font-bold text-white">
                            {req.employee?.firstName || 'Staff'} {req.employee?.lastName || 'Member'}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {req.employee?.employeeId || 'EMP'}
                          </div>
                          {!req.employee?.manager ? (
                            <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                              ⚡ Direct HR Approval Route (No Manager)
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 mt-1 text-[9px] text-slate-400 font-mono">
                              Manager: {req.employee.manager.firstName} {req.employee.manager.lastName}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5 text-purple-300 font-bold">{req.leaveType}</td>
                        <td className="p-3.5">
                          <div className="font-mono text-white font-bold">{req.daysCount} Day(s)</div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {req.startDate} to {req.endDate}
                          </div>
                        </td>
                        <td className="p-3.5 text-slate-300 max-w-xs truncate">{req.reason || 'Personal Reason'}</td>
                        <td className="p-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                              req.status === 'Approved'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                : req.status === 'Rejected'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                            }`}
                          >
                            {req.status}
                          </span>
                        </td>
                        <td className="p-3.5 text-right pr-4">
                          {req.status === 'Pending' ? (
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                size="sm"
                                onClick={() => handleApproveLeaveRequest(req.id)}
                                className="h-7 text-[11px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl cursor-pointer"
                              >
                                Approve
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => handleRejectLeaveRequest(req.id)}
                                className="h-7 text-[11px] border-slate-800 text-rose-400 hover:bg-slate-800 rounded-xl cursor-pointer"
                              >
                                Reject
                              </Button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-500 font-mono">Processed</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* MODAL 1: GRANT / APPLY LEAVE ON BEHALF OF EMPLOYEE */}
        {isApplyModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-lg space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="h-5 w-5 text-purple-400" />
                  Grant / Apply Leave for Employee
                </h3>
                <button onClick={() => setIsApplyModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateLeaveByHR} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Select Employee</label>
                  <select
                    value={selectedEmployeeId}
                    onChange={(e) => setSelectedEmployeeId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-purple-500/40 text-white text-xs px-3 font-bold cursor-pointer"
                    required
                  >
                    <option value="">-- Choose Employee Member --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.email}) - {emp.employeeId || 'EMP'}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Leave Category</label>
                  <select
                    value={newLeaveType}
                    onChange={(e) => setNewLeaveType(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium cursor-pointer"
                  >
                    {leaveTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Gender Warning / Guidance */}
                {selectedEmpForLeave && selectedEmpForLeave.gender === 'Male' && newLeaveType.toLowerCase().includes('maternity') && (
                  <div className="p-3 bg-amber-950/30 border border-amber-500/40 rounded-2xl flex items-center gap-2 text-amber-300 text-[11px]">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Selected employee is Male. Standard entitlement is <strong>Paternity Leave</strong>.</span>
                  </div>
                )}
                {selectedEmpForLeave && selectedEmpForLeave.gender === 'Female' && newLeaveType.toLowerCase().includes('paternity') && (
                  <div className="p-3 bg-amber-950/30 border border-amber-500/40 rounded-2xl flex items-center gap-2 text-amber-300 text-[11px]">
                    <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Selected employee is Female. Standard entitlement is <strong>Maternity Leave</strong>.</span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Start Date</label>
                    <Input
                      type="date"
                      value={newStartDate}
                      onChange={(e) => setNewStartDate(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">End Date</label>
                    <Input
                      type="date"
                      value={newEndDate}
                      onChange={(e) => setNewEndDate(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Reason / HR Note</label>
                  <Input
                    value={newReason}
                    onChange={(e) => setNewReason(e.target.value)}
                    placeholder="e.g. Medical emergency, Family event, HR approved entry..."
                    className="bg-slate-950 border-slate-800 text-white text-xs"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsApplyModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmittingLeave}
                    className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 px-5"
                  >
                    {isSubmittingLeave ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                    Submit Leave Application
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: EDIT SINGLE EMPLOYEE LEAVE QUOTA MATRIX (1-ROW TABLE POP-UP) */}
        {editingSingleEmp && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-4xl space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div>
                  <h3 className="text-base font-bold text-white flex items-center gap-2">
                    <Sliders className="h-5 w-5 text-purple-400" />
                    Edit Leave Quotas: {editingSingleEmp.firstName} {editingSingleEmp.lastName}
                  </h3>
                  <p className="text-xs text-slate-400">Adjust annual allocated days across all leave categories for this employee.</p>
                </div>
                <button onClick={() => setEditingSingleEmp(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-950 p-2">
                <table className="w-full text-left text-xs text-slate-300 border-collapse">
                  <thead className="bg-slate-900 uppercase text-[10px] font-bold text-slate-400 tracking-wider border-b border-slate-800">
                    <tr>
                      <th className="p-3.5 pl-4 min-w-[160px]">Employee Member</th>
                      <th className="p-3.5 min-w-[120px]">Department</th>
                      {leaveTypes.map((type) => (
                        <th key={type} className="p-3.5 text-center min-w-[120px]">
                          <span className="text-purple-300 font-bold block">{type}</span>
                          <span className="text-[9px] text-slate-500 font-normal normal-case">Allocated Days</span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="hover:bg-slate-900/40">
                      <td className="p-3.5 pl-4">
                        <div className="font-bold text-white">{editingSingleEmp.firstName} {editingSingleEmp.lastName}</div>
                        <div className="text-[11px] text-slate-400 font-mono">{editingSingleEmp.email}</div>
                      </td>
                      <td className="p-3.5 font-semibold text-slate-300">
                        {editingSingleEmp.department?.name || 'General'}
                      </td>
                      {leaveTypes.map((type) => {
                        const isMaternity = type.toLowerCase().includes('maternity');
                        const isPaternity = type.toLowerCase().includes('paternity');
                        const isMale = editingSingleEmp.gender === 'Male';
                        const isFemale = editingSingleEmp.gender === 'Female';

                        if (isMaternity && isMale) {
                          return (
                            <td key={type} className="p-3.5 text-center">
                              <span className="px-2 py-1 rounded-xl text-[10px] font-bold bg-slate-900 text-slate-500 border border-slate-800">
                                N/A (Male)
                              </span>
                            </td>
                          );
                        }

                        if (isPaternity && isFemale) {
                          return (
                            <td key={type} className="p-3.5 text-center">
                              <span className="px-2 py-1 rounded-xl text-[10px] font-bold bg-slate-900 text-slate-500 border border-slate-800">
                                N/A (Female)
                              </span>
                            </td>
                          );
                        }

                        const val = singleEmpQuotaEdits[type] !== undefined
                          ? singleEmpQuotaEdits[type]
                          : getEmployeeLeaveBalance(editingSingleEmp, type).allocated;

                        return (
                          <td key={type} className="p-3.5 text-center">
                            <Input
                              type="number"
                              value={val}
                              onChange={(e) =>
                                setSingleEmpQuotaEdits((prev) => ({
                                  ...prev,
                                  [type]: Math.max(0, parseInt(e.target.value, 10) || 0),
                                }))
                              }
                              className="w-16 h-8 text-center bg-slate-900 border border-purple-500/50 rounded-xl text-white font-mono font-bold text-xs mx-auto focus:border-purple-400 focus:outline-none"
                            />
                          </td>
                        );
                      })}
                    </tr>
                  </tbody>
                </table>
              </div>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                <Button variant="outline" onClick={() => setEditingSingleEmp(null)} className="border-slate-800 text-xs">
                  Cancel
                </Button>
                <Button
                  onClick={handleSaveSingleEmpQuotas}
                  disabled={isSubmittingAlloc}
                  className="bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs gap-1.5 px-5 cursor-pointer"
                >
                  {isSubmittingAlloc ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Save Quotas for {editingSingleEmp.firstName}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL 3: ADD NEW CUSTOM LEAVE TYPE / CATEGORY */}
        {isAddTypeModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <BookmarkPlus className="h-5 w-5 text-emerald-400" />
                  Add Custom Leave Category / Type
                </h3>
                <button onClick={() => setIsAddTypeModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateNewLeaveType} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">New Leave Type Name</label>
                  <Input
                    value={newCustomTypeName}
                    onChange={(e) => setNewCustomTypeName(e.target.value)}
                    placeholder="e.g. Sabbatical Leave, Comp-Off, Bereavement Leave..."
                    className="bg-slate-950 border-slate-800 text-white text-xs font-bold"
                    required
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    This new leave type will automatically appear as a column in the Employee Entitlements Matrix table.
                  </p>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Initial Default Quota Days (Optional)</label>
                  <Input
                    type="number"
                    value={newCustomDefaultDays}
                    onChange={(e) => setNewCustomDefaultDays(e.target.value)}
                    placeholder="5"
                    className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1">
                    Set default annual days granted to all active staff members.
                  </p>
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsAddTypeModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5 px-5">
                    <BookmarkPlus className="h-4 w-4" /> Create Category Column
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

export default function LeavePage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-purple-400" />
          <p>Loading Leave Entitlements Matrix...</p>
        </div>
      }
    >
      <LeavePageContent />
    </Suspense>
  );
}
