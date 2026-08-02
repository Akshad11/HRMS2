'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { CheckSquare } from 'lucide-react';

export default function TasksPage() {
  return (
    <HasPermission permission="tasks.view">
      <div className="space-y-8">
        <PageHeader title="My Assigned Tasks" description="Track task assignments, deliverables, deadlines, and project milestones." />
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <CheckSquare className="h-4 w-4 text-indigo-400" /> Active Tasks List
          </h3>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-white">Complete Security & NDA Policy Compliance Review</h4>
              <span className="text-[10px] text-slate-400">Due: 2026-08-01 · Priority: High</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold text-[10px]">In Progress</span>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
