'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, HelpdeskTicket } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { HelpCircle, CheckCircle2, AlertTriangle, Clock, MessageSquare } from 'lucide-react';

export default function AdminHelpdeskPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);

  const fetchTickets = async () => {
    try {
      const data = await CompanyApiService.getHelpdeskTickets();
      setTickets(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  const handleUpdateStatus = async (id: string, status: 'InProgress' | 'Resolved' | 'Closed') => {
    try {
      await CompanyApiService.updateHelpdeskTicket(id, { status });
      addToast({
        type: status === 'Resolved' ? 'success' : 'info',
        title: `Ticket ${status}`,
        message: `Support ticket status updated to ${status}.`,
      });
      fetchTickets();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="IT & HR Helpdesk Ticket Resolution Center"
        description="Monitor employee support tickets, dispatch IT/HR issues, update priority levels, and close resolved tickets."
      />

      {/* Helpdesk Tickets Table */}
      <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Ticket ID</th>
                <th className="p-3.5">Subject</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Priority</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right rounded-r-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {tickets.map((tck) => (
                <tr key={tck.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5 font-mono font-bold text-indigo-500">{tck.ticketNumber}</td>
                  <td className="p-3.5 font-bold text-foreground">{tck.subject}</td>
                  <td className="p-3.5">
                    <Badge variant="outline" className="text-[10px] font-bold">
                      {tck.category}
                    </Badge>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        tck.priority === 'Urgent' || tck.priority === 'High'
                          ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-300 dark:border-rose-800'
                          : 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800'
                      }`}
                    >
                      {tck.priority}
                    </span>
                  </td>
                  <td className="p-3.5">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        tck.status === 'Resolved'
                          ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800'
                          : tck.status === 'InProgress'
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300 border-amber-300 dark:border-amber-800'
                          : 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800'
                      }`}
                    >
                      {tck.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    {tck.status !== 'Resolved' && (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleUpdateStatus(tck.id, 'InProgress')}
                          className="text-xs font-bold text-amber-600 border-amber-300 hover:bg-amber-50 h-7"
                        >
                          In Progress
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => handleUpdateStatus(tck.id, 'Resolved')}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs h-7"
                        >
                          Resolve
                        </Button>
                      </>
                    )}
                    {tck.status === 'Resolved' && (
                      <span className="text-[11px] text-emerald-500 font-bold flex items-center justify-end gap-1">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Resolved
                      </span>
                    )}
                  </td>
                </tr>
              ))}
              {tickets.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">No support tickets reported.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
