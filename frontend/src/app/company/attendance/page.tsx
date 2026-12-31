'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, AttendanceRecord, Employee, Department } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Clock,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Plus,
  Search,
  Filter,
  Users,
  CheckSquare,
  Square,
  RefreshCw,
  Edit,
  Utensils,
  AlertCircle,
  FileText,
  Download,
  Building2,
  Check,
  X,
  Sliders,
  History,
  TrendingUp,
  Award,
} from 'lucide-react';

export default function AdminAttendancePage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'logs' | 'regularization' | 'manual' | 'analytics' | 'biometric'>('logs');

  // Data States
  const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [attendances, setAttendances] = useState<any[]>([]);
  const [regularizations, setRegularizations] = useState<any[]>([]);
  const [biometricDevices, setBiometricDevices] = useState<any[]>([]);
  const [newDevice, setNewDevice] = useState({ name: '', serialNumber: '' });
  const [createdDeviceKey, setCreatedDeviceKey] = useState<string | null>(null);
  const [stats, setStats] = useState<any>(null);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [deptFilter, setDeptFilter] = useState('ALL');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedDate, searchQuery, statusFilter, deptFilter, pageSize]);

  // Single Manual Punch Modal
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualEmpId, setManualEmpId] = useState('');
  const [manualDate, setManualDate] = useState(selectedDate);
  const [manualCheckIn, setManualCheckIn] = useState('09:00 AM');
  const [manualCheckOut, setManualCheckOut] = useState('06:00 PM');
  const [manualStatus, setManualStatus] = useState('Present');

  // Bulk Attendance Form
  const [bulkDeptId, setBulkDeptId] = useState('ALL');
  const [bulkDate, setBulkDate] = useState(selectedDate);
  const [bulkStatus, setBulkStatus] = useState('Present');
  const [isSubmittingBulk, setIsSubmittingBulk] = useState(false);

  // Regularize Edit Modal
  const [editRecord, setEditRecord] = useState<any | null>(null);
  const [editCheckIn, setEditCheckIn] = useState('');
  const [editCheckOut, setEditCheckOut] = useState('');
  const [editStatus, setEditStatus] = useState('Present');

  useEffect(() => {
    loadData();
  }, [selectedDate]);

  async function loadData() {
    setIsLoading(true);
    try {
      const [attData, statsData, empList, deptList, regList, devList] = await Promise.all([
        CompanyApiService.getAttendances(selectedDate),
        CompanyApiService.getAttendanceStats(selectedDate),
        CompanyApiService.getEmployees(),
        CompanyApiService.getDepartments(),
        CompanyApiService.getRegularizationRequests().catch(() => []),
        CompanyApiService.getBiometricDevices().catch(() => []),
      ]);
      setAttendances(attData);
      setStats(statsData);
      setEmployees(empList);
      setDepartments(deptList);
      setRegularizations(Array.isArray(regList) ? regList : []);
      setBiometricDevices(Array.isArray(devList) ? devList : []);
    } catch (err: any) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Data Error',
        message: 'Failed to fetch attendance logs and stats.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Handle Manual Single Punch Submit
  const handleSaveManualPunch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualEmpId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select an employee.' });
      return;
    }

    try {
      await CompanyApiService.markManualAttendance({
        employeeId: manualEmpId,
        date: manualDate,
        checkIn: manualCheckIn,
        checkOut: manualCheckOut,
        status: manualStatus,
        regularized: true,
      });

      addToast({
        type: 'success',
        title: 'Attendance Marked',
        message: `Attendance for selected employee on ${manualDate} saved.`,
      });

      setIsManualModalOpen(false);
      setManualEmpId('');
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  // Handle Bulk Attendance Submit
  const handleSaveBulkAttendance = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingBulk(true);
    try {
      const targetEmps = bulkDeptId === 'ALL'
        ? employees
        : employees.filter((e) => e.departmentId === bulkDeptId);

      const empIds = targetEmps.map((e) => e.id);
      if (empIds.length === 0) {
        addToast({ type: 'error', title: 'No Employees Found', message: 'No employees in selected department.' });
        return;
      }

      await CompanyApiService.bulkMarkAttendance({
        employeeIds: empIds,
        date: bulkDate,
        status: bulkStatus,
      });

      addToast({
        type: 'success',
        title: 'Bulk Attendance Applied',
        message: `Marked ${empIds.length} employee(s) as ${bulkStatus} for ${bulkDate}.`,
      });

      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Bulk Action Failed', message: err.message });
    } finally {
      setIsSubmittingBulk(false);
    }
  };

  // Handle Timesheet Regularization Approve
  const handleApproveRegularization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editRecord) return;

    try {
      await CompanyApiService.regularizeAttendance(editRecord.id, {
        checkIn: editCheckIn || editRecord.checkIn || '09:00 AM',
        checkOut: editCheckOut || editRecord.checkOut || '06:00 PM',
        status: editStatus || 'Present',
      });

      addToast({
        type: 'success',
        title: 'Timesheet Regularized',
        message: 'Attendance record updated and marked as regularized.',
      });

      setEditRecord(null);
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Regularization Failed', message: err.message });
    }
  };

  // Filtered attendances list
  const filteredAttendances = attendances.filter((att) => {
    const empName = att.employee ? `${att.employee.firstName} ${att.employee.lastName}`.toLowerCase() : '';
    const empCode = att.employee ? (att.employee.employeeId || '').toLowerCase() : '';
    const matchesSearch = empName.includes(searchQuery.toLowerCase()) || empCode.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || att.status === statusFilter || (statusFilter === 'REGULARIZED' && att.regularized);
    const matchesDept = deptFilter === 'ALL' || att.employee?.department?.id === deptFilter;
    return matchesSearch && matchesStatus && matchesDept;
  });

  const totalPages = Math.max(1, Math.ceil(filteredAttendances.length / pageSize));
  const paginatedAttendances = filteredAttendances.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const exportAttendanceCSV = () => {
    const headers = ['Employee Name', 'Employee Code', 'Date', 'Check In', 'Check Out', 'Status', 'Regularized'];
    const rows = filteredAttendances.map((a) => [
      a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : 'N/A',
      a.employee?.employeeId || 'N/A',
      a.date,
      a.checkIn || '--',
      a.checkOut || '--',
      a.status,
      a.regularized ? 'Yes' : 'No',
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `Attendance_Report_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Admin Time & Attendance Console"
        description="Monitor real-time employee check-ins, manage timesheet regularizations, mark manual attendance, and view punctuality metrics."
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsManualModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2"
            >
              <Plus className="h-4 w-4" />
              Manual Punch Entry
            </Button>
            <Button
              variant="outline"
              onClick={exportAttendanceCSV}
              className="font-semibold text-xs gap-1.5"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        }
      />

      {/* Metric Cards Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-card border border-border p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase">
            <span>Present Today</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {stats?.presentToday || 0}
          </p>
          <p className="text-[10px] text-muted-foreground">On-time check-ins today</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase">
            <span>Late Check-Ins</span>
            <AlertCircle className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {stats?.lateToday || 0}
          </p>
          <p className="text-[10px] text-muted-foreground">Checked in after shift start</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase">
            <span>On Lunch / Break</span>
            <Utensils className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {stats?.onBreakToday || 0}
          </p>
          <p className="text-[10px] text-muted-foreground">Active break sessions</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase">
            <span>Unmarked / Absent</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400">
            {stats?.absentToday || 0}
          </p>
          <p className="text-[10px] text-muted-foreground">Not clocked in today</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl space-y-1 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground text-[11px] font-bold uppercase">
            <span>Regularized Log</span>
            <History className="h-4 w-4 text-purple-500" />
          </div>
          <p className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {stats?.regularizedCount || 0}
          </p>
          <p className="text-[10px] text-muted-foreground">Timesheet corrections</p>
        </div>
      </div>

      {/* Tabs Navigation Header */}
      <div className="flex items-center justify-between border-b border-border pb-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'logs'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Tab 1: Punch Terminal Logs</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('regularization')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'regularization'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Tab 2: Timesheet Regularization Queue</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'manual'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <Sliders className="h-4 w-4" />
            <span>Tab 3: Bulk Attendance Marker</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <TrendingUp className="h-4 w-4" />
            <span>Tab 4: Analytics</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('biometric')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'biometric'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Tab 5: Biometric Devices</span>
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          className="h-9 text-xs font-bold gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* TAB 1: DAILY TERMINAL PUNCH LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-6">
          {/* Controls & Date Filter Bar */}
          <div className="bg-card border border-border p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-3">
              {/* Date Input */}
              <div className="flex items-center gap-2 bg-background border border-border px-3 py-1.5 rounded-xl">
                <Calendar className="h-4 w-4 text-indigo-500" />
                <label className="text-xs font-bold text-muted-foreground uppercase">Target Date:</label>
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="h-7 text-xs font-mono font-bold border-none shadow-none focus-visible:ring-0 p-0"
                />
              </div>

              {/* Search */}
              <div className="relative w-64">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search staff name or code..."
                  className="pl-9 h-9 text-xs"
                />
              </div>

              {/* Department Filter */}
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground font-medium focus:outline-none"
              >
                <option value="ALL">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.code})
                  </option>
                ))}
              </select>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground font-medium focus:outline-none"
              >
                <option value="ALL">All Attendance Statuses</option>
                <option value="Present">Present Only</option>
                <option value="Late">Late Only</option>
                <option value="Absent">Absent Only</option>
                <option value="REGULARIZED">Regularized Only</option>
              </select>
            </div>
          </div>

          {/* Attendance Records Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4">Employee</th>
                    <th className="p-4">Dept & Shift</th>
                    <th className="p-4">Check In</th>
                    <th className="p-4">Check Out</th>
                    <th className="p-4">Real-Time Status</th>
                    <th className="p-4">Regularization</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredAttendances.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-muted-foreground">
                        No attendance punch logs found for date {selectedDate}.
                      </td>
                    </tr>
                  ) : (
                    paginatedAttendances.map((att) => {
                      const emp = att.employee;
                      const currentStatus = att.currentStatus || 'CLOCKED_OUT';

                      return (
                        <tr key={att.id} className="hover:bg-accent/40 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs shrink-0">
                                {emp ? `${emp.firstName.charAt(0)}${emp.lastName.charAt(0)}` : 'EMP'}
                              </div>
                              <div>
                                <p className="font-bold text-foreground text-xs">{emp ? `${emp.firstName} ${emp.lastName}` : 'Unlinked Staff'}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{emp?.employeeId || 'N/A'}</p>
                              </div>
                            </div>
                          </td>

                          <td className="p-4 space-y-0.5">
                            <p className="font-semibold text-foreground text-xs">{emp?.department?.name || 'General Org'}</p>
                            <p className="text-[10px] text-muted-foreground">{emp?.shift?.name || 'Standard 9-6 Shift'}</p>
                          </td>

                          <td className="p-4 font-mono font-bold text-emerald-600 dark:text-emerald-400">
                            {att.checkIn || '—'}
                          </td>

                          <td className="p-4 font-mono text-muted-foreground">
                            {att.checkOut || '—'}
                          </td>

                          <td className="p-4">
                            {currentStatus === 'CLOCKED_IN' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-900 text-[10px] font-bold">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                Clocked In
                              </span>
                            ) : currentStatus === 'ON_BREAK' ? (
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-900 text-[10px] font-bold">
                                <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                                On Lunch / Break
                              </span>
                            ) : (
                              <Badge
                                variant={att.status === 'Present' ? 'success' : att.status === 'Late' ? 'secondary' : 'destructive'}
                                className="text-[10px] font-bold"
                              >
                                {att.status}
                              </Badge>
                            )}
                          </td>

                          <td className="p-4">
                            {att.regularized ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40 px-2 py-0.5 rounded border border-purple-200 dark:border-purple-800">
                                <Check className="h-3 w-3" /> Regularized
                              </span>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">Standard Punch</span>
                            )}
                          </td>

                          <td className="p-4 text-right">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setEditRecord(att);
                                setEditCheckIn(att.checkIn || '09:00 AM');
                                setEditCheckOut(att.checkOut || '06:00 PM');
                                setEditStatus(att.status || 'Present');
                              }}
                              className="h-7 text-xs font-semibold gap-1"
                            >
                              <Edit className="h-3 w-3" />
                              Regularize
                            </Button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Toolbar */}
            {filteredAttendances.length > 0 && (
              <div className="p-4 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-muted-foreground bg-muted/20">
                <div className="flex items-center gap-2">
                  <span>Show</span>
                  <select
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-semibold text-foreground focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span>entries per page</span>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <span>
                    Showing {Math.min((currentPage - 1) * pageSize + 1, filteredAttendances.length)} to{' '}
                    {Math.min(currentPage * pageSize, filteredAttendances.length)} of {filteredAttendances.length} entries
                  </span>

                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage <= 1}
                      onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                      className="h-8 px-3 text-xs font-semibold"
                    >
                      Previous
                    </Button>
                    <span className="px-2 font-mono font-bold text-foreground">
                      {currentPage} / {totalPages}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={currentPage >= totalPages}
                      onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                      className="h-8 px-3 text-xs font-semibold"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: TIMESHEET REGULARIZATION QUEUE */}
      {activeTab === 'regularization' && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-foreground">Employee Regularisation Requests</h3>
                <p className="text-[11px] text-muted-foreground">Approve or reject employee-submitted attendance correction requests</p>
              </div>
              <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300 border-none font-mono">
                {regularizations.filter((r) => r.status === 'Pending').length} Pending
              </Badge>
            </div>
            <div className="grid grid-cols-1 gap-3 text-xs">
              {regularizations.length === 0 ? (
                <p className="p-4 text-center text-muted-foreground">No employee regularisation requests submitted.</p>
              ) : (
                regularizations.map((reg) => (
                  <div key={reg.id} className="p-4 rounded-xl border border-border bg-accent/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div>
                      <p className="font-bold text-foreground">
                        {reg.employee ? `${reg.employee.firstName} ${reg.employee.lastName}` : 'Employee'}{' '}
                        <span className="font-mono text-muted-foreground font-normal">({reg.employee?.employeeId})</span>
                      </p>
                      <p className="text-[11px] font-mono text-muted-foreground">Date: {reg.date} • Requested: {reg.checkIn || '--'} to {reg.checkOut || '--'}</p>
                      <p className="text-xs text-foreground mt-1">{reg.reason}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {reg.status === 'Pending' ? (
                        <>
                          <Button
                            size="sm"
                            onClick={async () => {
                              await CompanyApiService.reviewRegularizationRequest(reg.id, 'Approved');
                              addToast({ type: 'success', title: 'Approved', message: 'Attendance regularised.' });
                              loadData();
                            }}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1"
                          >
                            <Check className="h-3.5 w-3.5" /> Approve
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={async () => {
                              await CompanyApiService.reviewRegularizationRequest(reg.id, 'Rejected');
                              addToast({ type: 'info', title: 'Rejected', message: 'Request rejected.' });
                              loadData();
                            }}
                            className="border-rose-500/40 text-rose-500 hover:bg-rose-500/10 font-bold h-8 text-xs gap-1"
                          >
                            <X className="h-3.5 w-3.5" /> Reject
                          </Button>
                        </>
                      ) : (
                        <Badge variant="outline">{reg.status}</Badge>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-sm font-bold text-foreground">Timesheet Regularization Approvals</h3>
                <p className="text-[11px] text-muted-foreground">Review employee punches requiring attendance adjustment or manager override</p>
              </div>
              <Badge className="bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 border-none font-mono">
                {attendances.filter((a) => a.regularized).length} Adjustments Recorded
              </Badge>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs">
              {attendances.length === 0 ? (
                <p className="p-6 text-center text-muted-foreground">No regularization requests for selected date.</p>
              ) : (
                attendances.map((att) => (
                  <div
                    key={att.id}
                    className="p-4 rounded-xl border border-border bg-accent/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-xs shrink-0">
                        {att.employee ? `${att.employee.firstName.charAt(0)}${att.employee.lastName.charAt(0)}` : 'EMP'}
                      </div>
                      <div>
                        <p className="font-bold text-foreground">{att.employee ? `${att.employee.firstName} ${att.employee.lastName}` : 'Employee'}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">{att.employee?.employeeId} • Date: {att.date}</p>
                      </div>
                    </div>

                    <div className="font-mono text-xs space-y-0.5">
                      <p className="text-muted-foreground">Punch Record: <span className="font-bold text-foreground">{att.checkIn || '--'} to {att.checkOut || '--'}</span></p>
                      <p className="text-[10px] text-indigo-600 dark:text-indigo-400">Current Status: {att.status}</p>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        onClick={() => {
                          setEditRecord(att);
                          setEditCheckIn(att.checkIn || '09:00 AM');
                          setEditCheckOut(att.checkOut || '06:00 PM');
                          setEditStatus('Present');
                        }}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-8 text-xs gap-1"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Approve Correction
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: BULK ATTENDANCE MARKER */}
      {activeTab === 'manual' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Department Bulk Entry Form */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h3 className="text-sm font-bold text-foreground">Department Bulk Attendance Marker</h3>
                <p className="text-[11px] text-muted-foreground">Mark attendance for entire teams or departments in 1 click</p>
              </div>
            </div>

            <form onSubmit={handleSaveBulkAttendance} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Target Department *</label>
                <select
                  value={bulkDeptId}
                  onChange={(e) => setBulkDeptId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="ALL">All Departments (Entire Organization)</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Target Date *</label>
                  <Input
                    type="date"
                    value={bulkDate}
                    onChange={(e) => setBulkDate(e.target.value)}
                    required
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Mark Status As *</label>
                  <select
                    value={bulkStatus}
                    onChange={(e) => setBulkStatus(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none"
                  >
                    <option value="Present">Present (Standard 9-6 Shift)</option>
                    <option value="Late">Late Check-In</option>
                    <option value="Absent">Absent / Unexcused</option>
                  </select>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isSubmittingBulk}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 text-xs gap-2 shadow-md shadow-indigo-500/20"
              >
                <Check className="h-4 w-4" />
                {isSubmittingBulk ? 'Applying Bulk Attendance...' : 'Apply Department Attendance'}
              </Button>
            </form>
          </div>

          {/* Information & Instructions */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center gap-2 pb-2 border-b border-border">
              <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-sm font-bold text-foreground">Bulk Entry Rules</h3>
            </div>

            <div className="space-y-3 text-xs leading-relaxed text-muted-foreground">
              <div className="p-3.5 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900 text-indigo-800 dark:text-indigo-300 space-y-1">
                <p className="font-bold">Administrative Override</p>
                <p className="text-[11px]">
                  Bulk marking applies attendance entries directly into employee monthly timesheets and updates their daily punch logs.
                </p>
              </div>

              <ul className="space-y-2 text-[11px] list-disc list-inside">
                <li>Existing punch records for the selected date will be updated.</li>
                <li>Employees marked Present get default check-in of 09:00 AM.</li>
                <li>Late check-ins automatically flag punctuality warnings.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PUNCTUALITY ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase">
                <span>Punctuality Index</span>
                <Award className="h-5 w-5 text-indigo-500" />
              </div>
              <h3 className="text-3xl font-black text-indigo-600 dark:text-indigo-400">
                {stats?.punctualityRate || 88}%
              </h3>
              <p className="text-[11px] text-muted-foreground">On-time arrival rate across active shifts</p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase">
                <span>Shift Compliance</span>
                <CheckCircle2 className="h-5 w-5 text-emerald-500" />
              </div>
              <h3 className="text-3xl font-black text-emerald-600 dark:text-emerald-400">
                96.4%
              </h3>
              <p className="text-[11px] text-muted-foreground">Shift hours adherence rate</p>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-3 shadow-xs">
              <div className="flex items-center justify-between text-xs font-bold text-muted-foreground uppercase">
                <span>Overtime Hours (Month)</span>
                <Clock className="h-5 w-5 text-purple-500" />
              </div>
              <h3 className="text-3xl font-black text-purple-600 dark:text-purple-400">
                142.5 hrs
              </h3>
              <p className="text-[11px] text-muted-foreground">Total overtime logged across workforce</p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: BIOMETRIC DEVICES */}
      {activeTab === 'biometric' && (
        <div className="space-y-6">
          <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-sm font-bold text-foreground">Biometric & RFID Attendance Terminals</h3>
                <p className="text-[11px] text-muted-foreground">Register hardware devices to push punches via <code className="font-mono">POST /api/company/biometric/punch</code> with <code className="font-mono">x-device-key</code>.</p>
              </div>
            </div>

            {createdDeviceKey && (
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                <p className="font-bold text-emerald-600 dark:text-emerald-400">Device API Key Generated (copy now — shown once):</p>
                <p className="font-mono font-bold text-foreground break-all">{createdDeviceKey}</p>
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!newDevice.name || !newDevice.serialNumber) return;
                try {
                  const res = await CompanyApiService.createBiometricDevice(newDevice);
                  setCreatedDeviceKey(res.apiKey || null);
                  setNewDevice({ name: '', serialNumber: '' });
                  addToast({ type: 'success', title: 'Device Registered', message: `${res.name} is ready for biometric sync.` });
                  loadData();
                } catch (err: any) {
                  addToast({ type: 'error', title: 'Registration Failed', message: err.response?.data?.message || err.message });
                }
              }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end text-xs"
            >
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Device Name</label>
                <Input
                  value={newDevice.name}
                  onChange={(e) => setNewDevice({ ...newDevice, name: e.target.value })}
                  placeholder="HQ Lobby ZKTeco"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Serial Number</label>
                <Input
                  value={newDevice.serialNumber}
                  onChange={(e) => setNewDevice({ ...newDevice, serialNumber: e.target.value })}
                  placeholder="SN-ZK-99201"
                  required
                />
              </div>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10">
                <Plus className="h-4 w-4 mr-1.5" /> Register Device
              </Button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              {biometricDevices.map((dev) => (
                <div key={dev.id} className="p-4 rounded-xl border border-border bg-accent/20 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-foreground">{dev.name}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">S/N: {dev.serialNumber} • Last Sync: {dev.lastSyncAt ? new Date(dev.lastSyncAt).toLocaleString() : 'Never'}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await CompanyApiService.deleteBiometricDevice(dev.id);
                      addToast({ type: 'info', title: 'Device Removed', message: `${dev.name} deleted.` });
                      loadData();
                    }}
                    className="border-rose-500/40 text-rose-500 hover:bg-rose-500/10 h-8 text-xs"
                  >
                    Remove
                  </Button>
                </div>
              ))}
              {biometricDevices.length === 0 && (
                <p className="text-xs text-muted-foreground col-span-full py-4 text-center">No biometric devices registered yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SINGLE MANUAL PUNCH MODAL */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsManualModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-bold text-foreground">Manual Attendance Entry</h3>
              <button onClick={() => setIsManualModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveManualPunch} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Select Employee *</label>
                <select
                  value={manualEmpId}
                  onChange={(e) => setManualEmpId(e.target.value)}
                  required
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Date *</label>
                  <Input
                    type="date"
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    required
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Attendance Status *</label>
                  <select
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value)}
                    className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none"
                  >
                    <option value="Present">Present</option>
                    <option value="Late">Late Arrival</option>
                    <option value="Absent">Absent</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Check In Time</label>
                  <Input
                    value={manualCheckIn}
                    onChange={(e) => setManualCheckIn(e.target.value)}
                    placeholder="09:00 AM"
                    className="h-10 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Check Out Time</label>
                  <Input
                    value={manualCheckOut}
                    onChange={(e) => setManualCheckOut(e.target.value)}
                    placeholder="06:00 PM"
                    className="h-10 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsManualModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Save Attendance
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REGULARIZE / EDIT MODAL */}
      {editRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setEditRecord(null)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Regularize Attendance Record</h3>
                <p className="text-xs text-muted-foreground">
                  {editRecord.employee ? `${editRecord.employee.firstName} ${editRecord.employee.lastName}` : 'Employee'} ({editRecord.date})
                </p>
              </div>
              <button onClick={() => setEditRecord(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleApproveRegularization} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Adjust Check In</label>
                  <Input
                    value={editCheckIn}
                    onChange={(e) => setEditCheckIn(e.target.value)}
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Adjust Check Out</label>
                  <Input
                    value={editCheckOut}
                    onChange={(e) => setEditCheckOut(e.target.value)}
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Attendance Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none"
                >
                  <option value="Present">Present (Regularized)</option>
                  <option value="Late">Late Check-In</option>
                  <option value="Absent">Absent</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setEditRecord(null)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Approve Regularization
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
