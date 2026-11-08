'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  CompanyApiService,
  Shift,
  Employee,
  Department,
  AttendanceRecord,
  AttendanceStats,
  TimesheetRecord,
} from '@/services/CompanyApiService';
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
  FileText,
  Play,
  ArrowRight,
  Eye,
  CheckCircle,
  XCircle,
  Download,
  FileSpreadsheet,
  LogIn,
  LogOut,
  Timer,
} from 'lucide-react';

function formatMinutes(mins: number = 0): string {
  if (!mins || mins <= 0) return '0h 0m';
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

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
  const [activeTab, setActiveTab] = useState<'records' | 'roster' | 'creator' | 'analytics'>('records');
  const [recordSubTab, setRecordSubTab] = useState<'attendance' | 'timesheets'>('attendance');

  // Master Attendance States
  const [attendanceDate, setAttendanceDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [attendanceStats, setAttendanceStats] = useState<AttendanceStats | null>(null);
  const [attendanceStatusFilter, setAttendanceStatusFilter] = useState<string>('ALL');
  const [recordsDeptFilter, setRecordsDeptFilter] = useState<string>('ALL');
  const [recordsSearchQuery, setRecordsSearchQuery] = useState<string>('');
  const [isLoadingRecords, setIsLoadingRecords] = useState<boolean>(false);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState<{ record?: AttendanceRecord; emp: Employee } | null>(null);

  // Master Timesheets States
  const [timesheetRecords, setTimesheetRecords] = useState<TimesheetRecord[]>([]);
  const [timesheetStatusFilter, setTimesheetStatusFilter] = useState<string>('ALL');
  const [timesheetMonth, setTimesheetMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [timesheetSearchQuery, setTimesheetSearchQuery] = useState<string>('');
  const [isLoadingTimesheets, setIsLoadingTimesheets] = useState<boolean>(false);
  const [actionTimesheet, setActionTimesheet] = useState<{ item: TimesheetRecord; action: 'Approved' | 'Rejected' } | null>(null);
  const [actionNotes, setActionNotes] = useState<string>('');
  const [isUpdatingTimesheet, setIsUpdatingTimesheet] = useState<boolean>(false);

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

  async function loadMasterAttendance(date: string = attendanceDate) {
    setIsLoadingRecords(true);
    try {
      const [records, stats] = await Promise.all([
        CompanyApiService.getAttendances({ date }),
        CompanyApiService.getAttendanceStats(date),
      ]);
      setAttendanceRecords(records || []);
      setAttendanceStats(stats || null);
    } catch (err: any) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Attendance Records Failed',
        message: err.message || 'Could not load master attendance records.',
      });
    } finally {
      setIsLoadingRecords(false);
    }
  }

  async function loadMasterTimesheets(month: string = timesheetMonth) {
    setIsLoadingTimesheets(true);
    try {
      const records = await CompanyApiService.getAllTimesheets({ month });
      setTimesheetRecords(records || []);
    } catch (err: any) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Timesheets Load Failed',
        message: err.message || 'Could not load organization timesheets.',
      });
    } finally {
      setIsLoadingTimesheets(false);
    }
  }

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    loadMasterAttendance(attendanceDate);
  }, [attendanceDate]);

  useEffect(() => {
    loadMasterTimesheets(timesheetMonth);
  }, [timesheetMonth]);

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
      loadMasterAttendance(attendanceDate);
      loadMasterTimesheets(timesheetMonth);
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

  const handleUpdateTimesheetStatus = async () => {
    if (!actionTimesheet) return;
    setIsUpdatingTimesheet(true);
    try {
      await CompanyApiService.updateTimesheetStatus(
        actionTimesheet.item.id,
        actionTimesheet.action,
        actionNotes,
      );
      addToast({
        type: 'success',
        title: `Timesheet ${actionTimesheet.action}`,
        message: `Timesheet record for ${actionTimesheet.item.employee?.firstName || 'Employee'} marked as ${actionTimesheet.action}.`,
      });
      setActionTimesheet(null);
      setActionNotes('');
      loadMasterTimesheets(timesheetMonth);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsUpdatingTimesheet(false);
    }
  };

  const handleExportAttendanceCSV = () => {
    if (employees.length === 0) return;
    const rows = [
      ['Employee Name', 'Employee ID', 'Department', 'Shift Pattern', 'Date', 'First Login (Check-In)', 'Last Logout (Check-Out)', 'Work Status', 'Total Work Time', 'Total Break Time', 'Regularized'],
    ];

    employees.forEach((emp) => {
      const rec = attendanceRecords.find((r) => r.employeeId === emp.id);
      const isLate = rec?.status === 'Late';
      const checkInDisplay = rec?.checkIn ? `${rec.checkIn}${isLate ? ' (Late)' : ''}` : 'Not Marked';
      const checkOutDisplay = rec?.checkOut || (rec?.currentStatus === 'CLOCKED_IN' ? 'Active Now' : 'N/A');
      const workTime = formatMinutes(rec?.totalWorkMinutes || 0);
      const breakTime = formatMinutes(rec?.totalBreakMinutes || 0);

      rows.push([
        `"${emp.firstName} ${emp.lastName}"`,
        `"${emp.employeeId || ''}"`,
        `"${emp.department?.name || 'General'}"`,
        `"${emp.shift?.name || 'Standard 9-6'}"`,
        `"${attendanceDate}"`,
        `"${checkInDisplay}"`,
        `"${checkOutDisplay}"`,
        `"${rec?.currentStatus || (rec?.checkIn ? 'CLOCKED_OUT' : 'ABSENT')}"`,
        `"${workTime}"`,
        `"${breakTime}"`,
        `"${rec?.regularized ? 'Yes' : 'No'}"`,
      ]);
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `HR_Master_Attendance_${attendanceDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    addToast({ type: 'success', title: 'Export Generated', message: `Downloaded attendance report for ${attendanceDate}.` });
  };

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
    <HasPermission anyPermission={['hr.manage', 'attendance.view_all', 'admin.full_access']}>
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HR Master Attendance & Timesheet Command Center</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Organization Attendance & Timesheets
            </h1>
            <p className="text-xs text-indigo-200/80 max-w-2xl">
              Audit organization-wide daily clock-in/out records, real-time working sessions, employee break intervals, staff shift rosters, and timesheets.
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
              <span className="text-xs font-bold">Total Staff Directory</span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <div className="text-2xl font-black text-white">{employees.length}</div>
            <p className="text-[11px] text-slate-400 font-mono">Active employees in workspace</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Present / Logged In</span>
              <CheckCircle className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-black text-emerald-400">
              {attendanceRecords.filter((r) => r.checkIn).length}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">Marked attendance on {attendanceDate}</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">Currently Active / Working</span>
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
              </span>
            </div>
            <div className="text-2xl font-black text-blue-400">
              {attendanceRecords.filter((r) => r.currentStatus === 'CLOCKED_IN').length}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">Real-time clocked-in staff right now</p>
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 shadow-xl space-y-2">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-bold">On Break / Resting</span>
              <Coffee className="h-4 w-4 text-amber-400" />
            </div>
            <div className="text-2xl font-black text-amber-400">
              {attendanceRecords.filter((r) => r.currentStatus === 'ON_BREAK').length}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">Staff currently taking a break</p>
          </div>
        </div>

        {/* Tab Controls */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-3">
          <div className="flex flex-wrap items-center gap-2 bg-slate-900/90 border border-slate-800 p-1.5 rounded-2xl">
            {/* NEW: Everyone's Attendance & Timesheets Tab */}
            <button
              onClick={() => setActiveTab('records')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all flex items-center gap-2 ${
                activeTab === 'records'
                  ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 text-white shadow-lg'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              <Users className="h-4 w-4 text-indigo-300" /> Everyone&apos;s Attendance & Timesheets
            </button>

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
              className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-2 px-4 shadow-lg animate-in fade-in cursor-pointer"
            >
              <UserCheck className="h-4 w-4" /> Bulk Assign Shift ({selectedEmpIds.length})
            </Button>
          )}
        </div>

        {/* ─── TAB 0: EVERYONE'S ATTENDANCE & TIMESHEETS MASTER AUDIT TAB ──── */}
        {activeTab === 'records' && (
          <div className="space-y-6">
            {/* Sub-tab Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-2 bg-slate-900 border border-slate-800 rounded-2xl">
              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                <button
                  onClick={() => setRecordSubTab('attendance')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-1 sm:flex-none justify-center ${
                    recordSubTab === 'attendance'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <Clock className="h-4 w-4 shrink-0" /> Daily Clock-ins & Logins/Outs
                </button>
                <button
                  onClick={() => setRecordSubTab('timesheets')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-2 flex-1 sm:flex-none justify-center ${
                    recordSubTab === 'timesheets'
                      ? 'bg-indigo-600 text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <FileText className="h-4 w-4 shrink-0" /> Organization Timesheets ({timesheetRecords.length})
                </button>
              </div>

              {recordSubTab === 'attendance' && (
                <Button
                  onClick={handleExportAttendanceCSV}
                  variant="outline"
                  size="sm"
                  className="border-slate-800 bg-slate-950 text-slate-300 hover:text-white text-xs gap-1.5 h-8 rounded-xl w-full sm:w-auto justify-center"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-400" /> Export CSV Report
                </Button>
              )}
            </div>

            {/* SUB-VIEW A: DAILY ATTENDANCE & LOGINS / OUTS */}
            {recordSubTab === 'attendance' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 shadow-xl">
                {/* Filter Toolbar */}
                <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                  {/* Date Quick Controls */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-400" /> Target Date:
                    </span>
                    <button
                      onClick={() => setAttendanceDate(new Date().toISOString().split('T')[0])}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                        attendanceDate === new Date().toISOString().split('T')[0]
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-950 border border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      Today
                    </button>
                    <button
                      onClick={() => {
                        const d = new Date();
                        d.setDate(d.getDate() - 1);
                        setAttendanceDate(d.toISOString().split('T')[0]);
                      }}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-950 border border-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
                    >
                      Yesterday
                    </button>
                    <Input
                      type="date"
                      value={attendanceDate}
                      onChange={(e) => setAttendanceDate(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white h-8 rounded-xl w-36 font-mono"
                    />
                    <Button
                      size="sm"
                      onClick={() => loadMasterAttendance(attendanceDate)}
                      disabled={isLoadingRecords}
                      className="h-8 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isLoadingRecords ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>

                  {/* Search, Dept & Status Filters */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative w-full sm:w-60">
                      <Search className="absolute left-3 top-2 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Search employee name, ID..."
                        value={recordsSearchQuery}
                        onChange={(e) => setRecordsSearchQuery(e.target.value)}
                        className="bg-slate-950 border-slate-800 text-xs text-white pl-9 h-8 rounded-xl w-full"
                      />
                    </div>

                    <select
                      value={recordsDeptFilter}
                      onChange={(e) => setRecordsDeptFilter(e.target.value)}
                      className="h-8 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white px-2.5 font-medium"
                    >
                      <option value="ALL">All Departments</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={attendanceStatusFilter}
                      onChange={(e) => setAttendanceStatusFilter(e.target.value)}
                      className="h-8 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white px-2.5 font-medium"
                    >
                      <option value="ALL">All Attendance Status</option>
                      <option value="CLOCKED_IN">🟢 Clocked In (Active Now)</option>
                      <option value="ON_BREAK">🟡 On Break (Resting)</option>
                      <option value="CLOCKED_OUT">⚪ Clocked Out (Ended)</option>
                      <option value="LATE">⚠️ Late Clock-in</option>
                      <option value="ABSENT">🔴 Not Clocked In / Absent</option>
                    </select>
                  </div>
                </div>

                {/* Live Master Attendance Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-800">
                  <table className="w-full min-w-[820px] text-left text-xs text-slate-300">
                    <thead className="bg-slate-950/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="p-4">Employee Details</th>
                        <th className="p-4">Shift Schedule</th>
                        <th className="p-4">Login / Check-In</th>
                        <th className="p-4">Logout / Check-Out</th>
                        <th className="p-4">Live Status</th>
                        <th className="p-4">Work / Break Time</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {employees
                        .filter((emp) => {
                          const rec = attendanceRecords.find((r) => r.employeeId === emp.id);
                          const matchesSearch =
                            `${emp.firstName} ${emp.lastName}`.toLowerCase().includes(recordsSearchQuery.toLowerCase()) ||
                            emp.email.toLowerCase().includes(recordsSearchQuery.toLowerCase()) ||
                            (emp.employeeId || '').toLowerCase().includes(recordsSearchQuery.toLowerCase());
                          const matchesDept = recordsDeptFilter === 'ALL' || emp.departmentId === recordsDeptFilter;

                          let matchesStatus = true;
                          if (attendanceStatusFilter === 'CLOCKED_IN') {
                            matchesStatus = rec?.currentStatus === 'CLOCKED_IN';
                          } else if (attendanceStatusFilter === 'ON_BREAK') {
                            matchesStatus = rec?.currentStatus === 'ON_BREAK';
                          } else if (attendanceStatusFilter === 'CLOCKED_OUT') {
                            matchesStatus = rec?.currentStatus === 'CLOCKED_OUT';
                          } else if (attendanceStatusFilter === 'LATE') {
                            matchesStatus = rec?.status === 'Late';
                          } else if (attendanceStatusFilter === 'ABSENT') {
                            matchesStatus = !rec || !rec.checkIn || rec.status === 'Absent';
                          }
                          return matchesSearch && matchesDept && matchesStatus;
                        })
                        .map((emp) => {
                          const rec = attendanceRecords.find((r) => r.employeeId === emp.id);
                          const isLate = rec?.status === 'Late';
                          const hasClockedIn = !!rec?.checkIn;

                          return (
                            <tr key={emp.id} className="hover:bg-slate-800/40 transition-colors">
                              {/* Employee Profile */}
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-xs shrink-0 shadow-md">
                                    {emp.firstName[0]}
                                    {emp.lastName[0]}
                                  </div>
                                  <div>
                                    <div className="font-bold text-white text-xs leading-snug">
                                      {emp.firstName} {emp.lastName}
                                    </div>
                                    <div className="text-[11px] text-slate-400 font-mono flex items-center gap-1.5">
                                      <span>{emp.employeeId || 'ID-N/A'}</span>
                                      <span>•</span>
                                      <span className="text-indigo-300">{emp.department?.name || 'General'}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>

                              {/* Shift Pattern */}
                              <td className="p-4">
                                {emp.shift ? (
                                  <div className="space-y-0.5">
                                    <Badge className="bg-slate-950 border border-indigo-900/40 text-indigo-300 text-[10px] font-mono">
                                      {emp.shift.name}
                                    </Badge>
                                    <div className="text-[10px] text-slate-500 font-mono">
                                      {emp.shift.startTime} - {emp.shift.endTime}
                                    </div>
                                  </div>
                                ) : (
                                  <Badge variant="outline" className="border-slate-800 text-slate-500 text-[10px]">
                                    Flexible 9-6
                                  </Badge>
                                )}
                              </td>

                              {/* Login / Check-In */}
                              <td className="p-4">
                                {rec?.checkIn ? (
                                  <div className="flex items-center gap-1.5 font-mono text-xs">
                                    <LogIn className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                                    <span className="font-bold text-white">{rec.checkIn}</span>
                                    {isLate && (
                                      <Badge className="bg-amber-950/40 text-amber-300 border-amber-800/40 text-[9px] px-1 py-0 font-bold">
                                        Late
                                      </Badge>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-500 font-mono text-[11px]">— Not Logged</span>
                                )}
                              </td>

                              {/* Logout / Check-Out */}
                              <td className="p-4">
                                {rec?.checkOut ? (
                                  <div className="flex items-center gap-1.5 font-mono text-xs">
                                    <LogOut className="h-3.5 w-3.5 text-blue-400 shrink-0" />
                                    <span className="font-bold text-slate-300">{rec.checkOut}</span>
                                  </div>
                                ) : rec?.currentStatus === 'CLOCKED_IN' ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-400 font-bold">
                                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                                    Active Now
                                  </span>
                                ) : (
                                  <span className="text-slate-500 font-mono text-[11px]">—</span>
                                )}
                              </td>

                              {/* Live Status Badge */}
                              <td className="p-4">
                                {rec?.currentStatus === 'CLOCKED_IN' && (
                                  <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 gap-1.5 text-[11px] font-bold">
                                    <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span>
                                    Working Now
                                  </Badge>
                                )}

                                {rec?.currentStatus === 'ON_BREAK' && (
                                  <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 gap-1.5 text-[11px] font-bold">
                                    <Coffee className="h-3.5 w-3.5 text-amber-400" />
                                    On Break
                                  </Badge>
                                )}

                                {rec?.currentStatus === 'CLOCKED_OUT' && (
                                  <Badge className="bg-slate-800 text-slate-300 border-slate-700 text-[11px]">
                                    Shift Ended
                                  </Badge>
                                )}

                                {(!rec || !hasClockedIn) && (
                                  <Badge className="bg-rose-500/15 text-rose-300 border-rose-500/30 text-[11px]">
                                    Not Clocked In
                                  </Badge>
                                )}
                              </td>

                              {/* Work / Break Time */}
                              <td className="p-4 font-mono text-xs space-y-0.5">
                                <div className="text-slate-200">
                                  Work: <strong className="text-white">{formatMinutes(rec?.totalWorkMinutes || 0)}</strong>
                                </div>
                                <div className="text-[10px] text-slate-400">
                                  Break: {formatMinutes(rec?.totalBreakMinutes || 0)}
                                </div>
                              </td>

                              {/* Actions */}
                              <td className="p-4 text-right">
                                <Button
                                  size="sm"
                                  onClick={() => setSelectedRecordForDetail({ record: rec, emp })}
                                  variant="outline"
                                  className="h-8 text-[11px] rounded-xl border-slate-700 bg-slate-800/80 hover:bg-slate-700 text-slate-200 gap-1"
                                >
                                  <Eye className="h-3.5 w-3.5 text-indigo-400" /> Details
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* SUB-VIEW B: ORGANIZATION TIMESHEETS */}
            {recordSubTab === 'timesheets' && (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 shadow-xl">
                {/* Filter Toolbar */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-4 border-b border-slate-800/80">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-400" /> Timesheet Month:
                    </span>
                    <Input
                      type="month"
                      value={timesheetMonth}
                      onChange={(e) => setTimesheetMonth(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-xs text-white h-8 rounded-xl w-40 font-mono"
                    />
                    <Button
                      size="sm"
                      onClick={() => loadMasterTimesheets(timesheetMonth)}
                      disabled={isLoadingTimesheets}
                      className="h-8 px-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs rounded-xl"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${isLoadingTimesheets ? 'animate-spin' : ''}`} />
                    </Button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                    <div className="relative flex-1 sm:w-60">
                      <Search className="absolute left-3 top-2 h-4 w-4 text-slate-400" />
                      <Input
                        placeholder="Search employee, project..."
                        value={timesheetSearchQuery}
                        onChange={(e) => setTimesheetSearchQuery(e.target.value)}
                        className="bg-slate-950 border-slate-800 text-xs text-white pl-9 h-8 rounded-xl w-full"
                      />
                    </div>

                    <select
                      value={timesheetStatusFilter}
                      onChange={(e) => setTimesheetStatusFilter(e.target.value)}
                      className="h-8 rounded-xl bg-slate-950 border border-slate-800 text-xs text-white px-2.5 font-medium"
                    >
                      <option value="ALL">All Status</option>
                      <option value="Submitted">Submitted (Pending Review)</option>
                      <option value="Approved">Approved</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </div>
                </div>

                {/* Timesheet Summary KPIs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[11px] text-slate-400 font-bold block">Total Timesheet Entries</span>
                    <span className="text-xl font-black text-white">{timesheetRecords.length}</span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[11px] text-slate-400 font-bold block">Total Hours Logged</span>
                    <span className="text-xl font-black text-indigo-400">
                      {timesheetRecords.reduce((acc, t) => acc + (t.hoursWorked || 0), 0).toFixed(1)} hrs
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[11px] text-slate-400 font-bold block">Pending Review</span>
                    <span className="text-xl font-black text-amber-400">
                      {timesheetRecords.filter((t) => t.status === 'Submitted').length}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800">
                    <span className="text-[11px] text-slate-400 font-bold block">Approved Records</span>
                    <span className="text-xl font-black text-emerald-400">
                      {timesheetRecords.filter((t) => t.status === 'Approved').length}
                    </span>
                  </div>
                </div>

                {/* Timesheets Data Table */}
                <div className="overflow-x-auto rounded-2xl border border-slate-800">
                  <table className="w-full min-w-[760px] text-left text-xs text-slate-300">
                    <thead className="bg-slate-950/80 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-800">
                      <tr>
                        <th className="p-4">Employee</th>
                        <th className="p-4">Log Date</th>
                        <th className="p-4">Project</th>
                        <th className="p-4">Task Summary</th>
                        <th className="p-4">Hours</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {timesheetRecords
                        .filter((t) => {
                          const matchesSearch =
                            `${t.employee?.firstName || ''} ${t.employee?.lastName || ''}`.toLowerCase().includes(timesheetSearchQuery.toLowerCase()) ||
                            t.projectName.toLowerCase().includes(timesheetSearchQuery.toLowerCase()) ||
                            t.taskSummary.toLowerCase().includes(timesheetSearchQuery.toLowerCase());
                          const matchesStatus = timesheetStatusFilter === 'ALL' || t.status === timesheetStatusFilter;
                          return matchesSearch && matchesStatus;
                        })
                        .map((ts) => (
                          <tr key={ts.id} className="hover:bg-slate-800/40 transition-colors">
                            <td className="p-4">
                              <div className="font-bold text-white text-xs">
                                {ts.employee ? `${ts.employee.firstName} ${ts.employee.lastName}` : 'Employee'}
                              </div>
                              <div className="text-[11px] text-slate-400 font-mono">
                                {ts.employee?.department?.name || 'Department'}
                              </div>
                            </td>
                            <td className="p-4 font-mono text-xs">{ts.date}</td>
                            <td className="p-4">
                              <Badge className="bg-indigo-950/40 border-indigo-800/40 text-indigo-300 text-[11px]">
                                {ts.projectName}
                              </Badge>
                            </td>
                            <td className="p-4 max-w-xs text-slate-300 truncate" title={ts.taskSummary}>
                              {ts.taskSummary}
                            </td>
                            <td className="p-4 font-mono font-bold text-white">{ts.hoursWorked} hrs</td>
                            <td className="p-4">
                              {ts.status === 'Approved' && (
                                <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40">
                                  Approved
                                </Badge>
                              )}
                              {ts.status === 'Submitted' && (
                                <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40">
                                  Submitted
                                </Badge>
                              )}
                              {ts.status === 'Rejected' && (
                                <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/40">
                                  Rejected
                                </Badge>
                              )}
                            </td>
                            <td className="p-4 text-right">
                              {ts.status === 'Submitted' ? (
                                <div className="flex items-center justify-end gap-1.5">
                                  <Button
                                    size="sm"
                                    onClick={() => setActionTimesheet({ item: ts, action: 'Approved' })}
                                    className="h-7 text-[10px] bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg px-2.5"
                                  >
                                    Approve
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => setActionTimesheet({ item: ts, action: 'Rejected' })}
                                    className="h-7 text-[10px] bg-rose-600/80 hover:bg-rose-700 text-white font-bold rounded-lg px-2.5"
                                  >
                                    Reject
                                  </Button>
                                </div>
                              ) : (
                                <span className="text-slate-500 font-mono text-[11px]">Reviewed</span>
                              )}
                            </td>
                          </tr>
                        ))}

                      {timesheetRecords.length === 0 && (
                        <tr>
                          <td colSpan={7} className="p-10 text-center text-slate-500 font-mono text-xs">
                            No timesheet records submitted for {timesheetMonth}.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 1: STAFF ROSTER & SHIFT ASSIGNMENT TABLE */}
        {activeTab === 'roster' && (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 shadow-xl">
            {/* Filters Bar */}
            <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 pb-2 border-b border-slate-800/80">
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
              <table className="w-full min-w-[720px] text-left text-xs text-slate-300 border-collapse">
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-white">Work Shift Patterns & Schedules</h3>
                <p className="text-xs text-slate-400">Manage operational working hours and grace times across company teams.</p>
              </div>

              <Button
                onClick={() => setIsCreateModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 rounded-xl px-4 w-full sm:w-auto justify-center"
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
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-6 shadow-xl">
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-lg space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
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

        {/* MODAL 4: ATTENDANCE SESSION DETAILS INSPECTION MODAL */}
        {selectedRecordForDetail && (() => {
          const emp = selectedRecordForDetail.emp;
          const rec = selectedRecordForDetail.record;
          return (
            <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-2xl space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 flex items-center justify-center font-bold text-white text-sm">
                      {emp.firstName?.[0] || 'U'}
                      {emp.lastName?.[0] || ''}
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white">
                        {emp.firstName} {emp.lastName}
                      </h3>
                      <p className="text-xs text-slate-400 font-mono">
                        {emp.department?.name || 'Department N/A'} • ID: {emp.employeeId || emp.id}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedRecordForDetail(null)}
                    className="text-slate-400 hover:text-white p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                {/* Status Header Overview */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Log Date</div>
                    <div className="text-xs font-mono font-bold text-white mt-1">
                      {attendanceDate}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Live Status</div>
                    <div className="mt-1">
                      {rec?.currentStatus === 'CLOCKED_IN' && (
                        <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" /> Working
                        </span>
                      )}
                      {rec?.currentStatus === 'ON_BREAK' && (
                        <span className="text-xs font-bold text-amber-400 flex items-center gap-1.5">
                          <Coffee className="h-3 w-3" /> On Break
                        </span>
                      )}
                      {rec?.currentStatus === 'SHIFT_ENDED' && (
                        <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                          <CheckCircle className="h-3 w-3 text-indigo-400" /> Shift Ended
                        </span>
                      )}
                      {(!rec?.currentStatus || rec?.currentStatus === 'NOT_CLOCKED_IN') && (
                        <span className="text-xs font-bold text-rose-400">Not Clocked In</span>
                      )}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
                    <div className="text-[10px] uppercase font-bold text-slate-500">Logged Hours</div>
                    <div className="text-xs font-mono font-bold text-indigo-400 mt-1">
                      {rec?.workHours != null
                        ? `${rec.workHours.toFixed(2)} hrs`
                        : '0.00 hrs'}
                    </div>
                  </div>

                  <div className="bg-slate-950/70 border border-slate-800 p-3 rounded-2xl">
                    <div className="text-[10px] uppercase font-bold text-slate-500">System Tag</div>
                    <div className="text-xs font-mono font-bold text-purple-300 mt-1">
                      {rec?.status || 'NOT RECORDED'}
                    </div>
                  </div>
                </div>

                {/* Login / Clock-in details */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Clock className="h-4 w-4 text-indigo-400" /> Session Timestamps
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-bold">
                        <LogIn className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase">Check-In / Login</div>
                        <div className="text-sm font-bold font-mono text-emerald-300">
                          {rec?.checkIn
                            ? new Date(rec.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                            : 'Not Recorded'}
                        </div>
                        {rec?.checkIn && (
                          <div className="text-[10px] text-slate-500 font-mono">
                            {new Date(rec.checkIn).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bg-slate-950 border border-slate-800/80 rounded-2xl p-4 flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 font-bold">
                        <LogOut className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase">Check-Out / Logout</div>
                        <div className="text-sm font-bold font-mono text-rose-300">
                          {rec?.checkOut
                            ? new Date(rec.checkOut).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
                            : rec?.checkIn ? 'Session In Progress' : 'No Exit Recorded'}
                        </div>
                        {rec?.checkOut && (
                          <div className="text-[10px] text-slate-500 font-mono">
                            {new Date(rec.checkOut).toLocaleDateString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Breaks Breakdown */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                    <Coffee className="h-4 w-4 text-amber-400" /> Break Interval Logs ({rec?.breaks?.length || 0})
                  </h4>

                  {(!rec?.breaks || rec.breaks.length === 0) ? (
                    <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-center text-xs text-slate-500 font-mono">
                      No break intervals were recorded for this session.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {rec.breaks.map((brk, idx) => {
                        const bStart = brk.startTime || brk.breakStart;
                        const bEnd = brk.endTime || brk.breakEnd;
                        const bDuration = brk.duration ?? brk.durationMinutes;
                        return (
                          <div
                            key={brk.id || idx}
                            className="p-3 rounded-2xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-300 font-mono font-bold flex items-center justify-center text-[10px]">
                                #{idx + 1}
                              </span>
                              <div>
                                <div className="font-bold text-slate-200">
                                  {brk.reason || 'Standard Rest Break'}
                                </div>
                                <div className="text-[10px] text-slate-500 font-mono">
                                  Start: {bStart ? new Date(bStart).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'N/A'}
                                  {bEnd ? ` • End: ${new Date(bEnd).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ' (Currently Active Break)'}
                                </div>
                              </div>
                            </div>
                            <div className="font-mono font-bold text-amber-400">
                              {bDuration ? `${bDuration} mins` : (bEnd ? 'Logged' : 'In Progress')}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="pt-3 flex justify-end border-t border-slate-800">
                  <Button
                    onClick={() => setSelectedRecordForDetail(null)}
                    className="bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold px-6 rounded-xl cursor-pointer"
                  >
                    Close Session Details
                  </Button>
                </div>
              </div>
            </div>
          );
        })()}

        {/* MODAL 5: TIMESHEET APPROVAL / REJECTION ACTION MODAL */}
        {actionTimesheet && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-md space-y-5 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  {actionTimesheet.action === 'Approved' ? (
                    <CheckCircle className="h-5 w-5 text-emerald-400" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-rose-400" />
                  )}
                  {actionTimesheet.action === 'Approved' ? 'Approve Timesheet' : 'Reject Timesheet'}
                </h3>
                <button
                  onClick={() => {
                    setActionTimesheet(null);
                    setActionNotes('');
                  }}
                  className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="text-xs text-slate-300">
                {actionTimesheet.action === 'Approved' ? (
                  <p>
                    Are you sure you want to approve this timesheet submission for{' '}
                    <span className="font-bold text-white">
                      {actionTimesheet.item.employee ? `${actionTimesheet.item.employee.firstName} ${actionTimesheet.item.employee.lastName}` : 'Employee'}
                    </span>? The total approved work hours will be recorded for payroll.
                  </p>
                ) : (
                  <p>
                    Please provide an explanatory note for rejecting this timesheet submission so the employee can review and re-submit.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-300 mb-1.5">
                  Reviewer Notes / Feedback (Optional)
                </label>
                <textarea
                  value={actionNotes}
                  onChange={(e) => setActionNotes(e.target.value)}
                  placeholder="e.g. Approved as per manager confirmation / Overtime hours need verification..."
                  className="w-full h-24 rounded-2xl bg-slate-950 border border-slate-800 p-3 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setActionTimesheet(null);
                    setActionNotes('');
                  }}
                  className="border-slate-800 text-xs cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={isUpdatingTimesheet}
                  onClick={handleUpdateTimesheetStatus}
                  className={
                    actionTimesheet.action === 'Approved'
                      ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-5 cursor-pointer'
                      : 'bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs px-5 cursor-pointer'
                  }
                >
                  {isUpdatingTimesheet ? (
                    <RefreshCw className="h-4 w-4 animate-spin" />
                  ) : (
                    `Confirm ${actionTimesheet.action}`
                  )}
                </Button>
              </div>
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
