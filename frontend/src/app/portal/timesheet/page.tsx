'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { PortalApiService } from '@/services/PortalApiService';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useUserStore } from '@/stores/useUserStore';
import { usePermissions } from '@/hooks/usePermissions';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Timer,
  Plus,
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldAlert,
  X,
  FileText,
  Briefcase,
  Check,
  Edit3,
  ArrowLeft,
  Sparkles,
  Info,
  CalendarCheck,
  Building2,
  Trash2,
} from 'lucide-react';

export default function PortalTimesheetPage() {
  const { user } = useUserStore();
  const { permissions } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);

  // RBAC Authorization Check
  const userRole = (user?.role || '').toLowerCase();
  const isAuthorized =
    userRole.includes('admin') ||
    userRole.includes('manager') ||
    userRole.includes('lead') ||
    userRole.includes('employee') ||
    userRole.includes('staff') ||
    userRole.length > 0 ||
    permissions.includes('timesheet.manage') ||
    permissions.includes('timesheet.approve') ||
    permissions.includes('timesheet.view') ||
    permissions.includes('*') ||
    permissions.includes('super_admin');

  // Calendar State
  const today = new Date();
  const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [timesheets, setTimesheets] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Selected Date for Right Panel Info
  const [selectedDateStr, setSelectedDateStr] = useState<string>(todayStr);

  // Shift & Roster State
  const [shiftData, setShiftData] = useState<any>({
    name: 'General Day Shift',
    startTime: '09:00 AM',
    endTime: '06:00 PM',
    breakDuration: 60,
    hoursPerDay: 8.0,
    workDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  });

  // Timesheet Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [projectName, setProjectName] = useState('HRMS Enterprise Core');
  const [taskSummary, setTaskSummary] = useState('');
  const [hoursWorked, setHoursWorked] = useState<number>(8.0);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeEntry, setActiveEntry] = useState<any | null>(null);

  // Format YYYY-MM string for API querying
  const currentMonthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

  useEffect(() => {
    if (isAuthorized) {
      loadTimesheets();
    }
  }, [currentMonthStr, isAuthorized]);

  async function loadTimesheets() {
    setIsLoading(true);
    try {
      const [data, brandingData] = await Promise.all([
        PortalApiService.getTimesheets(currentMonthStr),
        CompanyApiService.getTenantBranding().catch(() => null),
      ]);

      let tenantWorkDays: string[] = [];
      if (brandingData && brandingData.workDays) {
        tenantWorkDays = String(brandingData.workDays)
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
      }

      if (Array.isArray(data)) {
        setTimesheets(data || []);
        if (tenantWorkDays.length > 0) {
          setShiftData((prev: any) => ({ ...prev, workDays: tenantWorkDays }));
        }
      } else if (data && typeof data === 'object') {
        setTimesheets(data.records || []);
        const shiftInfo = data.shift || {};
        const workDaysList =
          tenantWorkDays.length > 0
            ? tenantWorkDays
            : shiftInfo.workDays && shiftInfo.workDays.length > 0
            ? shiftInfo.workDays
            : ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

        setShiftData({
          ...shiftInfo,
          workDays: workDaysList,
        });
      } else {
        setTimesheets([]);
        if (tenantWorkDays.length > 0) {
          setShiftData((prev: any) => ({ ...prev, workDays: tenantWorkDays }));
        }
      }
    } catch (e: any) {
      console.error(e);
      addToast({
        type: 'error',
        title: 'Error Loading Timesheets',
        message: 'Could not fetch monthly timesheet records.',
      });
    } finally {
      setIsLoading(false);
    }
  }

  // Month Navigation
  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const goToToday = () => {
    setCurrentDate(new Date());
    setSelectedDateStr(todayStr);
  };

  // Helper to determine if a date is a working day
  const isWorkingDay = (dayDate: Date, workDaysList?: string[]): boolean => {
    const dayOfWeek = dayDate.getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
    if (workDaysList && Array.isArray(workDaysList) && workDaysList.length > 0) {
      const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
      const shortNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const currentFullName = dayNames[dayOfWeek].toLowerCase();
      const currentShortName = shortNames[dayOfWeek].toLowerCase();

      return workDaysList.some((wd) => {
        const str = String(wd).toLowerCase().trim();
        return str === currentFullName || str === currentShortName || currentFullName.startsWith(str) || str.startsWith(currentShortName);
      });
    }
    return dayOfWeek !== 0 && dayOfWeek !== 6;
  };

  // Calendar Days Calculation
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const firstDayOfMonth = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const startingDayOfWeek = firstDayOfMonth.getDay();

  // Build Calendar Matrix
  const calendarDays: any[] = [];
  for (let i = 0; i < startingDayOfWeek; i++) {
    calendarDays.push({ isPadding: true, key: `pad-${i}` });
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const dayDate = new Date(year, month, d);
    const timesheetRecord = timesheets.find((t) => t.date === dayStr);

    const isWorkDay = isWorkingDay(dayDate, shiftData?.workDays);
    const isPastOrToday = dayStr <= todayStr;

    calendarDays.push({
      isPadding: false,
      dayNumber: d,
      dateStr: dayStr,
      isWorkDay,
      isPastOrToday,
      isToday: dayStr === todayStr,
      timesheet: timesheetRecord,
      key: `day-${d}`,
    });
  }

  // Monthly Metrics
  let rosterWorkingDaysCount = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    const dayDate = new Date(year, month, d);
    if (isWorkingDay(dayDate, shiftData?.workDays)) {
      rosterWorkingDaysCount++;
    }
  }
  const rosterDailyHours = Number(shiftData?.hoursPerDay) || 8.0;
  const rosterExpectedHours = rosterWorkingDaysCount * rosterDailyHours;

  const filledCount = timesheets.length;
  const pastWorkingDaysCount = calendarDays.filter((c) => !c.isPadding && c.isPastOrToday && c.isWorkDay).length;
  const missingCount = calendarDays.filter((c) => !c.isPadding && c.isPastOrToday && c.isWorkDay && !c.timesheet).length;
  const totalHours = timesheets.reduce((acc, curr) => acc + (Number(curr.hoursWorked) || 0), 0);
  const filledWorkingDaysCount = calendarDays.filter((c) => !c.isPadding && c.isPastOrToday && c.isWorkDay && c.timesheet).length;
  const complianceScore = pastWorkingDaysCount > 0 ? Math.min(100, Math.round((filledWorkingDaysCount / pastWorkingDaysCount) * 100)) : 100;

  // Currently Selected Timesheet Info (For Right Panel)
  const selectedTimesheetEntry = timesheets.find((t) => t.date === selectedDateStr);
  const [selectedY, selectedM, selectedD] = selectedDateStr.split('-').map(Number);
  const selectedDateObj = new Date(selectedY, selectedM - 1, selectedD);
  const isSelectedWorkDay = isWorkingDay(selectedDateObj, shiftData?.workDays);
  const isSelectedPastOrToday = selectedDateStr <= todayStr;

  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  // Handle Form Submission
  const handleTimesheetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDateStr) return;

    setIsSubmitting(true);
    try {
      await PortalApiService.submitTimesheet({
        date: selectedDateStr,
        projectName,
        taskSummary: taskSummary || 'Daily tasks & developmental items',
        hoursWorked: Number(hoursWorked) || rosterDailyHours,
        notes,
      });

      addToast({
        type: 'success',
        title: 'Timesheet Filed',
        message: `Timesheet for ${selectedDateStr} submitted successfully.`,
      });

      setIsModalOpen(false);
      loadTimesheets();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Submission Failed',
        message: err.message || 'Could not submit timesheet.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Open Modal for Editing/Adding Entry
  const handleOpenEditModal = () => {
    if (selectedTimesheetEntry) {
      setActiveEntry(selectedTimesheetEntry);
      setProjectName(selectedTimesheetEntry.projectName || 'HRMS Enterprise Core');
      setTaskSummary(selectedTimesheetEntry.taskSummary || '');
      setHoursWorked(selectedTimesheetEntry.hoursWorked || rosterDailyHours);
      setNotes(selectedTimesheetEntry.notes || '');
    } else {
      setActiveEntry(null);
      setProjectName('HRMS Enterprise Core');
      setTaskSummary('');
      setHoursWorked(rosterDailyHours);
      setNotes('');
    }
    setIsModalOpen(true);
  };

  // Restricted Access Screen
  if (!isAuthorized) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md space-y-6 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto shadow-inner">
            <ShieldAlert className="h-8 w-8 animate-pulse" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-white tracking-tight">Access Restricted</h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              The <strong className="text-slate-200">Timesheet Tracking Calendar</strong> is accessible strictly to authorized employee roles.
            </p>
          </div>
          <Link href="/portal" className="block">
            <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs gap-2 rounded-xl">
              <ArrowLeft className="h-4 w-4" /> Return to My Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-12 select-none">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Daily Timesheet & Work Log Calendar"
          description="Compact monthly calendar with detailed timesheet entry inspection and daily work log reporting."
        />
        <Button
          onClick={handleOpenEditModal}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl shrink-0 shadow-lg shadow-indigo-600/20"
        >
          <Plus className="h-4 w-4" /> {selectedTimesheetEntry ? 'Edit Entry' : 'Log Time Entry'}
        </Button>
      </div>

      {/* KPI Stat Pills Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Filed Days</span>
            <span className="text-lg font-black text-emerald-400">{filledCount} Days</span>
          </div>
          <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Missing Days</span>
            <span className="text-lg font-black text-rose-400">{missingCount} Days</span>
          </div>
          <AlertTriangle className="h-5 w-5 text-rose-400 shrink-0" />
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Total Logged</span>
            <span className="text-lg font-black text-indigo-400">{totalHours.toFixed(1)} hrs</span>
          </div>
          <Clock className="h-5 w-5 text-indigo-400 shrink-0" />
        </div>

        <div className="bg-slate-900 border border-slate-800 p-3.5 rounded-2xl flex items-center justify-between shadow-lg">
          <div>
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Filing Compliance</span>
            <span className="text-lg font-black text-purple-400">{complianceScore}%</span>
          </div>
          <Sparkles className="h-5 w-5 text-purple-400 shrink-0" />
        </div>
      </div>

      {/* ─── SPLIT VIEW: COMPACT CALENDAR (LEFT) & ENTRY DETAILS (RIGHT) ────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* ─── LEFT: COMPACT CALENDAR (7 COLUMNS) ────────────────────── */}
        <div className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
          {/* Month Control Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                <CalendarIcon className="h-4 w-4" />
              </div>
              <h2 className="text-base font-extrabold text-white tracking-tight">
                {monthNames[month]} {year}
              </h2>
            </div>

            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" onClick={prevMonth} className="h-8 w-8 p-0 border-slate-800 text-slate-300 hover:bg-slate-800 rounded-xl">
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Button variant="outline" size="sm" onClick={goToToday} className="h-8 text-[11px] font-bold border-slate-800 text-indigo-400 hover:bg-slate-800 rounded-xl px-2.5">
                Today
              </Button>
              <Button variant="outline" size="sm" onClick={nextMonth} className="h-8 w-8 p-0 border-slate-800 text-slate-300 hover:bg-slate-800 rounded-xl">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Legend Bar */}
          <div className="flex items-center justify-between text-[11px] text-slate-400 px-1 font-mono">
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-500" /> Filed</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-500" /> Missing</span>
            <span className="flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-600" /> Off Day</span>
          </div>

          {/* Compact Calendar Grid (Cell height: h-14) */}
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {/* Day Headers */}
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, idx) => (
              <div key={idx} className="py-1.5 text-[10px] font-bold text-slate-400 uppercase bg-slate-950/60 rounded-lg border border-slate-800/40">
                {day}
              </div>
            ))}

            {/* Calendar Cells */}
            {calendarDays.map((cell) => {
              if (cell.isPadding) {
                return <div key={cell.key} className="h-14 rounded-xl bg-slate-950/20 border border-slate-800/20 opacity-20" />;
              }

              const { dayNumber, dateStr, isWorkDay, isPastOrToday, isToday, timesheet } = cell;
              const isSelected = dateStr === selectedDateStr;

              let statusBg = '';
              let badgeColor = '';

              if (timesheet) {
                statusBg = 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20';
                badgeColor = 'bg-emerald-500';
              } else if (!isWorkDay) {
                statusBg = 'bg-slate-950/30 border-slate-800/40 text-slate-600 opacity-40';
                badgeColor = 'bg-slate-600';
              } else if (isPastOrToday) {
                statusBg = 'bg-rose-500/10 border-rose-500/30 text-rose-300 hover:bg-rose-500/20';
                badgeColor = 'bg-rose-500';
              } else {
                statusBg = 'bg-slate-950/40 border-slate-800/60 text-slate-500 hover:bg-slate-900';
                badgeColor = 'bg-slate-700';
              }

              return (
                <button
                  key={cell.key}
                  type="button"
                  onClick={() => setSelectedDateStr(dateStr)}
                  className={`h-14 p-1.5 rounded-xl border flex flex-col justify-between items-start transition-all text-left relative cursor-pointer ${statusBg} ${
                    isSelected
                      ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-slate-900 shadow-lg font-bold'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-xs font-mono font-bold px-1.5 py-0.5 rounded ${
                      isToday ? 'bg-indigo-600 text-white' : 'text-white'
                    }`}>
                      {dayNumber}
                    </span>
                    <span className={`h-2 w-2 rounded-full ${badgeColor}`} />
                  </div>

                  <div className="w-full flex items-center justify-between text-[10px]">
                    <span className="truncate font-mono font-semibold">
                      {timesheet ? `${timesheet.hoursWorked}h` : !isWorkDay ? 'Off' : isPastOrToday ? '0h' : ''}
                    </span>
                    {timesheet && <CheckCircle2 className="h-3 w-3 text-emerald-400 shrink-0" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* ─── RIGHT: TIMESHEET ENTRY INFORMATION PANEL (5 COLUMNS) ─────── */}
        <div className="lg:col-span-5 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl relative min-h-[420px]">
          
          {/* Selected Date Header */}
          <div className="flex items-center justify-between pb-4 border-b border-slate-800">
            <div>
              <div className="flex items-center gap-2">
                <CalendarCheck className="h-5 w-5 text-indigo-400" />
                <h3 className="text-base font-extrabold text-white">
                  Timesheet Details
                </h3>
              </div>
              <p className="text-xs text-indigo-300 font-mono mt-0.5">
                Date: {selectedDateObj.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' })}
              </p>
            </div>

            {selectedTimesheetEntry ? (
              <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-xs font-bold px-2.5 py-1">
                ✓ Filed & Verified
              </Badge>
            ) : !isSelectedWorkDay ? (
              <Badge variant="outline" className="text-slate-500 border-slate-700 text-xs font-bold">
                Non-Working Off Day
              </Badge>
            ) : isSelectedPastOrToday ? (
              <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/40 text-xs font-bold px-2.5 py-1">
                ⚠️ Missing Submission
              </Badge>
            ) : (
              <Badge variant="outline" className="text-slate-400 border-slate-700 text-xs">
                Future Date
              </Badge>
            )}
          </div>

          {/* Timesheet Information Card Content */}
          {selectedTimesheetEntry ? (
            <div className="space-y-5 animate-in fade-in duration-200">
              
              {/* Project & Hours Card */}
              <div className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Assigned Project</span>
                    <h4 className="text-sm font-extrabold text-white flex items-center gap-1.5 mt-0.5">
                      <Briefcase className="h-4 w-4 text-indigo-400" />
                      {selectedTimesheetEntry.projectName || 'HRMS Enterprise Core'}
                    </h4>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">Logged Hours</span>
                    <span className="text-base font-black text-emerald-400 font-mono">
                      {selectedTimesheetEntry.hoursWorked || 8.0} Hrs
                    </span>
                  </div>
                </div>
              </div>

              {/* Task Accomplishments Description */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-indigo-400" />
                  Task Summary & Accomplishments
                </label>
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-200 leading-relaxed font-sans min-h-[90px] whitespace-pre-wrap">
                  {selectedTimesheetEntry.taskSummary || 'Daily developmental tasks, bug fixes, code reviews, and project milestones completed.'}
                </div>
              </div>

              {/* Notes / Comments */}
              {selectedTimesheetEntry.notes && (
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">Additional Notes</label>
                  <p className="p-3 rounded-xl bg-slate-950/50 border border-slate-800/80 text-xs text-slate-400 italic">
                    "{selectedTimesheetEntry.notes}"
                  </p>
                </div>
              )}

              {/* Roster & System Metadata */}
              <div className="p-3 rounded-xl bg-indigo-950/30 border border-indigo-900/50 flex items-center justify-between text-xs font-mono text-indigo-200">
                <span>Roster Shift: {shiftData?.name || 'General Day Shift'}</span>
                <span>Target: {rosterDailyHours.toFixed(1)}h</span>
              </div>

              {/* Action Buttons */}
              <div className="pt-2 flex items-center gap-3">
                <Button
                  onClick={handleOpenEditModal}
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl h-10 shadow-lg"
                >
                  <Edit3 className="h-4 w-4" /> Edit Timesheet Entry
                </Button>
              </div>

            </div>
          ) : (
            <div className="space-y-6 py-6 text-center animate-in fade-in duration-200">
              
              <div className="w-14 h-14 rounded-2xl bg-slate-950 border border-slate-800 text-slate-500 flex items-center justify-center mx-auto">
                <Info className="h-7 w-7" />
              </div>

              <div className="space-y-1.5 max-w-xs mx-auto">
                <h4 className="text-sm font-bold text-white">No Entry Filed for this Date</h4>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {!isSelectedWorkDay
                    ? 'This is a non-working Sunday or off day based on your organization roster settings.'
                    : isSelectedPastOrToday
                    ? 'No daily work log entry has been submitted for this working day yet.'
                    : 'Future date. You can pre-schedule or file your entry on the working day.'}
                </p>
              </div>

              {isSelectedWorkDay && isSelectedPastOrToday && (
                <Button
                  onClick={handleOpenEditModal}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl px-6 h-10 shadow-lg shadow-indigo-600/20"
                >
                  <Plus className="h-4 w-4" /> File Timesheet Entry
                </Button>
              )}
            </div>
          )}

        </div>

      </div>

      {/* TIMESHEET SUBMISSION / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 shadow-2xl rounded-3xl overflow-hidden z-10 p-6 space-y-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-extrabold text-white">
                  {activeEntry ? 'Edit Timesheet Submission' : 'File Timesheet Entry'}
                </h3>
                <p className="text-xs text-indigo-400 font-mono mt-0.5">
                  Date: {selectedDateStr}
                </p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white transition-colors">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleTimesheetSubmit} className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Project Name *</label>
                <Input
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  required
                  placeholder="e.g. HRMS Core Platform"
                  className="bg-slate-950 border-slate-800 text-white h-10 text-xs rounded-xl"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Task Summary & Accomplishments *</label>
                <textarea
                  value={taskSummary}
                  onChange={(e) => setTaskSummary(e.target.value)}
                  required
                  rows={3}
                  placeholder="Describe your daily work tasks and progress..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Hours Worked *</label>
                  <Input
                    type="number"
                    step="0.5"
                    min="0.5"
                    max="24"
                    value={hoursWorked}
                    onChange={(e) => setHoursWorked(parseFloat(e.target.value) || 0)}
                    required
                    className="bg-slate-950 border-slate-800 text-white font-mono h-10 text-xs rounded-xl"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    Pre-filled from <span className="text-indigo-400 font-bold">{shiftData?.name || 'Roster Shift'}</span> ({rosterDailyHours.toFixed(1)} hrs/day)
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Submission Status</label>
                  <div className="h-10 bg-slate-950 border border-slate-800 rounded-xl px-3 flex items-center text-xs font-bold text-emerald-400 font-mono">
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 mr-1.5" /> Submitted
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-slate-300 uppercase tracking-wider text-[10px]">Additional Notes (Optional)</label>
                <Input
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Blockers, dependencies or comments..."
                  className="bg-slate-950 border-slate-800 text-white h-10 text-xs rounded-xl"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:bg-slate-800">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs gap-2">
                  <Check className="h-4 w-4" />
                  {isSubmitting ? 'Filing Entry...' : activeEntry ? 'Update Timesheet' : 'Submit Timesheet'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
