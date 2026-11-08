'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { PortalApiService } from '@/services/PortalApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { CheckCircle2, XCircle, Clock, User, Calendar } from 'lucide-react';

export default function ApprovalsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [approvals, setApprovals] = useState<{ leaves: any[]; tickets: any[] }>({ leaves: [], tickets: [] });

  const loadApprovals = () => {
    PortalApiService.getApprovals().then(setApprovals).catch(console.error);
  };

  useEffect(() => {
    loadApprovals();
  }, []);

  const handleAction = async (type: 'leave' | 'ticket', id: string, status: string) => {
    try {
      await PortalApiService.processApproval(type, id, status);
      addToast({ type: 'success', title: 'Approval Processed', message: `Item marked as ${status}.` });
      loadApprovals();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  return (
    <HasPermission anyPermission={['approvals.view', 'leave.approve', 'attendance.approve', 'timesheet.approve']}>
      <div className="space-y-8">
        <PageHeader
          title="Manager Approvals Center"
          description="Unified approval hub for evaluating pending leave requests, attendance regularizations, and employee support tickets."
        />

        {/* Leave Requests Queue */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Calendar className="h-4 w-4 text-indigo-400" /> Pending Leave Approvals
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Employee</th>
                  <th className="p-3.5">Leave Type</th>
                  <th className="p-3.5">Dates</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5 rounded-r-xl text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {approvals.leaves.map((leave) => (
                  <tr key={leave.id} className="hover:bg-slate-800/40">
                    <td className="p-3.5 font-bold text-white flex items-center gap-2">
                      <User className="h-3.5 w-3.5 text-indigo-400" />
                      {leave.employee ? `${leave.employee.firstName} ${leave.employee.lastName}` : 'Employee'}
                    </td>
                    <td className="p-3.5 text-indigo-300 font-semibold">{leave.leaveType}</td>
                    <td className="p-3.5 font-mono">{leave.startDate} to {leave.endDate}</td>
                    <td className="p-3.5 text-slate-400 max-w-xs truncate">{leave.reason}</td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => handleAction('leave', leave.id, 'Approved')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] gap-1 rounded-xl h-8 px-3"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleAction('leave', leave.id, 'Rejected')}
                          className="border-rose-900/60 text-rose-400 hover:bg-rose-950/40 text-[11px] gap-1 rounded-xl h-8 px-3"
                        >
                          <XCircle className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
                {approvals.leaves.length === 0 && (
                  <tr>
                    <td colSpan={5} className="p-6 text-center text-slate-500">No pending leave requests requiring approval.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
