'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { HelpCircle, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function HelpdeskPage() {
  return (
    <HasPermission permission="helpdesk.view">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <PageHeader title="Support Helpdesk" description="Raise IT or HR support tickets and track resolution progress." />
          <HasPermission permission="helpdesk.create">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl">
              <Plus className="h-4 w-4" /> Create Ticket
            </Button>
          </HasPermission>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <HelpCircle className="h-4 w-4 text-amber-400" /> Active Support Tickets
          </h3>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono text-amber-400 font-bold">TICK-4091</span>
              <h4 className="text-xs font-bold text-white">Second Monitor Setup Request</h4>
              <span className="text-[11px] text-slate-400">Category: IT · Priority: Medium</span>
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-bold text-[10px]">Open</span>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
