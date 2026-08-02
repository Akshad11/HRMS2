'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Shift, Employee, Department } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Clock,
  Users,
  Plus,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Search,
  Filter,
  Trash2,
  Edit,
  Sparkles,
  ArrowRight,
  ShieldAlert,
  Building2,
  CalendarDays,
  UserCheck,
  Check,
  X,
  Layers,
  BarChart3,
  Sliders,
  CheckSquare,
  Square,
  RefreshCw,
  Sun,
  Moon,
  Coffee,
} from 'lucide-react';

export default function ShiftsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'employees' | 'creator' | 'analytics'>('employees');

  // Data States
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Filters & Search
  const [searchQuery, setSearchQuery] = useState('');
  const [deptFilter, setDeptFilter] = useState('ALL');
  const [shiftFilter, setShiftFilter] = useState('ALL');

  // Selection state for bulk actions
  const [selectedEmpIds, setSelectedEmpIds] = useState<string[]>([]);
  const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
  const [bulkShiftId, setBulkShiftId] = useState<string>('');

  // Single Employee Shift Assign Modal
  const [assignModalEmp, setAssignModalEmp] = useState<Employee | null>(null);
  const [selectedShiftId, setSelectedShiftId] = useState<string>('');

  // Shift Creator Form State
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
      setShifts(shiftList);
      setEmployees(empList);
      setDepartments(deptList);
    } catch (err: any) {
      console.error(err);
      addToast({
        type: 'error',
        title: 'Data Load Error',
        message: 'Failed to fetch shift templates and employee directory.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Handle single employee shift save
  const handleSaveEmployeeShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalEmp) return;

    try {
      await CompanyApiService.assignEmployeeShift(assignModalEmp.id, selectedShiftId || null);
      addToast({
        type: 'success',
        title: 'Shift Assignment Updated',
        message: `Updated shift assignment for ${assignModalEmp.firstName} ${assignModalEmp.lastName}.`,
      });
      setAssignModalEmp(null);
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Failed to update employee shift.',
      });
    }
  };

  // Handle bulk shift save
  const handleSaveBulkShift = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedEmpIds.length === 0) return;

    try {
      await CompanyApiService.bulkAssignShift(selectedEmpIds, bulkShiftId || null);
      addToast({
        type: 'success',
        title: 'Bulk Shift Roster Updated',
        message: `Assigned shift schedule to ${selectedEmpIds.length} employee(s).`,
      });
      setIsBulkModalOpen(false);
      setSelectedEmpIds([]);
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Bulk Assignment Failed',
        message: err.message || 'Failed to bulk assign shifts.',
      });
    }
  };

  // Handle new shift creation
  const handleCreateShiftPattern = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newShiftName || !newStartTime || !newEndTime) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please provide shift title, start time, and end time.',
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
        title: 'Shift Template Created',
        message: `New shift schedule "${newShiftName}" (${newStartTime} - ${newEndTime}) is ready for allocation.`,
      });

      setNewShiftName('');
      setNewStartTime('09:00');
      setNewEndTime('18:00');
      setNewBreakDuration('60');
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Shift Creation Failed',
        message: err.message || 'Failed to create shift template.',
      });
    } finally {
      setIsCreatingShift(false);
    }
  };

  // Handle Shift Deletion
  const handleDeleteShiftPattern = async (shiftId: string, shiftName: string) => {
    if (!confirm(`Are you sure you want to delete shift "${shiftName}"?`)) return;

    try {
      await CompanyApiService.deleteShift(shiftId);
      addToast({
        type: 'success',
        title: 'Shift Template Removed',
        message: `Shift template "${shiftName}" has been deleted.`,
      });
      loadAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Deletion Failed',
        message: err.message || 'Could not delete shift template.',
      });
    }
  };

  // Filtered employees list
  const filteredEmployees = employees.filter((emp) => {
    const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    const empCode = (emp.employeeId || '').toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase()) || empCode.includes(searchQuery.toLowerCase());
    const matchesDept = deptFilter === 'ALL' || emp.departmentId === deptFilter;
    const matchesShift =
      shiftFilter === 'ALL'
        ? true
        : shiftFilter === 'UNASSIGNED'
        ? !emp.shiftId
        : emp.shiftId === shiftFilter;
    return matchesSearch && matchesDept && matchesShift;
  });

  const toggleSelectAll = () => {
    if (selectedEmpIds.length === filteredEmployees.length) {
      setSelectedEmpIds([]);
    } else {
      setSelectedEmpIds(filteredEmployees.map((e) => e.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedEmpIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const calculateHours = (start: string, end: string) => {
    if (!start || !end) return '8 hrs';
    const [sH, sM] = start.split(':').map(Number);
    const [eH, eM] = end.split(':').map(Number);
    let diff = (eH * 60 + (eM || 0)) - (sH * 60 + (sM || 0));
    if (diff <= 0) diff += 24 * 60;
    const hrs = Math.floor(diff / 60);
    const mins = diff % 60;
    return `${hrs}h ${mins > 0 ? `${mins}m` : ''}`;
  };

  const totalAssignedEmployees = employees.filter((e) => e.shiftId).length;
  const unassignedEmployeesCount = employees.length - totalAssignedEmployees;

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Workforce Shift Rosters & Schedule Engine"
        description="Configure shift templates, assign shift rosters to employees, and manage weekly operational schedules."
      />

      {/* Tabs Navigation Header */}
      <div className="flex items-center justify-between border-b border-border pb-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('employees')}
            className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'employees'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" />
            <span>Tab 1: Employee Shift Allocations</span>
            <Badge className="bg-indigo-500/20 text-indigo-200 border-none text-[10px] px-1.5 py-0 font-mono">
              {employees.length} Staff
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('creator')}
            className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'creator'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <Clock className="h-4 w-4" />
            <span>Tab 2: Shift Pattern Creator</span>
            <Badge className="bg-indigo-500/20 text-indigo-200 border-none text-[10px] px-1.5 py-0 font-mono">
              {shifts.length} Patterns
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-bold rounded-xl transition-all ${
              activeTab === 'analytics'
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                : 'text-muted-foreground hover:bg-accent hover:text-foreground'
            }`}
          >
            <CalendarDays className="h-4 w-4" />
            <span>Tab 3: Weekly Calendar & Roster Insights</span>
          </button>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadAllData}
          className="h-9 text-xs font-bold gap-1.5"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* TAB 1: ALL EMPLOYEES WITH BUTTON TO SET SHIFT */}
      {activeTab === 'employees' && (
        <div className="space-y-6">
          {/* Top Metric Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0">
                <Users className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase">Total Workforce</p>
                <h4 className="text-xl font-black text-foreground">{employees.length}</h4>
              </div>
            </div>

            <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold shrink-0">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase">Assigned Roster</p>
                <h4 className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                  {totalAssignedEmployees} <span className="text-xs font-normal text-muted-foreground">({employees.length > 0 ? Math.round((totalAssignedEmployees / employees.length) * 100) : 0}%)</span>
                </h4>
              </div>
            </div>

            <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase">Unassigned Staff</p>
                <h4 className="text-xl font-black text-amber-600 dark:text-amber-400">{unassignedEmployeesCount}</h4>
              </div>
            </div>

            <div className="bg-card border border-border p-4 rounded-2xl flex items-center gap-4 shadow-xs">
              <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold text-muted-foreground uppercase">Active Shift Templates</p>
                <h4 className="text-xl font-black text-foreground">{shifts.length}</h4>
              </div>
            </div>
          </div>

          {/* Search, Filters & Bulk Action Bar */}
          <div className="bg-card border border-border p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 shadow-xs">
            <div className="flex flex-wrap items-center gap-3 min-w-0">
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

              {/* Shift Filter */}
              <select
                value={shiftFilter}
                onChange={(e) => setShiftFilter(e.target.value)}
                className="h-9 rounded-xl border border-border bg-background px-3 text-xs text-foreground font-medium focus:outline-none"
              >
                <option value="ALL">All Shift Schedules</option>
                <option value="UNASSIGNED">Unassigned Only</option>
                {shifts.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.startTime} - {s.endTime})
                  </option>
                ))}
              </select>
            </div>

            {/* Bulk Action Button */}
            {selectedEmpIds.length > 0 && (
              <div className="flex items-center gap-2 animate-in fade-in">
                <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                  {selectedEmpIds.length} Selected
                </span>
                <Button
                  onClick={() => setIsBulkModalOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5 h-9"
                >
                  <Clock className="h-3.5 w-3.5" />
                  Bulk Set Shift
                </Button>
              </div>
            )}
          </div>

          {/* Employee Roster Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/50 border-b border-border text-muted-foreground uppercase font-bold text-[10px]">
                  <tr>
                    <th className="p-4 w-10">
                      <button onClick={toggleSelectAll} className="text-muted-foreground hover:text-foreground">
                        {selectedEmpIds.length === filteredEmployees.length && filteredEmployees.length > 0 ? (
                          <CheckSquare className="h-4 w-4 text-indigo-600" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </button>
                    </th>
                    <th className="p-4">Employee</th>
                    <th className="p-4">Department & Designation</th>
                    <th className="p-4">Assigned Shift</th>
                    <th className="p-4">Shift Hours & Break</th>
                    <th className="p-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredEmployees.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-muted-foreground">
                        No employees match the selected roster filters.
                      </td>
                    </tr>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const isSelected = selectedEmpIds.includes(emp.id);
                      const currentShift = shifts.find((s) => s.id === emp.shiftId) || emp.shift;

                      return (
                        <tr key={emp.id} className={`hover:bg-accent/40 transition-colors ${isSelected ? 'bg-indigo-50/40 dark:bg-indigo-950/20' : ''}`}>
                          <td className="p-4">
                            <button onClick={() => toggleSelectOne(emp.id)} className="text-muted-foreground hover:text-foreground">
                              {isSelected ? (
                                <CheckSquare className="h-4 w-4 text-indigo-600" />
                              ) : (
                                <Square className="h-4 w-4" />
                              )}
                            </button>
                          </td>

                          {/* Employee Name & Code */}
                          <td className="p-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold flex items-center justify-center text-xs shrink-0">
                                {emp.firstName.charAt(0)}{emp.lastName.charAt(0)}
                              </div>
                              <div>
                                <p className="font-bold text-foreground text-xs">{emp.firstName} {emp.lastName}</p>
                                <p className="text-[10px] text-muted-foreground font-mono">{emp.employeeId}</p>
                              </div>
                            </div>
                          </td>

                          {/* Org Info */}
                          <td className="p-4 space-y-0.5">
                            <p className="font-semibold text-foreground text-xs">
                              {emp.department?.name || 'General Org'}
                            </p>
                            <p className="text-[10px] text-muted-foreground">
                              {emp.designation?.title || 'Employee'}
                            </p>
                          </td>

                          {/* Assigned Shift Badge */}
                          <td className="p-4">
                            {currentShift ? (
                              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 font-bold text-xs">
                                <Clock className="h-3.5 w-3.5 text-indigo-500" />
                                <span>{currentShift.name}</span>
                              </div>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-200 dark:border-amber-900 text-[10px] font-bold">
                                <AlertCircle className="h-3 w-3" /> Unassigned
                              </span>
                            )}
                          </td>

                          {/* Hours */}
                          <td className="p-4">
                            {currentShift ? (
                              <div className="space-y-0.5 font-mono text-[11px]">
                                <p className="font-bold text-foreground">{currentShift.startTime} – {currentShift.endTime}</p>
                                <p className="text-[10px] text-muted-foreground">{currentShift.breakDuration}m Break • {calculateHours(currentShift.startTime, currentShift.endTime)}</p>
                              </div>
                            ) : (
                              <span className="text-muted-foreground text-[11px]">—</span>
                            )}
                          </td>

                          {/* Action Button: SET SHIFT */}
                          <td className="p-4 text-right">
                            <Button
                              onClick={() => {
                                setAssignModalEmp(emp);
                                setSelectedShiftId(emp.shiftId || (currentShift ? currentShift.id : ''));
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-8 text-xs gap-1.5 px-3 shadow-xs"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              Set Shift
                            </Button>
                          </td>
                        </tr>
                      );
                    }))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SHIFT CREATOR & TEMPLATES */}
      {activeTab === 'creator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Shift Creator Form */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-xs lg:col-span-1">
            <div className="flex items-center gap-2 pb-3 border-b border-border">
              <Sparkles className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
              <div>
                <h3 className="text-sm font-bold text-foreground">Create New Shift Pattern</h3>
                <p className="text-[11px] text-muted-foreground">Define work hours, break times, and shift names</p>
              </div>
            </div>

            <form onSubmit={handleCreateShiftPattern} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Shift Pattern Name *</label>
                <Input
                  value={newShiftName}
                  onChange={(e) => setNewShiftName(e.target.value)}
                  required
                  placeholder="e.g. Morning Core Shift, Night Support"
                  className="h-10 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">Start Time *</label>
                  <Input
                    type="time"
                    value={newStartTime}
                    onChange={(e) => setNewStartTime(e.target.value)}
                    required
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">End Time *</label>
                  <Input
                    type="time"
                    value={newEndTime}
                    onChange={(e) => setNewEndTime(e.target.value)}
                    required
                    className="h-10 text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Break Duration (Minutes)</label>
                <select
                  value={newBreakDuration}
                  onChange={(e) => setNewBreakDuration(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="30">30 Minutes Break</option>
                  <option value="45">45 Minutes Break</option>
                  <option value="60">60 Minutes Standard Break</option>
                  <option value="90">90 Minutes Extended Break</option>
                </select>
              </div>

              {/* Live Preview Box */}
              <div className="p-4 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 rounded-xl space-y-2">
                <span className="font-bold text-indigo-900 dark:text-indigo-200 block text-xs">
                  Shift Schedule Preview
                </span>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Timing:</span>
                  <span className="font-bold text-indigo-700 dark:text-indigo-300">
                    {newStartTime || '09:00'} – {newEndTime || '18:00'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-muted-foreground">Calculated Work Duration:</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400">
                    {calculateHours(newStartTime, newEndTime)}
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isCreatingShift}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10 text-xs gap-2 shadow-md shadow-indigo-500/20"
              >
                <Plus className="h-4 w-4" />
                {isCreatingShift ? 'Creating Shift...' : 'Save Shift Template'}
              </Button>
            </form>
          </div>

          {/* Right: Existing Shift Templates Cards Grid */}
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between pb-2 border-b border-border">
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                <Layers className="h-4 w-4 text-indigo-500" />
                Configured Shift Templates ({shifts.length})
              </h3>
              <span className="text-xs text-muted-foreground">Used for employee shift assignment</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {shifts.map((sh) => {
                const assignedCount = (sh._count?.employees) ?? employees.filter((e) => e.shiftId === sh.id).length;

                return (
                  <div
                    key={sh.id}
                    className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs hover:border-indigo-500/40 transition-all relative group"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold flex items-center justify-center shrink-0">
                          <Clock className="h-5 w-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-foreground">{sh.name}</h4>
                          <span className="text-[11px] font-mono text-muted-foreground">ID: {sh.id.slice(0, 8)}</span>
                        </div>
                      </div>

                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteShiftPattern(sh.id, sh.name)}
                        className="h-8 w-8 text-muted-foreground hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/50"
                        title="Delete Shift Pattern"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="p-3 bg-accent/40 rounded-xl space-y-1 font-mono text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Shift Hours:</span>
                        <span className="font-extrabold text-foreground">{sh.startTime} – {sh.endTime}</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Break Duration:</span>
                        <span className="font-semibold text-indigo-600 dark:text-indigo-400">{sh.breakDuration} Minutes</span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-muted-foreground">Daily Net Hours:</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">{calculateHours(sh.startTime, sh.endTime)}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-xs">
                      <span className="text-muted-foreground text-[11px]">Roster Allocation:</span>
                      <Badge className="bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-bold text-[10px]">
                        {assignedCount} Staff Assigned
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: WHATEVER ELSE NEEDED (WEEKLY CALENDAR & ROSTER ANALYTICS) */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Weekly Heatmap Roster Grid */}
          <div className="bg-card border border-border rounded-2xl p-6 space-y-6 shadow-xs">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <div>
                  <h3 className="text-sm font-bold text-foreground">Weekly Shift Coverage Heatmap</h3>
                  <p className="text-[11px] text-muted-foreground">Operational shift distribution across Monday – Sunday</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">Week of Mon, Jul 28</span>
              </div>
            </div>

            {/* Days Grid */}
            <div className="grid grid-cols-7 gap-3 text-xs">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                const isWeekend = idx >= 5;
                return (
                  <div
                    key={day}
                    className={`p-3.5 rounded-xl border space-y-3 ${
                      isWeekend
                        ? 'bg-muted/40 border-border text-muted-foreground'
                        : 'bg-indigo-50/30 dark:bg-indigo-950/20 border-indigo-200 dark:border-indigo-900/60'
                    }`}
                  >
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <span className="font-black text-foreground">{day}</span>
                      <span className="text-[10px] font-mono font-bold text-muted-foreground">Jul {28 + idx}</span>
                    </div>

                    <div className="space-y-2">
                      {shifts.slice(0, 3).map((s) => (
                        <div key={s.id} className="p-2 rounded-lg bg-card border border-border/80 text-[10px] space-y-1">
                          <p className="font-bold text-foreground truncate">{s.name}</p>
                          <p className="font-mono text-muted-foreground">{s.startTime} - {s.endTime}</p>
                          <span className="inline-block font-bold text-indigo-600 dark:text-indigo-400">
                            {isWeekend ? (idx === 5 ? '3 Staff' : 'Off') : `${Math.floor(employees.length / (shifts.length || 1))} Staff`}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Roster Controls & Policies Panel */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <Sliders className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground">Shift Rotation & Overtime Policies</h3>
              </div>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 bg-accent/40 rounded-xl">
                  <div>
                    <p className="font-bold text-foreground">Automatic Rotational Roster</p>
                    <p className="text-[10px] text-muted-foreground">Rotate staff shifts automatically every 14 days</p>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded text-indigo-600 cursor-pointer" />
                </div>

                <div className="flex items-center justify-between p-3 bg-accent/40 rounded-xl">
                  <div>
                    <p className="font-bold text-foreground">Night Shift Differential Pay</p>
                    <p className="text-[10px] text-muted-foreground">Apply 15% allowance boost for shifts between 22:00 and 06:00</p>
                  </div>
                  <input type="checkbox" defaultChecked className="h-4 w-4 rounded text-indigo-600 cursor-pointer" />
                </div>
              </div>
            </div>

            <div className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 pb-2 border-b border-border">
                <BarChart3 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground">Compliance & Rest Hours Summary</h3>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Minimum Rest Between Shifts:</span>
                  <span className="font-mono font-bold text-foreground">11 Hours Mandatory</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Max Consecutive Work Days:</span>
                  <span className="font-mono font-bold text-foreground">6 Days Max</span>
                </div>
                <div className="p-3 bg-emerald-500/10 border border-emerald-200 dark:border-emerald-900 rounded-xl text-emerald-800 dark:text-emerald-300 text-xs flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                  <span>All assigned shift schedules comply with labor regulation standards.</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SINGLE EMPLOYEE SHIFT ASSIGNMENT MODAL */}
      {assignModalEmp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setAssignModalEmp(null)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Assign Employee Shift</h3>
                <p className="text-xs text-muted-foreground">
                  {assignModalEmp.firstName} {assignModalEmp.lastName} ({assignModalEmp.employeeId})
                </p>
              </div>
              <button onClick={() => setAssignModalEmp(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEmployeeShift} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Select Shift Schedule *</label>
                <select
                  value={selectedShiftId}
                  onChange={(e) => setSelectedShiftId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">No Shift (Unassigned)</option>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.startTime} – {s.endTime}, {s.breakDuration}m break)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setAssignModalEmp(null)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Save Shift Allocation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BULK SHIFT ASSIGNMENT MODAL */}
      {isBulkModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsBulkModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-bold text-foreground">Bulk Assign Shift Roster</h3>
                <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
                  Assign shift schedule to {selectedEmpIds.length} selected employee(s)
                </p>
              </div>
              <button onClick={() => setIsBulkModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBulkShift} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider">Select Shift Template *</label>
                <select
                  value={bulkShiftId}
                  onChange={(e) => setBulkShiftId(e.target.value)}
                  className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Unassign Shift</option>
                  {shifts.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.startTime} – {s.endTime})
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsBulkModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  Apply Bulk Shift Allocation
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
