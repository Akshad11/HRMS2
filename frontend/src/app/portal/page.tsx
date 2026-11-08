'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { PortalApiService, PortalDashboard } from '@/services/PortalApiService';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import {
  Clock,
  Calendar,
  Package,
  HelpCircle,
  CheckCircle2,
  DollarSign,
  Users,
  ShieldAlert,
  HardDrive,
  Megaphone,
  Plus,
  Play,
  Square,
  ArrowRight,
  Sparkles,
  Timer,
} from 'lucide-react';
import Link from 'next/link';

export default function EmployeeDashboardPage() {
  const { user } = useUserStore();
  const addToast = useNotificationStore((state) => state.addToast);

  const [dashboard, setDashboard] = useState<PortalDashboard | null>(null);
  const [isClocking, setIsClocking] = useState(false);

  const fetchDashboardData = () => {
    PortalApiService.getDashboard()
      .then(setDashboard)
      .catch(() => {
        // Fallback default structure
        setDashboard({
          attendance: { clockedIn: false, status: 'Not Marked' },
          leaveBalance: { casual: 0, sick: 0, earned: 0, totalRemaining: 0 },
          assignedAssetsCount: 0,
          recentTickets: [],
          announcements: [],
          pendingApprovalsCount: 0,
        });
      });
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const handleClockIn = async () => {
    setIsClocking(true);
    try {
      await PortalApiService.clockIn();
      addToast({ type: 'success', title: 'Clocked In', message: 'Work session started successfully.' });
      fetchDashboardData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Clock In Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  const handleClockOut = async () => {
    setIsClocking(true);
    try {
      await PortalApiService.clockOut();
      addToast({ type: 'success', title: 'Clocked Out', message: 'Work session ended for today.' });
      fetchDashboardData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Clock Out Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="p-4 sm:p-6 md:p-8 rounded-3xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Unified Permission Portal</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight">
            Welcome back, {user?.name || 'Team Member'}!
          </h1>
          <p className="text-xs text-indigo-200">
            Your workspace is customized dynamically based on your granted backend permissions.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
          <HasPermission permission="leave.apply">
            <Link href="/portal/leave" className="w-full sm:w-auto">
              <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 rounded-xl w-full sm:w-auto justify-center">
                <Plus className="h-3.5 w-3.5" />
                Apply Leave
              </Button>
            </Link>
          </HasPermission>
          <HasPermission permission="helpdesk.create">
            <Link href="/portal/helpdesk" className="w-full sm:w-auto">
              <Button size="sm" variant="outline" className="border-indigo-700 text-indigo-200 hover:bg-indigo-900/40 text-xs font-bold rounded-xl w-full sm:w-auto justify-center">
                Create Ticket
              </Button>
            </Link>
          </HasPermission>
        </div>
      </div>

      {/* Dynamic Grid of Permission-Gated Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* 1. Attendance & Clock Widget */}
        <HasPermission permission="attendance.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-400">
                  <Clock className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-white">Attendance Clock</h3>
                    {dashboard?.attendance?.isOvernight && (
                      <span className="text-[10px] bg-purple-500/20 text-purple-300 border border-purple-500/30 px-1.5 py-0.5 rounded font-mono font-semibold">
                        🌙 Overnight
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Status:{' '}
                    <span
                      className={`font-bold ${
                        (dashboard?.attendance as any)?.currentStatus === 'CLOCKED_IN'
                          ? 'text-emerald-400'
                          : (dashboard?.attendance as any)?.currentStatus === 'ON_BREAK'
                          ? 'text-amber-400'
                          : 'text-slate-400'
                      }`}
                    >
                      {(dashboard?.attendance as any)?.currentStatus === 'CLOCKED_IN'
                        ? 'Clocked In'
                        : (dashboard?.attendance as any)?.currentStatus === 'ON_BREAK'
                        ? 'On Break'
                        : 'Clocked Out'}
                    </span>
                    {dashboard?.attendance?.isOvernight && (
                      <span className="text-slate-500 ml-1">({dashboard.attendance.date})</span>
                    )}
                  </p>
                </div>
              </div>
              <Link href="/portal/attendance">
                <Button variant="ghost" size="sm" className="h-7 text-[11px] text-indigo-400 hover:bg-slate-800">
                  Terminal →
                </Button>
              </Link>
            </div>

            <div className="p-3 bg-slate-950/80 rounded-xl border border-slate-800 text-xs space-y-1.5 font-mono">
              <div className="flex justify-between text-slate-400">
                <span>Check In:</span>
                <span className="text-emerald-400 font-bold">{dashboard?.attendance?.checkIn || '--:--'}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Check Out:</span>
                <span className="text-rose-400 font-bold">{dashboard?.attendance?.checkOut || '--:--'}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-slate-800 text-[11px] text-amber-300">
                <span className="flex items-center gap-1 font-sans font-bold">
                  Lunch Break:
                </span>
                <span className="font-bold text-[10px] text-amber-200">
                  {(dashboard?.attendance as any)?.lunchBreakTime || 'Flexible (Take anytime • 60 min allocated)'}
                </span>
              </div>
            </div>

            <HasPermission permission="attendance.record">
              <div className="flex flex-col gap-2">
                {(dashboard?.attendance as any)?.currentStatus === 'CLOCKED_OUT' && (
                  <Button
                    onClick={handleClockIn}
                    disabled={isClocking}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" /> Clock In
                  </Button>
                )}

                {(dashboard?.attendance as any)?.currentStatus === 'CLOCKED_IN' && (
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      onClick={async () => {
                        setIsClocking(true);
                        try {
                          await PortalApiService.startBreak('LUNCH');
                          addToast({ type: 'info', title: 'Lunch Break Started', message: 'Enjoy your break!' });
                          fetchDashboardData();
                        } catch (e: any) {
                          addToast({ type: 'error', title: 'Error', message: e.message });
                        } finally {
                          setIsClocking(false);
                        }
                      }}
                      disabled={isClocking}
                      className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                    >
                      Lunch Break
                    </Button>
                    <Button
                      onClick={handleClockOut}
                      disabled={isClocking}
                      className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                    >
                      <Square className="h-3.5 w-3.5" /> Clock Out
                    </Button>
                  </div>
                )}

                {(dashboard?.attendance as any)?.currentStatus === 'ON_BREAK' && (
                  <Button
                    onClick={async () => {
                      setIsClocking(true);
                      try {
                        await PortalApiService.endBreak();
                        addToast({ type: 'success', title: 'Break Ended', message: 'Resumed work session.' });
                        fetchDashboardData();
                      } catch (e: any) {
                        addToast({ type: 'error', title: 'Error', message: e.message });
                      } finally {
                        setIsClocking(false);
                      }
                    }}
                    disabled={isClocking}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[38px] rounded-xl animate-bounce"
                  >
                    <Play className="h-3.5 w-3.5" /> End Break & Resume Work
                  </Button>
                )}
              </div>
            </HasPermission>
          </div>
        </HasPermission>

        {/* 2. Leave Balance Summary */}
        <HasPermission permission="leave.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-600/20 text-purple-400">
                <Calendar className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Leave Quota</h3>
                <p className="text-[11px] text-slate-400">
                  Total Remaining: <span className="text-purple-400 font-bold">{dashboard?.leaveBalance?.totalRemaining ?? 0} Days</span>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Casual</span>
                <span className="text-sm font-extrabold text-white">{dashboard?.leaveBalance?.casual ?? 0}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Sick</span>
                <span className="text-sm font-extrabold text-white">{dashboard?.leaveBalance?.sick ?? 0}</span>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                <span className="text-[10px] text-slate-400 uppercase font-bold block">Earned</span>
                <span className="text-sm font-extrabold text-white">{dashboard?.leaveBalance?.earned ?? 0}</span>
              </div>
            </div>

            <Link href="/portal/leave" className="text-xs font-bold text-purple-400 hover:underline flex items-center justify-end gap-1">
              View Leave History <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 3. Assigned Assets */}
        <HasPermission permission="asset.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-600/20 text-cyan-400">
                <Package className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Assigned Assets</h3>
                <p className="text-[11px] text-slate-400">Hardware & devices allocated</p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 flex items-center justify-between text-xs">
              <span className="text-slate-400 font-bold">Active Devices:</span>
              <span className="text-lg font-extrabold text-cyan-400">{dashboard?.assignedAssetsCount ?? 0} Items</span>
            </div>

            <Link href="/portal/assets" className="text-xs font-bold text-cyan-400 hover:underline flex items-center justify-end gap-1">
              Request Hardware <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 4. Support Helpdesk */}
        <HasPermission permission="helpdesk.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-600/20 text-amber-400">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Support Helpdesk</h3>
                <p className="text-[11px] text-slate-400">IT & HR ticket tracking</p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-slate-300">
              {dashboard?.recentTickets.length ? (
                <p>Active Ticket: <strong className="text-white">{dashboard.recentTickets[0].subject}</strong></p>
              ) : (
                <p className="text-slate-400">No active support tickets pending.</p>
              )}
            </div>

            <Link href="/portal/helpdesk" className="text-xs font-bold text-amber-400 hover:underline flex items-center justify-end gap-1">
              Open Helpdesk Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 5. Payroll & Salary (Guarded by payroll.view) */}
        <HasPermission permission="payroll.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-emerald-600/20 text-emerald-400">
                <DollarSign className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Payroll & Payslips</h3>
                <p className="text-[11px] text-slate-400">CTC breakdown & tax receipts</p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs flex justify-between">
              <span className="text-slate-400">Latest Payslip:</span>
              <span className="text-emerald-400 font-bold">Processed & Ready</span>
            </div>

            <Link href="/portal/payroll" className="text-xs font-bold text-emerald-400 hover:underline flex items-center justify-end gap-1">
              Download Payslips <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 6. Timesheet */}
        <HasPermission permission="timesheet.view">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-teal-600/20 text-teal-400">
                <Timer className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Daily Timesheets</h3>
                <p className="text-[11px] text-slate-400">Project tasks & hour logging</p>
              </div>
            </div>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs flex justify-between">
              <span className="text-slate-400">Monthly Log:</span>
              <span className="text-teal-400 font-bold">Track & Submit</span>
            </div>

            <Link href="/portal/timesheet" className="text-xs font-bold text-teal-400 hover:underline flex items-center justify-end gap-1">
              Open Timesheets <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 6. Pending Approvals (Visible if user has approval permissions) */}
        <HasPermission anyPermission={['approvals.view', 'leave.approve', 'attendance.approve', 'timesheet.approve']}>
          <div className="bg-slate-900 border border-indigo-950 rounded-2xl p-5 space-y-4 flex flex-col justify-between shadow-lg">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-indigo-600/30 text-indigo-400">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Pending Approvals</h3>
                <p className="text-[11px] text-slate-400">Manager approval queue</p>
              </div>
            </div>

            <div className="p-3 bg-indigo-950/40 rounded-xl border border-indigo-900/50 flex justify-between items-center text-xs">
              <span className="text-indigo-200 font-bold">Requires Action:</span>
              <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-extrabold text-xs">
                {dashboard?.pendingApprovalsCount ?? 0} Pending
              </span>
            </div>

            <Link href="/portal/approvals" className="text-xs font-bold text-indigo-400 hover:underline flex items-center justify-end gap-1">
              Open Approval Hub <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </HasPermission>

        {/* 7. Departmental Operations (HR, Legal, IT) */}
        <HasPermission permission="hr.manage">
          <div className="bg-slate-900 border border-blue-900/60 rounded-2xl p-5 space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-blue-400 font-bold text-xs">
              <Users className="h-4 w-4" />
              <span>HR Operations Hub</span>
            </div>
            <p className="text-xs text-slate-300">Employee Directory, Onboarding & Management unlocked by your permission map.</p>
            <Link href="/portal/hr" className="text-xs font-bold text-blue-400 hover:underline block pt-2">
              Launch HR Portal →
            </Link>
          </div>
        </HasPermission>

        <HasPermission anyPermission={['legal.contracts', 'legal.manage']}>
          <div className="bg-slate-900 border border-rose-900/60 rounded-2xl p-5 space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-rose-400 font-bold text-xs">
              <ShieldAlert className="h-4 w-4" />
              <span>Legal & Compliance Hub</span>
            </div>
            <p className="text-xs text-slate-300">NDAs, Contracts, Case Tracking & Regulatory Compliance unlocked.</p>
            <Link href="/portal/legal" className="text-xs font-bold text-rose-400 hover:underline block pt-2">
              Launch Legal Portal →
            </Link>
          </div>
        </HasPermission>

        <HasPermission anyPermission={['it.manage', 'asset.assign']}>
          <div className="bg-slate-900 border border-cyan-900/60 rounded-2xl p-5 space-y-3 shadow-lg">
            <div className="flex items-center gap-2 text-cyan-400 font-bold text-xs">
              <HardDrive className="h-4 w-4" />
              <span>IT Infrastructure Hub</span>
            </div>
            <p className="text-xs text-slate-300">Device Allocations, VPN Access & Hardware Inventory unlocked.</p>
            <Link href="/portal/it" className="text-xs font-bold text-cyan-400 hover:underline block pt-2">
              Launch IT Portal →
            </Link>
          </div>
        </HasPermission>
      </div>

      {/* Broadcast Announcements Feed */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-lg">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Megaphone className="h-5 w-5 text-indigo-400" />
          <h3 className="text-sm font-bold text-white">Company Announcements</h3>
        </div>

        <div className="space-y-3">
          {dashboard?.announcements.map((anc) => (
            <div key={anc.id} className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
              <h4 className="text-xs font-bold text-white">{anc.title}</h4>
              <p className="text-xs text-slate-400">{anc.content}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
