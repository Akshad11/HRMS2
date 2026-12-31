'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { PortalApiService } from '@/services/PortalApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { HasPermission } from '@/components/shared/PermissionGuard';
import {
  Clock,
  Play,
  Square,
  Utensils,
  Coffee,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Timer,
  History,
  Briefcase,
  Layers,
  Users,
} from 'lucide-react';

function formatMinutes(mins: number = 0): string {
  if (!mins || mins <= 0) return '0h 0m';
  const hours = Math.floor(mins / 60);
  const minutes = mins % 60;
  if (hours === 0) return `${minutes}m`;
  return `${hours}h ${minutes}m`;
}

export default function AttendancePage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [dashboard, setDashboard] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [regularizations, setRegularizations] = useState<any[]>([]);
  const [isClocking, setIsClocking] = useState(false);
  const [nowTime, setNowTime] = useState<number>(Date.now());
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [regForm, setRegForm] = useState({ date: new Date().toISOString().split('T')[0], checkIn: '09:00', checkOut: '18:00', reason: '' });
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  const loadAttendanceData = async () => {
    try {
      const [dash, hist, regs] = await Promise.all([
        PortalApiService.getDashboard(),
        PortalApiService.getAttendanceHistory(),
        PortalApiService.getMyRegularizations().catch(() => []),
      ]);
      setDashboard(dash);
      setHistory(hist);
      setRegularizations(Array.isArray(regs) ? regs : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAttendanceData();
  }, []);

  // Timer tick for real-time live clock calculation during active sessions
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTime(Date.now());
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const getGeoPosition = (): Promise<{ latitude?: number; longitude?: number }> => {
    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        return resolve({});
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        () => resolve({}),
        { enableHighAccuracy: true, timeout: 4000 }
      );
    });
  };

  const handleClockIn = async () => {
    setIsClocking(true);
    try {
      const geo = await getGeoPosition();
      await PortalApiService.clockIn(geo);
      addToast({ type: 'success', title: 'Clocked In', message: geo.latitude ? 'Work session started with geo-tag.' : 'Work session started successfully.' });
      await loadAttendanceData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Clock In Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  const handleRequestRegularization = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regForm.date || !regForm.reason.trim()) return;
    setIsSubmittingReg(true);
    try {
      await PortalApiService.requestRegularization(regForm);
      addToast({ type: 'success', title: 'Request Submitted', message: 'Your attendance regularisation request has been sent for approval.' });
      setIsRegModalOpen(false);
      setRegForm({ date: new Date().toISOString().split('T')[0], checkIn: '09:00', checkOut: '18:00', reason: '' });
      await loadAttendanceData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Submission Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsSubmittingReg(false);
    }
  };

  const handleClockOut = async () => {
    setIsClocking(true);
    try {
      await PortalApiService.clockOut();
      addToast({ type: 'success', title: 'Clocked Out', message: 'Work session ended. Total daily hours saved.' });
      await loadAttendanceData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Clock Out Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  const handleStartBreak = async (type: 'LUNCH' | 'SHORT_BREAK') => {
    setIsClocking(true);
    try {
      await PortalApiService.startBreak(type);
      addToast({
        type: 'info',
        title: `${type === 'LUNCH' ? 'Lunch Break' : 'Short Break'} Started`,
        message: 'Enjoy your break. Click End Break when you return.',
      });
      await loadAttendanceData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Break Start Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  const handleEndBreak = async () => {
    setIsClocking(true);
    try {
      await PortalApiService.endBreak();
      addToast({ type: 'success', title: 'Break Ended', message: 'Welcome back! Work session resumed.' });
      await loadAttendanceData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'End Break Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsClocking(false);
    }
  };

  const currentStatus = dashboard?.attendance?.currentStatus || (dashboard?.attendance?.clockedIn ? 'CLOCKED_IN' : 'CLOCKED_OUT');
  const todaySessions: any[] = dashboard?.attendance?.sessions || [];
  const todayBreaks: any[] = dashboard?.attendance?.breaks || [];

  // Compute live real-time gross work minutes across completed & ongoing active sessions
  let totalWorkMins = 0;
  for (const sess of todaySessions) {
    if (sess.durationMinutes && sess.durationMinutes > 0) {
      totalWorkMins += sess.durationMinutes;
    } else if (sess.checkInIso) {
      const startMs = new Date(sess.checkInIso).getTime();
      if (!isNaN(startMs) && nowTime > startMs) {
        totalWorkMins += Math.floor((nowTime - startMs) / 60000);
      }
    }
  }

  // Compute live real-time total break minutes across completed & ongoing active breaks
  let totalBreakMins = 0;
  for (const brk of todayBreaks) {
    if (brk.durationMinutes && brk.durationMinutes > 0) {
      totalBreakMins += brk.durationMinutes;
    } else if (brk.breakStartIso) {
      const startMs = new Date(brk.breakStartIso).getTime();
      if (!isNaN(startMs) && nowTime > startMs) {
        totalBreakMins += Math.floor((nowTime - startMs) / 60000);
      }
    }
  }

  const netMins = Math.max(0, totalWorkMins - totalBreakMins);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Time & Attendance Terminal"
          description="Assigned shift tracking, multi-session clock-in/out, lunch & short break logging, and daily hours history."
        />
        <HasPermission anyPermission={['hr.manage', 'attendance.view_all', 'admin.full_access']}>
          <Link
            href="/portal/hr/attendance?tab=records"
            className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 hover:from-indigo-500 hover:to-purple-500 text-white font-bold text-xs px-4 py-2.5 rounded-2xl shadow-lg border border-indigo-500/30 transition-all shrink-0 w-full sm:w-auto cursor-pointer"
          >
            <Users className="h-4 w-4" />
            Everyone&apos;s Attendance & Timesheets
          </Link>
        </HasPermission>
      </div>

      {/* Main Terminal Widget */}
      <div className="p-4 sm:p-6 md:p-8 bg-slate-900 border border-slate-800 rounded-3xl space-y-6 shadow-2xl">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-start sm:items-center gap-3.5 sm:gap-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-600/20 border border-indigo-500/30 text-indigo-400 font-bold flex items-center justify-center shrink-0">
              <Clock className="h-6 w-6 sm:h-7 sm:w-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                <h3 className="text-base sm:text-lg font-extrabold text-white">Daily Attendance Control</h3>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold font-mono border ${
                    currentStatus === 'CLOCKED_IN'
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30 animate-pulse'
                      : currentStatus === 'ON_BREAK'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/30 animate-pulse'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  {currentStatus === 'CLOCKED_IN' ? '● CLOCKED IN' : currentStatus === 'ON_BREAK' ? '☕ ON BREAK' : '○ CLOCKED OUT'}
                </span>
                {dashboard?.attendance?.isOvernight && (
                  <span className="px-3 py-1 rounded-full text-xs font-bold font-mono border bg-purple-500/20 text-purple-300 border-purple-500/30 flex items-center gap-1.5 shadow-sm animate-pulse">
                    <span>🌙</span> OVERNIGHT SHIFT ({dashboard.attendance.date})
                  </span>
                )}
              </div>
              <div className="text-xs text-slate-400 mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1.5">
                <span>Shift Schedule: <strong className="text-white font-mono">{dashboard?.attendance?.shiftHours || '09:00 AM - 06:00 PM'}</strong> ({dashboard?.attendance?.shiftName || 'General Shift'})</span>
                <span className="text-amber-300 font-semibold flex items-center gap-1.5 bg-amber-500/10 px-2.5 py-0.5 rounded-lg border border-amber-500/30">
                  <Utensils className="h-3.5 w-3.5 text-amber-400" />
                  Lunch Break: <strong className="font-mono text-amber-200">{dashboard?.attendance?.lunchBreakTime || 'Flexible (Take anytime • 60 min allocated)'}</strong>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons Terminal */}
          <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
            {currentStatus === 'CLOCKED_OUT' && (
              <Button
                onClick={handleClockIn}
                disabled={isClocking}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg"
              >
                <Play className="h-4 w-4" /> Clock In
              </Button>
            )}

            {currentStatus === 'CLOCKED_IN' && (
              <>
                <Button
                  onClick={() => handleStartBreak('LUNCH')}
                  disabled={isClocking}
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-2 min-h-[42px] px-4 rounded-xl"
                >
                  <Utensils className="h-4 w-4" /> Start Lunch Break
                </Button>
                <Button
                  onClick={() => handleStartBreak('SHORT_BREAK')}
                  disabled={isClocking}
                  variant="outline"
                  className="border-slate-700 text-slate-200 hover:bg-slate-800 font-bold text-xs gap-2 min-h-[42px] px-4 rounded-xl"
                >
                  <Coffee className="h-4 w-4 text-amber-400" /> Short Break
                </Button>
                <Button
                  onClick={handleClockOut}
                  disabled={isClocking}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-2 min-h-[42px] px-5 rounded-xl shadow-lg"
                >
                  <Square className="h-4 w-4" /> Clock Out
                </Button>
              </>
            )}

            {currentStatus === 'ON_BREAK' && (
              <>
                <Button
                  onClick={handleEndBreak}
                  disabled={isClocking}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg animate-bounce"
                >
                  <Play className="h-4 w-4" /> End Break & Resume Work
                </Button>
                <Button
                  onClick={handleClockOut}
                  disabled={isClocking}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-2 min-h-[42px] px-4 rounded-xl"
                >
                  <Square className="h-4 w-4" /> Clock Out for Day
                </Button>
              </>
            )}
          </div>
        </div>

        {/* Summary Hours Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Gross Work Hours</p>
            <p className="text-xl font-mono font-extrabold text-white">{formatMinutes(totalWorkMins)}</p>
            <p className="text-[10px] text-slate-500">{todaySessions.length} session(s) recorded today</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Total Break Time</p>
            <p className="text-xl font-mono font-extrabold text-amber-400">{formatMinutes(totalBreakMins)}</p>
            <p className="text-[10px] text-slate-500">{todayBreaks.length} break(s) taken today</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-1">
            <p className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Net Active Working Hours</p>
            <p className="text-xl font-mono font-extrabold text-emerald-400">{formatMinutes(netMins)}</p>
            <p className="text-[10px] text-slate-500">Gross time minus break durations</p>
          </div>
        </div>

        {/* Today's Multi-Session & Break Timeline */}
        {(todaySessions.length > 0 || todayBreaks.length > 0) && (
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 flex items-center gap-2">
              <History className="h-3.5 w-3.5 text-indigo-400" />
              {dashboard?.attendance?.isOvernight
                ? `Active Overnight Shift Punch Sessions & Break Log (Started ${dashboard.attendance.date})`
                : "Today's Punch Sessions & Break Log"}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {todaySessions.map((sess: any, idx: number) => {
                let sessionMins = sess.durationMinutes || 0;
                if (!sess.checkOut && sess.checkInIso) {
                  const startMs = new Date(sess.checkInIso).getTime();
                  if (!isNaN(startMs) && nowTime > startMs) {
                    sessionMins = Math.floor((nowTime - startMs) / 60000);
                  }
                }

                return (
                  <div key={sess.id || idx} className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-white">Work Session #{idx + 1}</p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {sess.checkIn} → {sess.checkOut || 'Active Now'}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-emerald-400">
                      {sessionMins > 0 ? formatMinutes(sessionMins) : 'In Progress'}
                    </span>
                  </div>
                );
              })}

              {todayBreaks.map((brk: any, idx: number) => {
                let breakMins = brk.durationMinutes || 0;
                if (!brk.breakEnd && brk.breakStartIso) {
                  const startMs = new Date(brk.breakStartIso).getTime();
                  if (!isNaN(startMs) && nowTime > startMs) {
                    breakMins = Math.floor((nowTime - startMs) / 60000);
                  }
                }

                return (
                  <div key={brk.id || idx} className="p-3 rounded-xl bg-slate-950 border border-amber-900/40 flex items-center justify-between">
                    <div>
                      <p className="font-bold text-amber-400 flex items-center gap-1">
                        {brk.type === 'LUNCH' ? <Utensils className="h-3 w-3" /> : <Coffee className="h-3 w-3" />}
                        {brk.type === 'LUNCH' ? 'Lunch Break' : 'Short Break'}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono">
                        {brk.breakStart} → {brk.breakEnd || 'Active Break'}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-amber-300">
                      {breakMins > 0 ? formatMinutes(breakMins) : 'On Break'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Attendance History Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-4 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-400" /> Attendance History & Logs (60 Days)
          </h3>
          <Button
            size="sm"
            onClick={() => setIsRegModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
          >
            <History className="h-3.5 w-3.5" /> Request Regularisation
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Date</th>
                <th className="p-3.5">First Check In</th>
                <th className="p-3.5">Final Check Out</th>
                <th className="p-3.5">Gross Hours</th>
                <th className="p-3.5">Break Time</th>
                <th className="p-3.5">Net Hours</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 rounded-r-xl">Regularized</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {history.map((record) => {
                const recordWork = record.totalWorkMinutes || 0;
                const recordBreak = record.totalBreakMinutes || 0;
                const recordNet = record.netWorkMinutes ?? Math.max(0, recordWork - recordBreak);

                return (
                  <tr key={record.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-mono font-bold text-white">{record.date}</td>
                    <td className="p-3.5 font-mono text-emerald-400">{record.checkIn || '--:--'}</td>
                    <td className="p-3.5 font-mono text-rose-400">{record.checkOut || '--:--'}</td>
                    <td className="p-3.5 font-mono font-bold text-white">
                      {formatMinutes(recordWork)}
                    </td>
                    <td className="p-3.5 font-mono text-amber-400">
                      {formatMinutes(recordBreak)}
                    </td>
                    <td className="p-3.5 font-mono font-bold text-emerald-400">
                      {formatMinutes(recordNet)}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {record.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      {record.regularized ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5" /> Yes</span>
                      ) : (
                        <span className="text-slate-500 font-mono">No</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {history.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-6 text-center text-slate-500">No attendance history logs recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Regularisation History */}
      {regularizations.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 space-y-3 shadow-xl">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <History className="h-4 w-4 text-amber-400" /> My Regularisation Requests
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {regularizations.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-mono font-bold text-white">{r.date} ({r.checkIn || '--'} - {r.checkOut || '--'})</p>
                  <p className="text-slate-400 mt-0.5">{r.reason}</p>
                </div>
                <Badge className={
                  r.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                  r.status === 'Rejected' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' :
                  'bg-amber-500/20 text-amber-300 border-amber-500/30'
                }>
                  {r.status}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Request Regularisation Modal */}
      {isRegModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white">Request Attendance Regularisation</h3>
              <button onClick={() => setIsRegModalOpen(false)} className="text-slate-400 hover:text-white text-sm">✕</button>
            </div>
            <form onSubmit={handleRequestRegularization} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-slate-300">Date</label>
                <input
                  type="date"
                  value={regForm.date}
                  onChange={(e) => setRegForm({ ...regForm, date: e.target.value })}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Check In</label>
                  <input
                    type="text"
                    value={regForm.checkIn}
                    onChange={(e) => setRegForm({ ...regForm, checkIn: e.target.value })}
                    placeholder="09:00 AM"
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Check Out</label>
                  <input
                    type="text"
                    value={regForm.checkOut}
                    onChange={(e) => setRegForm({ ...regForm, checkOut: e.target.value })}
                    placeholder="06:00 PM"
                    className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-slate-300">Reason</label>
                <textarea
                  value={regForm.reason}
                  onChange={(e) => setRegForm({ ...regForm, reason: e.target.value })}
                  placeholder="Missed punch / client visit / network issue..."
                  rows={3}
                  className="w-full rounded-lg bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setIsRegModalOpen(false)} className="border-slate-700 text-slate-300">Cancel</Button>
                <Button type="submit" disabled={isSubmittingReg} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                  {isSubmittingReg ? 'Submitting...' : 'Submit Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
