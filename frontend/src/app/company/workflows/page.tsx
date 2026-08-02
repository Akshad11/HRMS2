'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { GitPullRequest, ShieldCheck, ArrowRight } from 'lucide-react';

const workflows = [
  { id: 1, name: 'Employee Leave Approval', steps: ['Employee Request', 'Direct Manager Review', 'HR Operations Sign-off'], status: 'Active' },
  { id: 2, name: 'Expense & Reimbursement', steps: ['Submit Receipt', 'Department Head Approval', 'Finance Disbursement'], status: 'Active' },
  { id: 3, name: 'Hardware Asset Requisition', steps: ['Request Laptop', 'IT Custodian Review', 'Store Issue'], status: 'Active' },
];

export default function WorkflowsPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Approval Workflows & Routing Builder"
        description="Multi-tier routing rule definitions for Leave, Expenses, Shifts, Hardware Assets, and Document approvals."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {workflows.map((wf) => (
          <div key={wf.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 flex items-center justify-center font-bold">
                <GitPullRequest className="h-5 w-5" />
              </div>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                {wf.status}
              </span>
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">{wf.name}</h4>
              <div className="mt-3 space-y-1.5">
                {wf.steps.map((step, i) => (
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
    </div>
  );
}
