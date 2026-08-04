'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { HelpCircle, Plus, RefreshCw, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PortalApiService } from '@/services/PortalApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';

interface Ticket {
  id: string;
  ticketNumber: string;
  subject: string;
  category: string;
  priority: string;
  status: string;
  createdAt: string;
}

export default function HelpdeskPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State for ticket creation
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('IT');
  const [priority, setPriority] = useState('Medium');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    setLoading(true);
    try {
      const data = await PortalApiService.getMyTickets();
      setTickets(data || []);
    } catch (e) {
      console.error('Failed to fetch helpdesk tickets', e);
      setTickets([]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Subject is required.' });
      return;
    }

    setIsSubmitting(true);
    try {
      await PortalApiService.createTicket({ subject, category, priority });
      addToast({ type: 'success', title: 'Ticket Created', message: 'Support ticket submitted successfully.' });
      setIsModalOpen(false);
      setSubject('');
      setCategory('IT');
      setPriority('Medium');
      loadTickets();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Submission Failed', message: err.message || 'Could not create support ticket.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch ((status || '').toLowerCase()) {
      case 'open':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'inprogress':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'resolved':
      case 'closed':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      default:
        return 'bg-slate-800 text-slate-300 border-slate-700';
    }
  };

  return (
    <HasPermission permission="helpdesk.view">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <PageHeader title="Support Helpdesk" description="Raise IT or HR support tickets and track resolution progress." />
          <HasPermission permission="helpdesk.create">
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl shadow-md"
            >
              <Plus className="h-4 w-4" /> Create Ticket
            </Button>
          </HasPermission>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs space-y-3 bg-slate-900 border border-slate-800 rounded-3xl">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-amber-400" />
            <p>Loading support tickets...</p>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xs">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <HelpCircle className="h-4 w-4 text-amber-400" /> Active Support Tickets ({tickets.length})
            </h3>

            {tickets.length === 0 ? (
              <div className="p-12 text-center bg-slate-950 border border-slate-800/80 rounded-2xl space-y-2">
                <HelpCircle className="h-8 w-8 text-slate-500 mx-auto" />
                <h4 className="text-xs font-bold text-slate-300">No Support Tickets Raised</h4>
                <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                  You have not submitted any helpdesk issues. Click "Create Ticket" to report an IT or HR issue.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 bg-slate-950 border border-slate-800/80 hover:border-slate-700 rounded-2xl flex items-center justify-between transition-colors gap-4"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-amber-400 font-bold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
                          {t.ticketNumber}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white truncate">{t.subject}</h4>
                      <p className="text-[11px] text-slate-400">
                        Category: <strong className="text-slate-300">{t.category}</strong> • Priority: <strong className="text-slate-300">{t.priority}</strong>
                      </p>
                    </div>

                    <span className={`px-2.5 py-1 rounded-full font-bold text-[10px] border shrink-0 ${getStatusBadge(t.status)}`}>
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Create Ticket Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Plus className="h-4 w-4 text-indigo-400" /> Create Support Ticket
                </h3>
                <button onClick={() => setIsModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateTicket} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Issue Subject</label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="e.g. Need VPN access reset or hardware replacement"
                    className="bg-slate-950 border-slate-800 text-white text-xs"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Category</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="IT">IT Infrastructure</option>
                      <option value="HR">HR Operations</option>
                      <option value="Payroll">Payroll & Salary</option>
                      <option value="Facility">Office & Facilities</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value)}
                      className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs">
                    {isSubmitting ? 'Submitting...' : 'Submit Ticket'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}
