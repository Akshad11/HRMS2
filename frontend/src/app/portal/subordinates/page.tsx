'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { PortalApiService } from '@/services/PortalApiService';
import {
  Users,
  Clock,
  Timer,
  Calendar,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Building2,
  Briefcase,
  Mail,
  Phone,
  RefreshCw,
  Sparkles,
  UserCheck,
  CalendarDays,
  FileCheck2,
  Filter,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function PortalSubordinatesPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeTabParam = searchParams.get('tab') || 'team';
  const [activeTab, setActiveTab] = useState<'team' | 'clockins' | 'timesheet' | 'leave'>(
    (activeTabParam as any) || 'team'
  );

  const [loading, setLoading] = useState(true);
  const [subordinates, setSubordinates] = useState<any[]>([]);
  const [clockins, setClockins] = useState<any[]>([]);
  const [timesheets, setTimesheets] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().substring(0, 7));
  const [selectedDate, setSelectedDate] = useState('');
  const [leaveStatusFilter, setLeaveStatusFilter] = useState('All');
  const [timesheetStatusFilter, setTimesheetStatusFilter] = useState('All');
  const [actionProcessing, setActionProcessing] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    if (activeTabParam && ['team', 'clockins', 'timesheet', 'leave'].includes(activeTabParam)) {
      setActiveTab(activeTabParam as any);
    }
  }, [activeTabParam]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [subsData, clockData, timesheetData, leaveData] = await Promise.all([
        PortalApiService.getSubordinatesList().catch(() => []),
        PortalApiService.getSubordinateClockins(selectedMonth, selectedDate || undefined).catch(() => []),
        PortalApiService.getSubordinateTimesheets(selectedMonth, selectedDate || undefined).catch(() => []),
        PortalApiService.getSubordinateLeaves().catch(() => []),
      ]);

      setSubordinates(subsData || []);
      setClockins(clockData || []);
      setTimesheets(timesheetData || []);
      setLeaves(leaveData || []);
    } catch (err) {
      console.error('Failed loading subordinates data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedMonth, selectedDate]);

  const handleTabChange = (tab: 'team' | 'clockins' | 'timesheet' | 'leave') => {
    setActiveTab(tab);
    router.push(`/portal/subordinates?tab=${tab}`);
  };

  const handleUpdateLeaveStatus = async (requestId: string, status: 'Approved' | 'Rejected') => {
    setActionProcessing(`leave-${requestId}`);
    setMessage(null);
    try {
      await PortalApiService.updateSubordinateLeaveStatus(requestId, status);
      setMessage({ text: `Leave request ${status.toLowerCase()} successfully!`, type: 'success' });
      setLeaves((prev) => prev.map((l) => (l.id === requestId ? { ...l, status } : l)));
    } catch (err: any) {
      setMessage({ text: err.response?.data?.message || 'Failed to update leave status', type: 'error' });
    } finally {
      setActionProcessing(null);
    }
  };

  const handleUpdateTimesheetStatus = async (timesheetId: string, status: 'Approved' | 'Rejected') => {
    setActionProcessing(`ts-${timesheetId}`);
    setMessage(null);
    try {
      await PortalApiService.updateSubordinateTimesheetStatus(timesheetId, status);
      setMessage({ text: `Timesheet entry ${status.toLowerCase()} successfully!`, type: 'success' });
      setTimesheets((prev) => prev.map((t) => (t.id === timesheetId ? { ...t, status } : t)));
    } catch (err: any) {
      setMessage({ text: err.response?.data?.message || 'Failed to update timesheet status', type: 'error' });
    } finally {
      setActionProcessing(null);
    }
  };

  // KPIs
  const totalSubsCount = subordinates.length;
  const clockedInTodayCount = subordinates.filter(
    (s) => s.todayAttendance?.checkIn && !s.todayAttendance?.checkOut
  ).length;
  const pendingLeavesCount = leaves.filter((l) => l.status === 'Pending').length;
  const pendingTimesheetsCount = timesheets.filter((t) => t.status === 'Submitted').length;

  // Filtered lists
  const filteredSubordinates = subordinates.filter((s) => {
    const q = searchQuery.toLowerCase();
    return (
      s.name.toLowerCase().includes(q) ||
      s.email.toLowerCase().includes(q) ||
      s.department.toLowerCase().includes(q) ||
      s.designation.toLowerCase().includes(q)
    );
  });

  const filteredClockins = clockins.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.employeeName?.toLowerCase().includes(q) ||
      c.department?.toLowerCase().includes(q) ||
      c.date.includes(q);
    const matchesDate = !selectedDate || c.date === selectedDate;
    return matchesSearch && matchesDate;
  });

  const filteredTimesheets = timesheets.filter((t) => {
    const matchesSearch =
      t.employeeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.projectName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.taskSummary?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = timesheetStatusFilter === 'All' || t.status === timesheetStatusFilter;
    const matchesDate = !selectedDate || t.date === selectedDate;
    return matchesSearch && matchesStatus && matchesDate;
  });

  const filteredLeaves = leaves.filter((l) => {
    const matchesSearch =
      l.employeeName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.reason?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      l.leaveType?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = leaveStatusFilter === 'All' || l.status === leaveStatusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="w-full max-w-full overflow-hidden space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-border/40 pb-6">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 flex items-center gap-1">
              <Sparkles className="h-3 w-3" /> Subordinate Scope & Manager Hub
            </span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-foreground truncate">
            My Subordinates
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Oversee your direct reportees, live clock-ins, daily timesheets, and leave approvals.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* Specific Date Filter */}
          <div className="flex items-center gap-1.5 bg-card border border-border rounded-xl px-2 py-1 shadow-xs">
            <CalendarDays className="h-4 w-4 text-indigo-500 shrink-0" />
            <span className="text-xs font-semibold text-muted-foreground hidden sm:inline">Date:</span>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="w-36 h-7 text-xs font-medium border-0 bg-transparent focus-visible:ring-0 px-1"
            />
            {selectedDate && (
              <button
                onClick={() => setSelectedDate('')}
                className="text-xs text-slate-400 hover:text-red-400 font-bold px-1 transition-colors"
                title="Clear date filter"
              >
                ✕
              </button>
            )}
          </div>

          {/* Month Filter */}
          <Input
            type="month"
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="w-36 h-9 text-xs font-medium rounded-xl"
          />

          <Button
            variant="outline"
            size="sm"
            onClick={loadData}
            disabled={loading}
            className="h-9 gap-1.5 text-xs rounded-xl"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </div>

      {/* Alert Banner */}
      {message && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-600 dark:text-rose-400'
          }`}
        >
          <div className="flex items-center gap-2">
            {message.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{message.text}</span>
          </div>
          <button onClick={() => setMessage(null)} className="text-xs hover:underline opacity-80">
            Dismiss
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full">
        <div className="bg-card border border-border/50 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Direct Subordinates</span>
            <Users className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-bold mt-2">{totalSubsCount}</p>
          <span className="text-[11px] text-muted-foreground">Reporting directly to you</span>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Active Clock-ins Today</span>
            <Clock className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-emerald-600 dark:text-emerald-400">
            {clockedInTodayCount}
          </p>
          <span className="text-[11px] text-muted-foreground">Currently on shift</span>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Pending Leaves</span>
            <Calendar className="h-4 w-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-amber-600 dark:text-amber-400">
            {pendingLeavesCount}
          </p>
          <span className="text-[11px] text-muted-foreground">Awaiting manager review</span>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-medium">Pending Timesheets</span>
            <Timer className="h-4 w-4 text-blue-500" />
          </div>
          <p className="text-2xl font-bold mt-2 text-blue-600 dark:text-blue-400">
            {pendingTimesheetsCount}
          </p>
          <span className="text-[11px] text-muted-foreground">Submissions to verify</span>
        </div>
      </div>

      {/* Tabs Control */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-border w-full min-w-0">
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto max-w-full pb-1 sm:pb-0">
          <button
            onClick={() => handleTabChange('team')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'team'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-lg'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-3.5 w-3.5" /> Subordinates List ({totalSubsCount})
          </button>

          <button
            onClick={() => handleTabChange('clockins')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'clockins'
                ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400 bg-emerald-50/50 dark:bg-emerald-950/30 rounded-t-lg'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Clock className="h-3.5 w-3.5" /> Clock-ins & Attendance ({clockins.length})
          </button>

          <button
            onClick={() => handleTabChange('timesheet')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'timesheet'
                ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/30 rounded-t-lg'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Timer className="h-3.5 w-3.5" /> Subordinates Timesheets ({timesheets.length})
          </button>

          <button
            onClick={() => handleTabChange('leave')}
            className={`px-4 py-2.5 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'leave'
                ? 'border-amber-600 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/30 rounded-t-lg'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" /> Subordinates Leaves ({leaves.length})
          </button>
        </div>

        {/* Search input */}
        <div className="relative w-full sm:w-64 shrink-0 mb-2 sm:mb-0">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search subordinates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>
      </div>

      {/* Main Tab Views */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-indigo-500" />
          <p className="text-xs text-muted-foreground">Loading subordinates portal metrics...</p>
        </div>
      ) : (
        <>
          {/* TAB 1: Subordinates List */}
          {activeTab === 'team' && (
            <div className="space-y-4">
              {filteredSubordinates.length === 0 ? (
                <div className="bg-card border border-dashed rounded-xl p-12 text-center space-y-3">
                  <UserCheck className="h-10 w-10 text-muted-foreground mx-auto" />
                  <h3 className="text-sm font-bold text-foreground">No Direct Subordinates Found</h3>
                  <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                    You currently have no direct reportees assigned with your employee ID as their manager.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filteredSubordinates.map((sub) => (
                    <div
                      key={sub.id}
                      className="bg-card border border-border/60 hover:border-indigo-500/40 transition-all rounded-xl p-5 shadow-sm flex flex-col justify-between space-y-4"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-12 w-12 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-bold text-base flex items-center justify-center shrink-0 shadow-md">
                          {sub.firstName[0]}
                          {sub.lastName[0]}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1">
                            <h3 className="font-bold text-sm text-foreground truncate">{sub.name}</h3>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                sub.status === 'Active'
                                  ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                  : 'bg-muted text-muted-foreground'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                            <Briefcase className="h-3 w-3 shrink-0" /> {sub.designation}
                          </p>
                          <p className="text-[11px] text-muted-foreground flex items-center gap-1 truncate">
                            <Building2 className="h-3 w-3 shrink-0" /> {sub.department}
                          </p>
                        </div>
                      </div>

                      {/* Details & Status */}
                      <div className="border-t border-border/40 pt-3 space-y-2 text-xs">
                        <div className="flex items-center justify-between text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <Mail className="h-3.5 w-3.5" /> {sub.email}
                          </span>
                        </div>
                        {sub.phone && (
                          <div className="flex items-center justify-between text-muted-foreground">
                            <span className="flex items-center gap-1.5">
                              <Phone className="h-3.5 w-3.5" /> {sub.phone}
                            </span>
                          </div>
                        )}

                        <div className="flex items-center justify-between pt-1 text-[11px]">
                          <span className="text-muted-foreground">Today's Clock:</span>
                          {sub.todayAttendance?.checkIn ? (
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                              <Clock className="h-3 w-3" /> Clocked In ({sub.todayAttendance.checkIn})
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Not clocked in</span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: Subordinates Clock-ins */}
          {activeTab === 'clockins' && (
            <div className="space-y-4">
              {/* Filter Toolbar for Clock-ins */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-card p-3 rounded-xl border border-border">
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="h-4 w-4 text-emerald-500 shrink-0" />
                  <span className="text-xs font-bold text-foreground">Filter by Date:</span>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-36 h-8 text-xs font-medium rounded-lg"
                  />
                  <button
                    onClick={() => setSelectedDate(new Date().toISOString().substring(0, 10))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 text-muted-foreground transition-all"
                  >
                    Today
                  </button>
                  <button
                    onClick={() => {
                      const d = new Date();
                      d.setDate(d.getDate() - 1);
                      setSelectedDate(d.toISOString().substring(0, 10));
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 text-muted-foreground transition-all"
                  >
                    Yesterday
                  </button>
                  {selectedDate && (
                    <button
                      onClick={() => setSelectedDate('')}
                      className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                    >
                      Clear Date Filter
                    </button>
                  )}
                </div>

                {selectedDate && (
                  <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                    Filtered Date: {selectedDate}
                  </span>
                )}
              </div>

              <div className="bg-card border border-border/60 rounded-xl overflow-hidden shadow-sm">
                <div className="p-4 border-b border-border flex items-center justify-between bg-muted/20">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Clock className="h-4 w-4 text-emerald-500" /> Attendance & Clock-in Logs
                  </h3>
                  <span className="text-xs text-muted-foreground">
                    {selectedDate ? `Showing logs for ${selectedDate}` : `Showing logs for ${selectedMonth}`}
                  </span>
                </div>

                {filteredClockins.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <Clock className="h-8 w-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">
                      No clock-in records found for subordinates in this month.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/40 border-b border-border font-semibold text-muted-foreground uppercase text-[10px]">
                        <tr>
                          <th className="py-3 px-4">Subordinate</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Check-In</th>
                          <th className="py-3 px-4">Check-Out</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Work Minutes</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {filteredClockins.map((att) => (
                          <tr key={att.id} className="hover:bg-muted/30">
                            <td className="py-3 px-4">
                              <div className="font-bold text-foreground">{att.employeeName}</div>
                              <div className="text-[11px] text-muted-foreground">
                                {att.department} • {att.designation}
                              </div>
                            </td>
                            <td className="py-3 px-4 font-mono">{att.date}</td>
                            <td className="py-3 px-4">
                              {att.checkIn ? (
                                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                  {att.checkIn}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              {att.checkOut ? (
                                <span className="font-semibold text-blue-600 dark:text-blue-400">
                                  {att.checkOut}
                                </span>
                              ) : (
                                <span className="text-muted-foreground">—</span>
                              )}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  att.status === 'Present'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : att.status === 'Late'
                                    ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                {att.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right font-mono font-medium">
                              {att.totalWorkMinutes ? `${Math.floor(att.totalWorkMinutes / 60)}h ${att.totalWorkMinutes % 60}m` : '0h 0m'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: Subordinates Timesheets */}
          {activeTab === 'timesheet' && (
            <div className="space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-card p-3 rounded-xl border border-border">
                {/* Status Filter */}
                <div className="flex flex-wrap items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-xs font-bold">Filter Status:</span>
                  {['All', 'Submitted', 'Approved', 'Rejected'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setTimesheetStatusFilter(status)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        timesheetStatusFilter === status
                          ? 'bg-blue-600 text-white'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>

                {/* Date Filter */}
                <div className="flex items-center gap-2 pt-2 md:pt-0 border-t md:border-t-0 border-border">
                  <CalendarDays className="h-4 w-4 text-blue-500 shrink-0" />
                  <span className="text-xs font-bold">Date:</span>
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-36 h-8 text-xs font-medium rounded-lg"
                  />
                  <button
                    onClick={() => setSelectedDate(new Date().toISOString().substring(0, 10))}
                    className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-muted hover:bg-muted/80 text-muted-foreground transition-all"
                  >
                    Today
                  </button>
                  {selectedDate && (
                    <button
                      onClick={() => setSelectedDate('')}
                      className="px-2 py-1 rounded-lg text-xs font-semibold text-rose-500 hover:bg-rose-500/10 transition-all"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="bg-card border border-border/60 rounded-xl overflow-hidden shadow-sm">
                {filteredTimesheets.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <Timer className="h-8 w-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">
                      No timesheet entries found matching filter.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/40 border-b border-border font-semibold text-muted-foreground uppercase text-[10px]">
                        <tr>
                          <th className="py-3 px-4">Subordinate</th>
                          <th className="py-3 px-4">Date</th>
                          <th className="py-3 px-4">Project</th>
                          <th className="py-3 px-4">Task Summary</th>
                          <th className="py-3 px-4 text-center">Hours</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {filteredTimesheets.map((ts) => (
                          <tr key={ts.id} className="hover:bg-muted/30">
                            <td className="py-3 px-4">
                              <div className="font-bold text-foreground">{ts.employeeName}</div>
                              <div className="text-[11px] text-muted-foreground">{ts.department}</div>
                            </td>
                            <td className="py-3 px-4 font-mono">{ts.date}</td>
                            <td className="py-3 px-4 font-semibold text-indigo-600 dark:text-indigo-400">
                              {ts.projectName}
                            </td>
                            <td className="py-3 px-4 max-w-xs truncate text-muted-foreground">
                              {ts.taskSummary}
                            </td>
                            <td className="py-3 px-4 text-center font-bold font-mono">
                              {ts.hoursWorked} hrs
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  ts.status === 'Approved'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : ts.status === 'Rejected'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {ts.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              {ts.status !== 'Approved' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateTimesheetStatus(ts.id, 'Approved')}
                                  disabled={actionProcessing === `ts-${ts.id}`}
                                  className="h-7 text-[11px] font-semibold text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                                </Button>
                              )}
                              {ts.status !== 'Rejected' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateTimesheetStatus(ts.id, 'Rejected')}
                                  disabled={actionProcessing === `ts-${ts.id}`}
                                  className="h-7 text-[11px] font-semibold text-rose-600 border-rose-500/40 hover:bg-rose-500/10"
                                >
                                  <XCircle className="h-3 w-3 mr-1" /> Reject
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: Subordinates Leaves */}
          {activeTab === 'leave' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-4 bg-card p-3 rounded-xl border border-border">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-bold">Filter Status:</span>
                  {['All', 'Pending', 'Approved', 'Rejected'].map((status) => (
                    <button
                      key={status}
                      onClick={() => setLeaveStatusFilter(status)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all ${
                        leaveStatusFilter === status
                          ? 'bg-amber-600 text-white'
                          : 'bg-muted hover:bg-muted/80 text-muted-foreground'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-card border border-border/60 rounded-xl overflow-hidden shadow-sm">
                {filteredLeaves.length === 0 ? (
                  <div className="p-12 text-center space-y-2">
                    <Calendar className="h-8 w-8 text-muted-foreground mx-auto" />
                    <p className="text-xs text-muted-foreground">
                      No subordinate leave applications found matching filter.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-muted/40 border-b border-border font-semibold text-muted-foreground uppercase text-[10px]">
                        <tr>
                          <th className="py-3 px-4">Subordinate</th>
                          <th className="py-3 px-4">Leave Type</th>
                          <th className="py-3 px-4">Date Range</th>
                          <th className="py-3 px-4 text-center">Days</th>
                          <th className="py-3 px-4">Reason</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border/40">
                        {filteredLeaves.map((leave) => (
                          <tr key={leave.id} className="hover:bg-muted/30">
                            <td className="py-3 px-4">
                              <div className="font-bold text-foreground">{leave.employeeName}</div>
                              <div className="text-[11px] text-muted-foreground">{leave.department}</div>
                            </td>
                            <td className="py-3 px-4 font-semibold text-amber-600 dark:text-amber-400">
                              {leave.leaveType}
                            </td>
                            <td className="py-3 px-4 font-mono">
                              {leave.startDate} to {leave.endDate}
                            </td>
                            <td className="py-3 px-4 text-center font-bold">
                              {leave.totalDays || 1} day(s)
                            </td>
                            <td className="py-3 px-4 max-w-xs truncate text-muted-foreground">
                              {leave.reason || '—'}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                  leave.status === 'Approved'
                                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                    : leave.status === 'Rejected'
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                                }`}
                              >
                                {leave.status}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-right space-x-2">
                              {leave.status !== 'Approved' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateLeaveStatus(leave.id, 'Approved')}
                                  disabled={actionProcessing === `leave-${leave.id}`}
                                  className="h-7 text-[11px] font-semibold text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10"
                                >
                                  <CheckCircle2 className="h-3 w-3 mr-1" /> Approve
                                </Button>
                              )}
                              {leave.status !== 'Rejected' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleUpdateLeaveStatus(leave.id, 'Rejected')}
                                  disabled={actionProcessing === `leave-${leave.id}`}
                                  className="h-7 text-[11px] font-semibold text-rose-600 border-rose-500/40 hover:bg-rose-500/10"
                                >
                                  <XCircle className="h-3 w-3 mr-1" /> Reject
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
