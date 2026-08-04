'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Shift, Employee, Department } from '@/services/CompanyApiService';
import { Tenant } from '@/services/TenantService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Clock,
  Globe,
  Sparkles,
  RefreshCw,
  Users,
  Plus,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Trash2,
  UserCheck,
  Building2,
  CalendarDays,
  Layers,
  BarChart3,
  CheckSquare,
  Square,
  Sun,
  Moon,
  Coffee,
  X,
  Sliders,
  Check,
} from 'lucide-react';

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' },
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

function AttendanceContent() {
  const addToast = useNotificationStore((state) => state.addToast);
  const user = useUserStore((state) => state.user);
  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const userTenantId = user?.tenantId || 'tenant-acme';

  const [tenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(isSuperAdmin ? 'all' : userTenantId);
  const [activeTab, setActiveTab] = useState<'roster' | 'creator' | 'analytics'>('roster');

  // Data States
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filter States
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');

  // Selection & Bulk Shift State
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkShiftId, setBulkShiftId] = useState<string>('');

  // Single Employee Shift Modal State
  const [assignModalEmp, setAssignModalEmp] = useState<Employee | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<string>('');

  // Shift Creator Form State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newShiftName, setNewShiftName] = useState('');
  const [newStartTime, setNewStartTime] = useState('09:00');
  const [newEndTime, setNewEndTime] = useState('18:00');
  const [newBreakDuration, setNewBreakDuration] = useState('60');
  const [isCreatingShift, setIsCreatingShift] = useState(false);

  useEffect(() => {
    loadAllData();
  }, []);

  async function loadAllData() {
    setIsLoading(true);
    try {
      const [shiftList, empList, deptList] = await Promise.all([
        CompanyApiService.getShifts(),
        CompanyApiService.getEmployees(),
        CompanyApiService.getDepartments(),
      ]);
      setShifts(shiftList || []);
      setEmployees(empList || []);
      setDepartments(deptList || []);
    } catch (err: any) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Data Load Error',
        message: 'Failed to fetch shifts and employee roster data.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Single Employee Shift Save
  const handleSaveEmployeeShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalEmp) return;

    try {
      await CompanyApiService.assignEmployeeShift(assignModalEmp.id, selectedShiftId || null);
      addToast({
        type: 'success',
        title: 'Shift Updated',
        message: `Assigned shift schedule for ${assignModalEmp.firstName} ${assignModalEmp.lastName}.`,
      });
      setAssignModalEmp(null);
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Failed to assign shift.',
      });
    }
  };

  // Bulk Shift Save
  const handleSaveBulkShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEmpIds.length === 0) return;

    try {
      await CompanyApiService.bulkAssignShift(selectedEmpIds, bulkShiftId || null);
      addToast({
        type: 'success',
        title: 'Bulk Roster Updated',
        message: `Assigned shift schedule to ${selectedEmpIds.length} employee(s).`,
      });
      setIsBulkModalOpen(false);
      setSelectedEmpIds([]);
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Bulk Assignment Failed',
        message: err.message || 'Failed to assign shifts to selected employees.',
      });
    }
  };

  // Create New Shift
  const handleCreateShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShiftName || !newStartTime || !newEndTime) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Shift Name, Start Time, and End Time are required.',
      });
      return;
    }

    setIsCreatingShift(true);
    try {
      await CompanyApiService.createShift({
        name: newShiftName,
        startTime: newStartTime,
        endTime: newEndTime,
        breakDuration: parseInt(newBreakDuration, 10) || 60,
      });
      addToast({
        type: 'success',
        title: 'Shift Created',
        message: `Shift template "${newShiftName}" created successfully.`,
      });
      setNewShiftName('');
      setNewStartTime('09:00');
      setNewEndTime('18:00');
      setNewBreakDuration('60');
      setIsCreateModalOpen(false);
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Shift Creation Failed',
        message: err.message || 'Failed to create shift pattern.',
      });
    } finally {
      setIsCreatingShift(false);
    }
  };

  // Delete Shift
  const handleDeleteShift = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete shift "${name}"? Employees assigned will be set to flexible.`)) return;

    try {
      await CompanyApiService.deleteShift(id);
      addToast({
        type: 'info',
        title: 'Shift Removed',
        message: `Shift pattern "${name}" was deleted.`,
      });
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Deletion Failed',
        message: err.message || 'Failed to delete shift pattern.',
      });
    }
  };

  // Select/Deselect All Checkbox
  const filteredEmployees = employees.filter((emp) => {
    const matchesSearch =
      `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(searchQuery.toLowerCase()) ||
      emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (emp.employeeId || '').toLowerCase().includes(searchQuery.toLowerCase());

    const matchesDept = deptFilter === 'ALL' || emp.departmentId === deptFilter;
    const matchesShift =
      shiftFilter === 'ALL'
        ? true
        : shiftFilter === 'UNASSIGNED'
        ? !emp.shiftId
        : emp.shiftId === shiftFilter;

    return matchesSearch && matchesDept && matchesShift;
  });

  const handleSelectAllToggle = () => {
    if (selectedEmpIds.length === filteredEmployees.length) {
      setSelectedEmpIds([]);
    } else {
      setSelectedEmpIds(filteredEmployees.map((e) => e.id));
    }
  };

  const handleToggleSelectEmployee = (id: string) => {
    setSelectedEmpIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  // Shift Helper Badges
  const getShiftBadge = (shift?: { name: string; startTime: string; endTime: string }) => {
    if (!shift) {
      return (
        <Badge variant="outline" className="border-slate-800 text-slate-400 bg-slate-950/60 font-mono text-[11px]">
          Flexible / Standard
        </Badge>
      );
    }
    const isNight = parseInt(shift.startTime.split(':')[0], 10) >= 18 || parseInt(shift.startTime.split(':')[0], 10) < 6;
    return (
      <Badge
        className={`font-semibold text-[11px] gap-1 px-2.5 py-0.5 border ${
          isNight
            ? 'bg-purple-950/40 text-purple-300 border-purple-800/40'
            : 'bg-indigo-950/40 text-indigo-300 border-indigo-800/40'
        }`}
      >
        {isNight ? <Moon className="h-3 w-3 text-purple-400" /> : <Sun className="h-3 w-3 text-amber-400" />}
        {shift.name} ({shift.startTime} - {shift.endTime})
      </Badge>
    );
  };

  const totalAssigned = employees.filter((e) => e.shiftId).length;
  const totalUnassigned = employees.length - totalAssigned;

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HR Operations & Roster Scheduling</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Time & Attendance Roster
            </h1>
            <p className="text-xs text-indigo-200/80 max-w-2xl">
              Configure shift patterns, assign work schedules, manage rosters, and inspect real-time staff shift availability.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 z-10">
            <Button
              onClick={() => setIsCreateModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-2xl gap-2 px-4 shadow-lg shadow-indigo-950/40 cursor-pointer"
            >
              <Plus className="h-4 w-4" /> Create Shift Pattern
            </Button>

            {isSuperAdmin && (
              <div className="shrink-0 bg-slate-900/90 border border-slate-700/80 p-2.5 rounded-2xl space-y-1">
                <label className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block flex items-center gap-1.5">
                  <Globe className="h-3 w-3 text-indigo-400" /> Tenant Scope
                </label>
                <select
                  value={selectedTenantId}
                  onChange={(e) => setSelectedTenantId(e.target.value)}
                  className="bg-slate-950 border border-indigo-500/40 text-white text-xs rounded-xl px-2.5 py-1.5 font-bold cursor-pointer hover:border-indigo-400 focus:outline-none"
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
              <span className="text-xs font-bold">Total Staff Roster</span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-black text-white">{employees.length}</div>
            <p className="text-[11px] text-slate-400 font-mono">Active employees in directory</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Configured Shifts</span>
              <Clock className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">{shifts.length}</div>
            <p className="text-[11px] text-slate-400 font-mono">Work shift templates defined</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Assigned to Shift</span>
              <UserCheck className="h-4 w-4 text-blue-400" />
            </div>
            <div className="text-2xl font-black text-blue-400">{totalAssigned}</div>
            <p className="text-[11px] text-slate-400 font-mono">Employees on fixed shift roster</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Unassigned / Flexible</span>
              <AlertCircle className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-400">{totalUnassigned}</div>
            <p className="text-[11px] text-slate-400 font-mono">Standard 9-6 default schedule</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl">
            <button
              onClick={() => setActiveTab('roster')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'roster'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <CalendarDays className="h-4 w-4" /> Staff Roster & Shift Assignments ({filteredEmployees.length})
            </button>

            <button
              onClick={() => setActiveTab('creator')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'creator'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Clock className="h-4 w-4" /> Shift Templates & Patterns ({shifts.length})
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <BarChart3 className="h-4 w-4" /> Roster Analytics
            </button>
          </div>

          {activeTab === 'roster' && selectedEmpIds.length > 0 && (
            <Button
              onClick={() => setIsBulkModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-2 px-4 shadow-lg animate-in fade-in"
            >
              <UserCheck className="h-4 w-4" /> Bulk Assign Shift ({selectedEmpIds.length})
            </Button>
          )}
        </div>

        {/* TAB 1: STAFF ROSTER & SHIFT ASSIGNMENT TABLE */}
        {activeTab === 'roster' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            {/* Filters Bar */}
            <div className="flex flex-col md:flex-row items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
              <div className="relative w-full md:w-80">
                <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Search staff by name, email, employee ID..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs text-white pl-10 h-9 rounded-xl w-full"
                />
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="bg-transparent text-xs text-white font-medium cursor-pointer focus:outline-none"
                  >
                    <option value="ALL">All Departments</option>
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 px-3 py-1.5 rounded-xl">
                  <Filter className="h-3.5 w-3.5 text-slate-400" />
                  <select
                    value={shiftFilter}
                    onChange={(e) => setShiftFilter(e.target.value)}
                    className="bg-transparent text-xs text-white font-medium cursor-pointer focus:outline-none"
                  >
                    <option value="ALL">All Shift Types</option>
                    <option value="UNASSIGNED">Unassigned / Flexible</option>
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.startTime}-{s.endTime})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Employee Roster Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300 border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    <th className="p-3 w-10">
                      <button onClick={handleSelectAllToggle} className="text-slate-400 hover:text-white">
                        {selectedEmpIds.length > 0 && selectedEmpIds.length === filteredEmployees.length ? (
                          <CheckSquare className="h-4 w-4 text-indigo-400" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-3">Employee Member</th>
                    <th className="p-3">Department & Designation</th>
                    <th className="p-3">Current Roster Shift</th>
                    <th className="p-3">Break Duration</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {isLoading ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center font-mono text-slate-400">
                        <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
                        Loading employee shift roster...
                      </td>
                    </tr>
                  ) : filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 font-mono">
                        No employees match the selected roster filters.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const isSelected = selectedEmpIds.includes(emp.id);
                      return (
                        <tr key={emp.id} className="hover:bg-slate-950/40 transition-colors">
                          <td className="p-3">
                            <button onClick={() => handleToggleSelectEmployee(emp.id)} className="text-slate-400 hover:text-white">
                              {isSelected ? <CheckSquare className="h-4 w-4 text-indigo-400" /> : <Square className="h-4 w-4" />}
                            </button>
                          </td>
                          <td className="p-3">
                            <div className="font-bold text-white">
                              {emp.firstName} {emp.lastName}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono">
                              {emp.email} • {emp.employeeId || 'EMP'}
                            </div>
                            {!emp.managerId && !emp.manager && (
                              <span className="inline-flex items-center gap-1 mt-1 text-[9px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                ⚡ HR Direct Attendance Route
                              </span>
                            )}
                          </td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-200">{emp.department?.name || 'General Dept'}</div>
                            <div className="text-[11px] text-indigo-300">{emp.designation?.title || 'Staff Member'}</div>
                          </td>
                          <td className="p-3">{getShiftBadge(emp.shift)}</td>
                          <td className="p-3 font-mono text-slate-400">
                            {emp.shift ? `${emp.shift.breakDuration || 60} mins` : '60 mins (Default)'}
                          </td>
                          <td className="p-3 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setAssignModalEmp(emp);
                                setSelectedShiftId(emp.shiftId || '');
                              }}
                              className="border-slate-800 text-indigo-300 hover:bg-slate-800 text-[11px] font-bold rounded-xl gap-1"
                            >
                              <Clock className="h-3.5 w-3.5" /> Assign Shift
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: SHIFT TEMPLATES & CREATOR */}
        {activeTab === 'creator' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Work Shift Patterns & Schedules</h3>
                <p className="text-xs text-slate-400">Manage operational working hours and grace times across company teams.</p>
              </div>

              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 rounded-xl px-4"
              >
                <Plus className="h-4 w-4" /> Create New Shift Template
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {shifts.length === 0 ? (
                <div className="col-span-full p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-400 text-xs font-mono">
                  No shift templates defined yet. Click "Create New Shift Template" to configure one.
                </div>
              ) : (
                shifts.map((shift) => {
                  const assignedCount = employees.filter((e) => e.shiftId === shift.id).length;
                  return (
                    <div
                      key={shift.id}
                      className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          {getShiftBadge(shift)}
                          <button
                            onClick={() => handleDeleteShift(shift.id, shift.name)}
                            className="text-slate-500 hover:text-rose-400 p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
                            title="Delete Shift Pattern"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div>
                          <h4 className="text-base font-extrabold text-white">{shift.name}</h4>
                          <p className="text-xs text-slate-400 font-mono mt-1">
                            {shift.startTime} to {shift.endTime} (Break: {shift.breakDuration || 60}m)
                          </p>
                        </div>

                        <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs">
                          <span className="text-slate-400 flex items-center gap-1.5 font-medium">
                            <Users className="h-3.5 w-3.5 text-indigo-400" /> Assigned Staff:
                          </span>
                          <span className="font-bold font-mono text-indigo-300">{assignedCount} employees</span>
                        </div>
                      </div>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setShiftFilter(shift.id);
                          setActiveTab('roster');
                        }}
                        className="border-slate-800 text-slate-300 hover:bg-slate-800 text-xs font-bold rounded-xl gap-1.5 w-full"
                      >
                        <Users className="h-3.5 w-3.5" /> View Assigned Roster
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ROSTER ANALYTICS */}
        {activeTab === 'analytics' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
            <div>
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <BarChart3 className="h-5 w-5 text-indigo-400" /> Roster Distribution & Shift Coverage
              </h3>
              <p className="text-xs text-slate-400">Departmental breakdown of shift allocations and work pattern readiness.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {departments.map((dept) => {
                const deptEmps = employees.filter((e) => e.departmentId === dept.id);
                const assigned = deptEmps.filter((e) => e.shiftId).length;
                const unassigned = deptEmps.length - assigned;
                const pct = deptEmps.length > 0 ? Math.round((assigned / deptEmps.length) * 100) : 0;

                return (
                  <div key={dept.id} className="p-5 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-white text-sm">{dept.name}</div>
                      <Badge variant="outline" className="border-indigo-800/40 text-indigo-300 text-[11px] font-mono">
                        {deptEmps.length} Employees
                      </Badge>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-slate-400">
                        <span>Roster Shift Coverage:</span>
                        <span className="font-mono font-bold text-emerald-400">{pct}% ({assigned}/{deptEmps.length})</span>
                      </div>
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div className="bg-indigo-500 h-full transition-all rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* MODAL 1: SINGLE EMPLOYEE SHIFT ASSIGNMENT */}
        {assignModalEmp && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Clock className="h-5 w-5 text-indigo-400" />
                  Assign Roster Shift
                </h3>
                <button onClick={() => setAssignModalEmp(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEmployeeShift} className="space-y-4 text-xs">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-1">
                  <div className="font-bold text-white">{assignModalEmp.firstName} {assignModalEmp.lastName}</div>
                  <div className="text-[11px] text-slate-400">{assignModalEmp.email} • {assignModalEmp.department?.name || 'Staff'}</div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1.5">Select Working Shift Pattern</label>
                  <select
                    value={selectedShiftId}
                    onChange={(e) => setSelectedShiftId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold cursor-pointer"
                  >
                    <option value="">-- Flexible / Standard 09:00 - 18:00 --</option>
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.startTime} - {s.endTime})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setAssignModalEmp(null)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5">
                    Save Shift Assignment
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 2: BULK SHIFT ASSIGNMENT */}
        {isBulkModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Users className="h-5 w-5 text-indigo-400" />
                  Bulk Shift Assignment
                </h3>
                <button onClick={() => setIsBulkModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveBulkShift} className="space-y-4 text-xs">
                <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-1 text-slate-300">
                  <span className="font-bold text-indigo-300">{selectedEmpIds.length} employees selected</span> for bulk roster shift update.
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1.5">Target Shift Pattern</label>
                  <select
                    value={bulkShiftId}
                    onChange={(e) => setBulkShiftId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold cursor-pointer"
                  >
                    <option value="">-- Flexible / Standard 09:00 - 18:00 --</option>
                    {shifts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.startTime} - {s.endTime})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsBulkModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5">
                    Apply to Selected Staff
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL 3: CREATE SHIFT PATTERN */}
        {isCreateModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-lg space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Plus className="h-5 w-5 text-indigo-400" />
                  Create New Shift Template Pattern
                </h3>
                <button onClick={() => setIsCreateModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateShift} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Shift Template Name</label>
                  <Input
                    value={newShiftName}
                    onChange={(e) => setNewShiftName(e.target.value)}
                    placeholder="e.g. Night Support Shift, Morning General Shift..."
                    className="bg-slate-950 border-slate-800 text-white text-xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Shift Start Time</label>
                    <Input
                      type="time"
                      value={newStartTime}
                      onChange={(e) => setNewStartTime(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Shift End Time</label>
                    <Input
                      type="time"
                      value={newEndTime}
                      onChange={(e) => setNewEndTime(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Break Duration (Minutes)</label>
                  <Input
                    type="number"
                    value={newBreakDuration}
                    onChange={(e) => setNewBreakDuration(e.target.value)}
                    placeholder="60"
                    className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsCreateModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreatingShift}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 px-5"
                  >
                    {isCreatingShift ? <RefreshCw className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
                    Create Shift Pattern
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

export default function AttendancePage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
          <p>Loading Time & Attendance Roster...</p>
        </div>
      }
    >
      <AttendanceContent />
    </Suspense>
  );
}
