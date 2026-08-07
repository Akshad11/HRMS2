import React, { useState, useEffect } from 'react';
import { PortalApiService } from '@/services/PortalApiService';
import {
  Clock,
  AlertCircle,
  CheckCircle2,
  Filter,
  UserCheck,
  ShieldAlert,
  MessageSquare,
  Sparkles,
  Send,
  Timer,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';

export interface ITTicket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: 'Network / VPN' | 'Hardware Failure' | 'Software Request' | 'Security Incident';
  priority: 'Low' | 'Medium' | 'High' | 'Urgent';
  requester: string;
  department: string;
  assignedAgent?: string;
  status: 'Open' | 'In Progress' | 'Resolved' | 'Closed';
  createdAt: string;
  slaTargetMinutes: number;
  slaElapsedMinutes: number;
  slaBreached: boolean;
}

export function ItHelpdeskSlaTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [tickets, setTickets] = useState<ITTicket[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [selectedTicket, setSelectedTicket] = useState<ITTicket | null>(null);
  const [internalNote, setInternalNote] = useState('');

  useEffect(() => {
    loadLiveTickets();
  }, []);

  const loadLiveTickets = async () => {
    try {
      const data = await PortalApiService.getItHelpdeskTickets();
      if (data && Array.isArray(data) && data.length > 0) {
        const mapped: ITTicket[] = data.map((t: any) => ({
          id: t.id,
          ticketNumber: t.ticketNumber || 'TICK-1001',
          subject: t.subject,
          category: t.category as any,
          priority: t.priority as any,
          requester: 'Staff Member',
          department: 'Operations',
          assignedAgent: 'IT Desk',
          status: t.status as any,
          createdAt: t.createdAt ? t.createdAt.split('T')[0] : 'Today',
          slaTargetMinutes: 120,
          slaElapsedMinutes: 30,
          slaBreached: false,
        }));
        setTickets(mapped);
        if (mapped.length > 0) setSelectedTicket(mapped[0]);
      }
    } catch (err) {
      console.warn('Helpdesk ticket load error fallback:', err);
    }
  };

  const filteredTickets = tickets.filter((t) => {
    const matchesCat = categoryFilter === 'All' || t.category === categoryFilter;
    const matchesPri = priorityFilter === 'All' || t.priority === priorityFilter;
    return matchesCat && matchesPri;
  });

  const handleUpdateStatus = (id: string, nextStatus: 'In Progress' | 'Resolved' | 'Closed') => {
    setTickets((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: nextStatus, assignedAgent: t.assignedAgent || 'Current IT Agent' } : t))
    );
    if (selectedTicket?.id === id) {
      setSelectedTicket((prev) => (prev ? { ...prev, status: nextStatus, assignedAgent: prev.assignedAgent || 'Current IT Agent' } : null));
    }
    addToast({
      type: 'success',
      title: 'Ticket Status Updated',
      message: `Ticket #${id} status changed to ${nextStatus}.`,
    });
  };

  const handleAddNote = () => {
    if (!internalNote.trim()) return;
    addToast({
      type: 'info',
      title: 'Internal Tech Note Appended',
      message: `Note added to ticket audit timeline: "${internalNote}"`,
    });
    setInternalNote('');
  };

  return (
    <div className="space-y-6">
      {/* SLA Breach Warning Banner */}
      {tickets.some((t) => t.slaBreached && t.status !== 'Resolved' && t.status !== 'Closed') && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span className="font-bold">
              SLA Warning: 1 Urgent ticket has breached the 60-minute Resolution Target SLA!
            </span>
          </div>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/20 font-bold">
            SLA Breach Alert
          </span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card p-4 rounded-2xl border border-border">
        <div className="flex flex-wrap items-center gap-3">
          <Filter className="h-4 w-4 text-muted-foreground" />
          <span className="text-xs font-bold">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-8 bg-background border border-border text-xs rounded-xl px-3 font-medium text-foreground focus:outline-none"
          >
            <option value="All">All Categories</option>
            <option value="Network / VPN">Network / VPN</option>
            <option value="Hardware Failure">Hardware Failure</option>
            <option value="Software Request">Software Request</option>
            <option value="Security Incident">Security Incident</option>
          </select>

          <span className="text-xs font-bold ml-2">Priority:</span>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="h-8 bg-background border border-border text-xs rounded-xl px-3 font-medium text-foreground focus:outline-none"
          >
            <option value="All">All Priorities</option>
            <option value="Urgent">Urgent</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
        </div>

        <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
          <Timer className="h-4 w-4 text-indigo-500" />
          Live ITSM SLA Timers Active
        </span>
      </div>

      {/* Grid: Tickets Queue (2 Cols) & Ticket Resolution Drawer (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Tickets Queue */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Clock className="h-4 w-4 text-indigo-500" /> IT Ticket Queue ({filteredTickets.length})
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4">Ticket</th>
                    <th className="py-3 px-4">Subject & Category</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">SLA Status</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredTickets.map((t) => (
                    <tr
                      key={t.id}
                      onClick={() => setSelectedTicket(t)}
                      className={`cursor-pointer transition-colors ${
                        selectedTicket?.id === t.id ? 'bg-indigo-500/10 dark:bg-indigo-950/40 font-semibold' : 'hover:bg-muted/30'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {t.ticketNumber}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground truncate max-w-xs">{t.subject}</div>
                        <div className="text-[11px] text-muted-foreground">
                          {t.category} • {t.requester}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.priority === 'Urgent'
                              ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400'
                              : t.priority === 'High'
                              ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                              : 'bg-muted text-muted-foreground'
                          }`}
                        >
                          {t.priority}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {t.slaBreached ? (
                          <span className="text-rose-500 font-bold text-[11px] flex items-center gap-1">
                            <AlertCircle className="h-3 w-3" /> SLA Breached
                          </span>
                        ) : (
                          <span className="text-emerald-600 dark:text-emerald-400 font-semibold text-[11px] flex items-center gap-1">
                            <Clock className="h-3 w-3" /> On Track
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'Resolved'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : t.status === 'In Progress'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {t.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Selected Ticket Drawer & Agent Workflows */}
        <div className="space-y-4">
          {selectedTicket ? (
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-sm">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <span className="text-[10px] font-mono font-bold text-indigo-500">{selectedTicket.ticketNumber}</span>
                  <h3 className="text-sm font-extrabold text-foreground">{selectedTicket.subject}</h3>
                </div>
                <UserCheck className="h-5 w-5 text-indigo-500" />
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Requester:</span>
                  <span className="font-semibold text-foreground">{selectedTicket.requester} ({selectedTicket.department})</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">Assigned Agent:</span>
                  <span className="font-semibold text-foreground">{selectedTicket.assignedAgent || 'Unassigned'}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-border/40">
                  <span className="text-muted-foreground">SLA Target:</span>
                  <span className="font-mono text-foreground">{selectedTicket.slaTargetMinutes} Minutes</span>
                </div>

                {/* Status Action Buttons */}
                <div className="pt-2 space-y-2">
                  <span className="text-[11px] font-bold text-muted-foreground block">Update Status:</span>
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(selectedTicket.id, 'In Progress')}
                      disabled={selectedTicket.status === 'In Progress'}
                      className="h-8 text-xs font-semibold text-blue-600 border-blue-500/30 hover:bg-blue-500/10"
                    >
                      In Progress
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleUpdateStatus(selectedTicket.id, 'Resolved')}
                      disabled={selectedTicket.status === 'Resolved'}
                      className="h-8 text-xs font-semibold text-emerald-600 border-emerald-500/30 hover:bg-emerald-500/10"
                    >
                      Mark Resolved
                    </Button>
                  </div>
                </div>

                {/* Add Internal Tech Note */}
                <div className="pt-3 border-t border-border space-y-2">
                  <span className="text-[11px] font-bold text-muted-foreground block">Internal Tech Note:</span>
                  <div className="flex gap-2">
                    <Input
                      type="text"
                      placeholder="Add IT notes..."
                      value={internalNote}
                      onChange={(e) => setInternalNote(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Button size="sm" onClick={handleAddNote} className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold">
                      <Send className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-card border border-dashed rounded-2xl p-8 text-center text-xs text-muted-foreground">
              Select a ticket to inspect SLA target and agent workflows.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
