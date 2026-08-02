'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, ColumnDef } from '@/components/shared/DataTable';
import {
  CompanyApiService,
  LeaveRequest,
  Holiday,
  LeaveAllocation,
  Employee,
  Department,
} from '@/services/CompanyApiService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  Plus,
  UserCheck,
  Edit2,
  Trash2,
  X,
  Search,
  ShieldCheck,
  Building2,
  User,
  CheckSquare,
  Layers,
  Filter,
} from 'lucide-react';

export default function LeavePage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const { hasPermission } = usePermissions();

  // Active Tab: 'approvals' | 'allocations'
  const [activeTab, setActiveTab] = useState<'approvals' | 'allocations'>('approvals');

  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [allocations, setAllocations] = useState<LeaveAllocation[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Assign Leave Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignTargetMode, setAssignTargetMode] = useState<'EMPLOYEE' | 'DEPARTMENT'>('EMPLOYEE');
  const [selectedEmpId, setSelectedEmpId] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [leaveType, setLeaveType] = useState('Sick Leave'); // Default: Sick Leave
  const [allocatedDays, setAllocatedDays] = useState('10');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Edit Days Modal State
  const [editingAllocation, setEditingAllocation] = useState<LeaveAllocation | null>(null);
  const [editDaysValue, setEditDaysValue] = useState('');

  // Filter state for allocations
  const [allocationSearch, setAllocationSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setIsLoading(true);
    try {
      const [lvData, hData, allocData, empData, deptData] = await Promise.all([
        CompanyApiService.getLeaveRequests(),
        CompanyApiService.getHolidays(),
        CompanyApiService.getLeaveAllocations(),
        CompanyApiService.getEmployees(),
        CompanyApiService.getDepartments(),
      ]);
      setLeaveRequests(lvData);
      setHolidays(hData);
      setAllocations(allocData);
      setEmployees(empData);
      setDepartments(deptData);

      if (empData.length > 0 && !selectedEmpId) {
        setSelectedEmpId(empData[0].id);
      }
      if (deptData.length > 0 && !selectedDeptId) {
        setSelectedDeptId(deptData[0].id);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  const handleUpdateStatus = async (id: string, status: 'Approved' | 'Rejected') => {
    try {
      await CompanyApiService.updateLeaveStatus(id, status);
      addToast({ type: 'success', title: 'Leave Request Updated', message: `Request marked as ${status}.` });
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  const handleSaveAllocation = async (e: React.FormEvent) => {
    e.preventDefault();
    const days = parseInt(allocatedDays, 10);
    if (isNaN(days) || days < 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Allocated days must be 0 or greater.' });
      return;
    }

    if (assignTargetMode === 'EMPLOYEE' && !selectedEmpId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select an employee.' });
      return;
    }

    if (assignTargetMode === 'DEPARTMENT' && !selectedDeptId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a department.' });
      return;
    }

    setIsSubmitting(true);
    try {
      if (assignTargetMode === 'DEPARTMENT') {
        await CompanyApiService.setLeaveAllocation({
          departmentId: selectedDeptId,
          leaveType: leaveType.trim() || 'Sick Leave',
          allocatedDays: days,
        });

        const targetDept = departments.find((d) => d.id === selectedDeptId);
        addToast({
          type: 'success',
          title: 'Department Leaves Set',
          message: `Successfully set ${leaveType} (${days} days) for all employees in ${targetDept?.name || 'Department'}.`,
        });
      } else {
        await CompanyApiService.setLeaveAllocation({
          employeeId: selectedEmpId,
          leaveType: leaveType.trim() || 'Sick Leave',
          allocatedDays: days,
        });

        const targetEmp = employees.find((e) => e.id === selectedEmpId);
        addToast({
          type: 'success',
          title: 'Employee Leave Set',
          message: `Successfully set ${leaveType} (${days} days) for ${targetEmp ? `${targetEmp.firstName} ${targetEmp.lastName}` : 'Employee'}.`,
        });
      }

      setIsAssignModalOpen(false);
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.message || 'Could not assign leave.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateDays = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAllocation) return;

    const days = parseInt(editDaysValue, 10);
    if (isNaN(days) || days < 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Allocated days must be 0 or greater.' });
      return;
    }

    setIsSubmitting(true);
    try {
      await CompanyApiService.setLeaveAllocation({
        employeeId: editingAllocation.employeeId,
        leaveType: editingAllocation.leaveType,
        allocatedDays: days,
      });

      addToast({
        type: 'success',
        title: 'Allocation Updated',
        message: `Updated allowed days to ${days} for ${editingAllocation.leaveType}.`,
      });

      setEditingAllocation(null);
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.message || 'Could not update leave days.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteAllocation = async (id: string, empName: string, type: string) => {
    if (!confirm(`Are you sure you want to remove ${type} allocation for ${empName}?`)) return;

    try {
      await CompanyApiService.deleteLeaveAllocation(id);
      addToast({ type: 'info', title: 'Allocation Removed', message: `Deleted ${type} for ${empName}.` });
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message || 'Could not delete allocation.' });
    }
  };

  const handleOpenSetEmployeeLeaves = (req?: LeaveRequest) => {
    if (req?.employee) {
      const targetEmp = employees.find(
        (e) => (req.employee?.id && e.id === req.employee.id) || e.employeeId === req.employee?.employeeId
      );
      if (targetEmp) {
        setSelectedEmpId(targetEmp.id);
      }
    }
    setAssignTargetMode('EMPLOYEE');
    if (req?.leaveType) {
      setLeaveType(req.leaveType);
    } else {
      setLeaveType('Sick Leave');
    }
    setAllocatedDays('10');
    setIsAssignModalOpen(true);
  };

  const columns: ColumnDef<LeaveRequest>[] = [
    {
      key: 'employee',
      header: 'Employee Name',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs shrink-0">
            {row.employee?.firstName?.charAt(0)}{row.employee?.lastName?.charAt(0)}
          </div>
          <div>
            <p className="font-bold text-sm text-foreground">{row.employee?.firstName} {row.employee?.lastName}</p>
            <p className="text-[10px] font-mono text-muted-foreground">{row.employee?.employeeId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'leaveType',
      header: 'Leave Type',
      cell: (row) => (
        <Badge variant="secondary" className="text-[10px] font-bold">
          {row.leaveType}
        </Badge>
      ),
    },
    {
      key: 'duration',
      header: 'Dates & Days',
      cell: (row) => (
        <div className="text-xs">
          <p className="font-mono text-foreground">{row.startDate} to {row.endDate}</p>
          <p className="text-[10px] text-muted-foreground font-bold">{row.daysCount} Day(s)</p>
        </div>
      ),
    },
    {
      key: 'reason',
      header: 'Reason',
      cell: (row) => (
        <span className="text-xs text-muted-foreground line-clamp-1">{row.reason || '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      cell: (row) => (
        <Badge
          variant={row.status === 'Approved' ? 'success' : row.status === 'Pending' ? 'secondary' : 'destructive'}
          className="text-[10px] font-bold"
        >
          {row.status}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          {row.status === 'Pending' ? (
            <>
              <Button
                size="sm"
                onClick={() => handleUpdateStatus(row.id, 'Approved')}
                className="h-7 text-[10px] font-bold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5"
              >
                Approve
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleUpdateStatus(row.id, 'Rejected')}
                className="h-7 text-[10px] font-bold text-red-600 border-red-200 hover:bg-red-50 dark:hover:bg-red-950/30 px-2.5"
              >
                Reject
              </Button>
            </>
          ) : (
            <span className="text-[10px] text-muted-foreground font-semibold">Processed</span>
          )}
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenSetEmployeeLeaves(row)}
            className="h-7 text-[10px] font-bold border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 px-2.5 gap-1"
            title="Set employee leave quota"
          >
            <UserCheck className="h-3 w-3" />
            Set Employee Leaves
          </Button>
        </div>
      ),
    },
  ];

  // Deduplicate allocations by (employeeId + leaveType) so multiple records never appear
  const uniqueAllocationsMap = new Map<string, LeaveAllocation>();
  allocations.forEach((alloc) => {
    const empKey = alloc.employeeId || alloc.employee?.id || alloc.id;
    const leaveKey = (alloc.leaveType || '').toLowerCase().trim();
    const key = `${empKey}_${leaveKey}`;
    uniqueAllocationsMap.set(key, alloc);
  });
  const uniqueAllocations = Array.from(uniqueAllocationsMap.values());

  const filteredAllocations = uniqueAllocations.filter((a) => {
    const empName = a.employee ? `${a.employee.firstName} ${a.employee.lastName} ${a.employee.employeeId}` : '';
    const matchesSearch = !allocationSearch.trim() || empName.toLowerCase().includes(allocationSearch.toLowerCase()) || a.leaveType.toLowerCase().includes(allocationSearch.toLowerCase());
    
    const empDeptId = a.employee?.department?.id;
    const matchesDept = deptFilter === 'ALL' || empDeptId === deptFilter;

    return matchesSearch && matchesDept;
  });

  // Custom Leave Types state
  const [leaveTypesList, setLeaveTypesList] = useState<string[]>([
    'Sick Leave',
    'Casual Leave',
    'Earned Leave',
    'Maternity Leave',
    'Paternity Leave',
    'Unpaid Leave',
  ]);
  const [isAddTypeModalOpen, setIsAddTypeModalOpen] = useState(false);
  const [newLeaveTypeName, setNewLeaveTypeName] = useState('');

  const handleAddNewType = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newLeaveTypeName.trim();
    if (!trimmed) return;
    if (!leaveTypesList.includes(trimmed)) {
      setLeaveTypesList((prev) => [...prev, trimmed]);
    }
    setLeaveType(trimmed);
    setNewLeaveTypeName('');
    setIsAddTypeModalOpen(false);
    addToast({
      type: 'success',
      title: 'New Leave Type Created',
      message: `Added "${trimmed}" to available leave types.`,
    });
  };

  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.firstName} ${emp.lastName} ${emp.employeeId}`.toLowerCase();
    const matchesSearch = !allocationSearch.trim() || fullName.includes(allocationSearch.toLowerCase());
    const matchesDept = deptFilter === 'ALL' || emp.department?.id === deptFilter;
    return matchesSearch && matchesDept;
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leave Management & Employee Allocations"
        description="Review leave applications, configure Sick/Paid leave quotas per employee or department, and manage holiday schedules."
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsAddTypeModalOpen(true)}
              variant="outline"
              className="font-bold text-xs gap-1.5 border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950"
            >
              <Plus className="h-4 w-4 text-indigo-600" />
              New Leave Type
            </Button>
            <Button
              onClick={() => handleOpenSetEmployeeLeaves()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 shadow-xs"
            >
              <UserCheck className="h-4 w-4" />
              Set Employee Leaves
            </Button>
          </div>
        }
      />

      {/* Tabs Navigation Header */}
      <div className="flex items-center gap-3 border-b border-border pb-3">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
            activeTab === 'approvals'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
          }`}
        >
          <Calendar className="h-4 w-4" />
          <span>Admin Leave Approvals Queue ({leaveRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('allocations')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
            activeTab === 'allocations'
              ? 'bg-indigo-600 text-white shadow-xs'
              : 'bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          <span>Employee Leave Quotas & Allocations ({employees.length})</span>
        </button>
      </div>

      {/* TAB 1: Leave Requests & Approvals */}
      {activeTab === 'approvals' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Leave Requests Table */}
          <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-foreground">Admin Leave Approvals Queue</h3>
                <p className="text-[11px] text-muted-foreground">Review employee submissions and set employee leave quotas</p>
              </div>
              <Button
                size="sm"
                onClick={() => handleOpenSetEmployeeLeaves()}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 h-8"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Set Employee Leaves
              </Button>
            </div>
            <DataTable
              data={leaveRequests}
              columns={columns}
              searchKey="leaveType"
              searchPlaceholder="Filter leave requests..."
              pageSize={5}
              emptyStateTitle="No pending leave requests"
              emptyStateDescription="Employee leave submissions will appear here."
            />
          </div>

          {/* Company Holiday Calendar Widget */}
          <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-bold text-foreground">Holiday Calendar</h3>
              </div>
              <span className="text-[10px] font-bold text-muted-foreground uppercase font-mono">2026</span>
            </div>

            <div className="space-y-3">
              {holidays.map((h) => (
                <div key={h.id} className="p-3 bg-muted/40 rounded-xl border border-border flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-bold text-foreground">{h.title}</h4>
                    <p className="text-[10px] font-mono text-muted-foreground">{h.date}</p>
                  </div>
                  {h.isMandatory && (
                    <span className="text-[9px] font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded border border-indigo-200 dark:border-indigo-800">
                      Mandatory
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Employee Leave Quotas & Days Setter */}
      {activeTab === 'allocations' && (
        <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <div className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-base font-extrabold text-foreground">Employee Leave Quotas & Days Setter</h3>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Showing all company employees. Click &quot;Set Leaves&quot; on any employee to assign or modify leave quotas.
              </p>
            </div>

            {/* Controls Bar: Search, Department Filter, Set Leaves & + Add Type */}
            <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
              <div className="flex items-center gap-1.5 bg-muted/50 border border-border rounded-xl px-2.5 py-1 text-xs">
                <Filter className="h-3.5 w-3.5 text-muted-foreground" />
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="bg-transparent text-xs font-bold text-foreground focus:outline-none cursor-pointer"
                >
                  <option value="ALL">All Departments</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="relative w-full sm:w-52">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  value={allocationSearch}
                  onChange={(e) => setAllocationSearch(e.target.value)}
                  placeholder="Search by employee..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsAddTypeModalOpen(true)}
                className="h-9 font-bold text-xs gap-1 border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-indigo-950 shrink-0"
              >
                <Plus className="h-4 w-4 text-indigo-600" />
                New Leave Type
              </Button>

              <Button
                size="sm"
                onClick={() => {
                  setLeaveType('Sick Leave');
                  setAllocatedDays('10');
                  setIsAssignModalOpen(true);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs h-9 gap-1.5 shrink-0 shadow-xs"
              >
                <UserCheck className="h-3.5 w-3.5" />
                Set Employee Leaves
              </Button>
            </div>
          </div>

          {/* Employee Allocations Table - SHOWS ALL EMPLOYEES */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Employee Name & ID</th>
                  <th className="p-3.5">Department</th>
                  <th className="p-3.5">Allocated Leave Quotas</th>
                  <th className="p-3.5 text-right rounded-r-xl">Option / Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredEmployees.map((emp) => {
                  const empAllocations = uniqueAllocations.filter(
                    (a) => a.employeeId === emp.id || a.employee?.id === emp.id || a.employee?.employeeId === emp.employeeId
                  );
                  const deptName = emp.department?.name || 'Unassigned';

                  return (
                    <tr key={emp.id} className="hover:bg-muted/40 transition-colors">
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs border border-indigo-200 dark:border-indigo-800 shrink-0">
                            {emp.firstName?.charAt(0)}{emp.lastName?.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-foreground">{emp.firstName} {emp.lastName}</p>
                            <p className="text-[10px] font-mono text-muted-foreground">{emp.employeeId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <Badge variant="outline" className="text-[10px] font-semibold">
                          <Building2 className="h-3 w-3 mr-1 text-muted-foreground" />
                          {deptName}
                        </Badge>
                      </td>
                      <td className="p-3.5">
                        {empAllocations.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5 max-w-lg">
                            {empAllocations.map((alloc) => {
                              const isSick = alloc.leaveType.toLowerCase().includes('sick');
                              return (
                                <div
                                  key={alloc.id}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${
                                    isSick
                                      ? 'bg-rose-50 border-rose-200 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800'
                                      : 'bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800'
                                  }`}
                                >
                                  <span>{alloc.leaveType}:</span>
                                  <span className="font-mono text-indigo-600 dark:text-indigo-400">{alloc.allocatedDays}d</span>
                                  <span className="text-[9px] opacity-75">({alloc.usedDays || 0} used)</span>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingAllocation(alloc);
                                      setEditDaysValue(String(alloc.allocatedDays));
                                    }}
                                    className="ml-1 text-muted-foreground hover:text-foreground"
                                    title="Change Days"
                                  >
                                    <Edit2 className="h-3 w-3" />
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic bg-muted/40 px-2.5 py-1 rounded-md border border-dashed border-border inline-block">
                            No leave quota set yet
                          </span>
                        )}
                      </td>
                      <td className="p-3.5 text-right">
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedEmpId(emp.id);
                            setAssignTargetMode('EMPLOYEE');
                            setLeaveType(leaveTypesList[0] || 'Sick Leave');
                            setAllocatedDays('10');
                            setIsAssignModalOpen(true);
                          }}
                          className="h-8 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 gap-1.5 shadow-xs"
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          Set Leaves
                        </Button>
                      </td>
                    </tr>
                  );
                })}
                {filteredEmployees.length === 0 && (
                  <tr>
                    <td colSpan={4} className="p-8 text-center text-muted-foreground">
                      <p className="text-xs font-semibold">No employees matching current search or department filter.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Add New Leave Type (+ Button Modal) */}
      {isAddTypeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsAddTypeModalOpen(false)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400">
              <Plus className="h-5 w-5" />
              <h3 className="text-base font-extrabold text-foreground">Add New Leave Type</h3>
            </div>
            
            <p className="text-xs text-muted-foreground">
              Create a custom leave type (e.g. Sabbatical Leave, Study Leave, Remote Work Leave) to assign to employees.
            </p>

            <form onSubmit={handleAddNewType} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">Leave Type Name</label>
                <Input
                  type="text"
                  value={newLeaveTypeName}
                  onChange={(e) => setNewLeaveTypeName(e.target.value)}
                  placeholder="e.g. Study Leave, Work From Home..."
                  className="text-xs font-medium"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddTypeModalOpen(false)}
                  className="text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Leave Type
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Assign Leave (Per Employee or By Department) */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-5 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsAssignModalOpen(false)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center shrink-0">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-foreground">Set Employee Leaves</h3>
                <p className="text-xs text-muted-foreground">Assign leave quotas per employee or bulk by department</p>
              </div>
            </div>

            {/* Target Selection Switch */}
            <div className="grid grid-cols-2 gap-2 bg-muted/60 p-1 rounded-xl border border-border">
              <button
                type="button"
                onClick={() => setAssignTargetMode('EMPLOYEE')}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  assignTargetMode === 'EMPLOYEE'
                    ? 'bg-card text-foreground shadow-xs border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <User className="h-3.5 w-3.5 text-indigo-500" /> Per Employee
              </button>
              <button
                type="button"
                onClick={() => setAssignTargetMode('DEPARTMENT')}
                className={`py-1.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
                  assignTargetMode === 'DEPARTMENT'
                    ? 'bg-card text-foreground shadow-xs border border-border'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Building2 className="h-3.5 w-3.5 text-indigo-500" /> By Department
              </button>
            </div>

            <form onSubmit={handleSaveAllocation} className="space-y-4">
              {assignTargetMode === 'EMPLOYEE' ? (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Select Employee</label>
                  <select
                    value={selectedEmpId}
                    onChange={(e) => setSelectedEmpId(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} ({emp.employeeId})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="text-xs font-bold text-foreground block mb-1">Select Department (Bulk Assign)</label>
                  <select
                    value={selectedDeptId}
                    onChange={(e) => setSelectedDeptId(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    {departments.map((dept) => (
                      <option key={dept.id} value={dept.id}>
                        {dept.name} ({dept.code})
                      </option>
                    ))}
                  </select>
                  <p className="text-[10px] text-muted-foreground mt-1">
                    Will assign this leave quota to all employees in this department.
                  </p>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-bold text-foreground">Leave Type</label>
                  <button
                    type="button"
                    onClick={() => setIsAddTypeModalOpen(true)}
                    className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                  >
                    <Plus className="h-3 w-3" /> Add Type
                  </button>
                </div>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 mb-2"
                >
                  {leaveTypesList.map((lt) => (
                    <option key={lt} value={lt}>
                      {lt}
                    </option>
                  ))}
                </select>
                <Input
                  type="text"
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value)}
                  placeholder="Or custom type name..."
                  className="text-xs"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-foreground block mb-1">
                  Amount of Days (Leave Days Allowed)
                </label>
                <Input
                  type="number"
                  min="0"
                  max="365"
                  value={allocatedDays}
                  onChange={(e) => setAllocatedDays(e.target.value)}
                  placeholder="e.g. 10, 15, 20"
                  className="text-xs font-mono"
                  required
                />
                <p className="text-[10px] text-muted-foreground mt-1">
                  Total days employee gets for this leave type.
                </p>
              </div>

              <div className="pt-3 border-t border-border flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAssignModalOpen(false)}
                  className="text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                >
                  {isSubmitting ? 'Saving...' : assignTargetMode === 'DEPARTMENT' ? 'Assign to Department' : 'Assign to Employee'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Change Days (Edit Allocation) */}
      {editingAllocation && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-sm p-6 shadow-2xl space-y-4 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setEditingAllocation(null)}
              className="absolute right-4 top-4 text-muted-foreground hover:text-foreground p-1 rounded-lg"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
              <Edit2 className="h-5 w-5" />
              <h3 className="text-base font-extrabold text-foreground">Change Leave Days</h3>
            </div>
            
            <p className="text-xs text-muted-foreground">
              Modify total allowed days for <span className="font-bold text-foreground">{editingAllocation.employee ? `${editingAllocation.employee.firstName} ${editingAllocation.employee.lastName}` : 'Employee'}</span> ({editingAllocation.leaveType}).
            </p>

            <form onSubmit={handleUpdateDays} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-foreground block mb-1">New Total Allowed Days</label>
                <Input
                  type="number"
                  min="0"
                  max="365"
                  value={editDaysValue}
                  onChange={(e) => setEditDaysValue(e.target.value)}
                  className="text-xs font-mono"
                  required
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingAllocation(null)}
                  className="text-xs font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
                >
                  {isSubmitting ? 'Updating...' : 'Update Days'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
