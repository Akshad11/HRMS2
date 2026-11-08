'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { PortalApiService, EmployeeLeaveAllocation } from '@/services/PortalApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Calendar, Plus, Clock, CheckCircle2, XCircle, ShieldCheck, HeartPulse, Award, Info } from 'lucide-react';

export default function LeavePage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [requests, setRequests] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<EmployeeLeaveAllocation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showApplyModal, setShowApplyModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const todayStr = new Date().toISOString().split('T')[0];

  const [form, setForm] = useState({
    leaveType: '',
    startDate: todayStr,
    endDate: todayStr,
    daysCount: 1,
    reason: '',
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [reqData, allocData] = await Promise.all([
        PortalApiService.getMyLeaveRequests(),
        PortalApiService.getMyLeaveAllocations(),
      ]);
      setRequests(reqData);
      setAllocations(allocData);

      if (allocData.length > 0 && !form.leaveType) {
        setForm((prev) => ({ ...prev, leaveType: allocData[0].leaveType }));
      }
    } catch (err) {
      console.error('Failed to load leave data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // Recalculate days count whenever startDate or endDate changes
  useEffect(() => {
    if (form.startDate && form.endDate) {
      const start = new Date(form.startDate);
      const end = new Date(form.endDate);
      if (!isNaN(start.getTime()) && !isNaN(end.getTime())) {
        const diffTime = end.getTime() - start.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
        setForm((prev) => ({ ...prev, daysCount: Math.max(1, diffDays) }));
      }
    }
  }, [form.startDate, form.endDate]);

  const selectedAlloc = allocations.find(
    (a) => a.leaveType.toLowerCase() === form.leaveType.toLowerCase()
  ) || allocations[0];

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.leaveType) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select a leave type.' });
      return;
    }
    setIsSubmitting(true);
    try {
      await PortalApiService.applyLeave(form);
      addToast({
        type: 'success',
        title: 'Leave Application Submitted',
        message: `Your request for ${form.daysCount} day(s) of ${form.leaveType} has been submitted for approval.`,
      });
      setShowApplyModal(false);
      setForm({
        leaveType: allocations[0]?.leaveType || 'Casual Leave',
        startDate: todayStr,
        endDate: todayStr,
        daysCount: 1,
        reason: '',
      });
      loadData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Application Failed',
        message: err.response?.data?.message || err.message || 'Could not submit leave request.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getLeaveIcon = (type: string) => {
    const lower = type.toLowerCase();
    if (lower.includes('sick') || lower.includes('medical')) return <HeartPulse className="h-5 w-5 text-rose-400" />;
    if (lower.includes('casual')) return <Calendar className="h-5 w-5 text-indigo-400" />;
    if (lower.includes('earned') || lower.includes('paid')) return <Award className="h-5 w-5 text-emerald-400" />;
    return <ShieldCheck className="h-5 w-5 text-purple-400" />;
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Leave Quotas & Management"
          description="View your allocated leave types, track remaining balances, and submit leave requests to your manager."
        />
        <Button
          onClick={() => {
            if (allocations.length > 0) {
              setForm((prev) => ({ ...prev, leaveType: allocations[0].leaveType }));
            }
            setShowApplyModal(true);
          }}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[40px] px-5 rounded-xl self-start sm:self-auto shadow-md"
        >
          <Plus className="h-4 w-4" /> Apply Leave
        </Button>
      </div>

      {/* Quota Summary Cards - DYNAMICALLY RENDERED FOR ALLOCATED LEAVE TYPES */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-indigo-400" /> Allocated Leave Quotas & Balances
        </h3>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 h-32 animate-pulse" />
            ))}
          </div>
        ) : allocations.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {allocations.map((alloc) => {
              const usedPercent = Math.min(100, Math.round((alloc.usedDays / (alloc.allocatedDays || 1)) * 100));
              return (
                <div
                  key={alloc.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 hover:border-slate-700 transition-all shadow-md"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <span className="text-xs text-slate-400 font-bold uppercase tracking-wide">
                        {alloc.leaveType}
                      </span>
                      <div className="flex items-baseline gap-2 mt-1">
                        <span className="text-3xl font-extrabold text-white">{alloc.remainingDays}</span>
                        <span className="text-xs font-semibold text-slate-400">Days Available</span>
                      </div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/50">
                      {getLeaveIcon(alloc.leaveType)}
                    </div>
                  </div>

                  {/* Visual Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
                      <div
                        className="bg-gradient-to-r from-indigo-500 to-purple-500 h-2 rounded-full transition-all duration-500"
                        style={{ width: `${usedPercent}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center text-[11px] text-slate-400">
                      <span>{alloc.usedDays} Used</span>
                      <span className="font-semibold text-slate-300">{alloc.allocatedDays} Total Allocated</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-xs">
            No specific leave quotas allocated yet. Contact your HR or Admin for quota assignments.
          </div>
        )}
      </div>

      {/* Leave Requests Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-400" /> My Leave Requests
          </h3>
          <span className="text-xs text-slate-400 font-semibold">{requests.length} Application(s)</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-xs text-slate-300">
            <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Leave Type</th>
                <th className="p-3.5">Dates</th>
                <th className="p-3.5">Duration</th>
                <th className="p-3.5">Reason</th>
                <th className="p-3.5 rounded-r-xl">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {requests.map((req) => (
                <tr key={req.id} className="hover:bg-slate-800/40 transition-colors">
                  <td className="p-3.5 font-bold text-white flex items-center gap-2">
                    {getLeaveIcon(req.leaveType)}
                    <span>{req.leaveType}</span>
                  </td>
                  <td className="p-3.5 font-mono text-slate-300">{req.startDate} to {req.endDate}</td>
                  <td className="p-3.5 font-mono font-bold text-indigo-400">{req.daysCount} Day(s)</td>
                  <td className="p-3.5 text-slate-400 max-w-xs truncate">{req.reason || '—'}</td>
                  <td className="p-3.5">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border inline-flex items-center gap-1.5 ${
                      req.status === 'Approved' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' :
                      req.status === 'Rejected' ? 'bg-rose-500/10 text-rose-400 border-rose-500/30' :
                      'bg-amber-500/10 text-amber-400 border-amber-500/30'
                    }`}>
                      {req.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                      {req.status === 'Rejected' && <XCircle className="w-3 h-3" />}
                      {req.status === 'Pending' && <Clock className="w-3 h-3" />}
                      {req.status}
                    </span>
                  </td>
                </tr>
              ))}
              {requests.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-500 italic">
                    No leave applications submitted yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Apply Leave Modal */}
      {showApplyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={() => setShowApplyModal(false)} />
          <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 shadow-2xl rounded-3xl p-6 space-y-4 z-10 text-white animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                <Plus className="h-5 w-5 text-indigo-400" /> Apply for Leave
              </h3>
              <button
                type="button"
                onClick={() => setShowApplyModal(false)}
                className="text-slate-400 hover:text-white text-xs font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleApply} className="space-y-4 text-xs">
              {/* Select Leave Type from Employee's Allocated Types */}
              <div className="space-y-1">
                <label className="font-bold text-slate-400 uppercase text-[10px]">Select Allocated Leave Type</label>
                <select
                  value={form.leaveType}
                  onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
                  className="w-full h-10 rounded-xl border border-slate-800 bg-slate-950 px-3 text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  required
                >
                  {allocations.map((alloc) => (
                    <option key={alloc.id} value={alloc.leaveType}>
                      {alloc.leaveType} ({alloc.remainingDays} Days Remaining)
                    </option>
                  ))}
                  {allocations.length === 0 && (
                    <>
                      <option value="Casual Leave">Casual Leave</option>
                      <option value="Sick Leave">Sick Leave</option>
                      <option value="Earned Leave">Earned Leave</option>
                    </>
                  )}
                </select>
              </div>

              {/* Dynamic Allocation Info Hint */}
              {selectedAlloc && (
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center gap-2.5 text-xs text-indigo-300">
                  <Info className="h-4 w-4 shrink-0 text-indigo-400" />
                  <div>
                    <p className="font-bold text-white">{selectedAlloc.leaveType} Quota</p>
                    <p className="text-[11px] text-slate-400">
                      {selectedAlloc.remainingDays} days available ({selectedAlloc.usedDays} used of {selectedAlloc.allocatedDays} allocated)
                    </p>
                  </div>
                </div>
              )}

              {/* Start & End Dates */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-400 uppercase text-[10px]">Start Date</label>
                  <Input
                    type="date"
                    value={form.startDate}
                    onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                    className="h-10 bg-slate-950 border-slate-800 text-xs text-white font-mono"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-400 uppercase text-[10px]">End Date</label>
                  <Input
                    type="date"
                    value={form.endDate}
                    onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                    className="h-10 bg-slate-950 border-slate-800 text-xs text-white font-mono"
                    required
                  />
                </div>
              </div>

              {/* Days Count */}
              <div className="space-y-1">
                <label className="font-bold text-slate-400 uppercase text-[10px]">Calculated Duration (Days)</label>
                <Input
                  type="number"
                  min="1"
                  value={form.daysCount}
                  onChange={(e) => setForm({ ...form, daysCount: parseInt(e.target.value, 10) || 1 })}
                  className="h-10 bg-slate-950 border-slate-800 text-xs text-indigo-400 font-mono font-bold"
                  required
                />
              </div>

              {/* Reason */}
              <div className="space-y-1">
                <label className="font-bold text-slate-400 uppercase text-[10px]">Reason for Leave</label>
                <Input
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  placeholder="Provide brief details for your manager..."
                  className="h-10 bg-slate-950 border-slate-800 text-xs text-white"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowApplyModal(false)}
                  className="border-slate-800 text-slate-300 hover:bg-slate-800"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-5"
                >
                  {isSubmitting ? 'Submitting...' : 'Submit Leave Request'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

