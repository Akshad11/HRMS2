'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { GitPullRequest, Plus, Trash2 } from 'lucide-react';

export default function WorkflowsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [moduleName, setModuleName] = useState('Leave');
  const [stepsInput, setStepsInput] = useState('Employee Request, Direct Manager Review, HR Sign-off');

  const loadWorkflows = async () => {
    setLoading(true);
    try {
      const data = await CompanyApiService.getApprovalWorkflows();
      setWorkflows(data);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWorkflows();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const steps = stepsInput.split(',').map((s) => s.trim()).filter(Boolean);
    try {
      await CompanyApiService.createApprovalWorkflow({ name: name.trim(), module: moduleName, steps, isActive: true });
      setName('');
      addToast({ type: 'success', title: 'Workflow Created', message: 'Approval workflow saved.' });
      loadWorkflows();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Create Failed', message: err.message });
    }
  };

  const handleToggle = async (wf: any) => {
    try {
      await CompanyApiService.updateApprovalWorkflow(wf.id, { isActive: !wf.isActive });
      loadWorkflows();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.message });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await CompanyApiService.deleteApprovalWorkflow(id);
      addToast({ type: 'success', title: 'Workflow Deleted', message: 'Approval workflow removed.' });
      loadWorkflows();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Approval Workflows & Routing Builder"
        description="Multi-tier routing rule definitions for Leave, Expenses, Shifts, Hardware Assets, and Document approvals."
      />

      <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
        <Input placeholder="Workflow name..." value={name} onChange={(e) => setName(e.target.value)} />
        <select
          value={moduleName}
          onChange={(e) => setModuleName(e.target.value)}
          className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-foreground"
        >
          <option value="Leave">Leave</option>
          <option value="Attendance">Attendance</option>
          <option value="Assets">Assets</option>
          <option value="Documents">Documents</option>
        </select>
        <Input placeholder="Comma-separated steps..." value={stepsInput} onChange={(e) => setStepsInput(e.target.value)} />
        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5">
          <Plus className="h-4 w-4" /> Create Workflow
        </Button>
      </form>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading workflows...</p>
      ) : workflows.length === 0 ? (
        <p className="text-xs text-muted-foreground">No workflows configured yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {workflows.map((wf) => (
            <div key={wf.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 flex items-center justify-center font-bold">
                  <GitPullRequest className="h-5 w-5" />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(wf)}
                    className={`text-[10px] font-bold px-2 py-0.5 rounded cursor-pointer ${
                      wf.isActive
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                        : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {wf.isActive ? 'Active' : 'Paused'}
                  </button>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(wf.id)} className="text-rose-500 h-7 w-7">
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
              <div>
                <span className="text-[10px] font-mono text-muted-foreground">{wf.module}</span>
                <h4 className="text-sm font-bold text-foreground">{wf.name}</h4>
                <div className="mt-3 space-y-1.5">
                  {(Array.isArray(wf.steps) ? wf.steps : []).map((step: string, i: number) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span className="w-4 h-4 rounded-full bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-bold text-[9px] flex items-center justify-center">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
