'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CalendarDays } from 'lucide-react';

export default function CalendarPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Team & Company Calendar" description="Integrated calendar displaying approved leaves, company holidays, and events." />
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
        <h3 className="text-sm font-bold text-white flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-indigo-400" /> Upcoming Company Holidays (2026)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <span className="text-[10px] text-indigo-400 font-bold uppercase block">2026-09-07</span>
            <h4 className="text-sm font-bold text-white">Labor Day</h4>
            <span className="text-[10px] text-slate-400">Mandatory Public Holiday</span>
          </div>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <span className="text-[10px] text-indigo-400 font-bold uppercase block">2026-11-26</span>
            <h4 className="text-sm font-bold text-white">Thanksgiving Day</h4>
            <span className="text-[10px] text-slate-400">Mandatory Public Holiday</span>
          </div>
          <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl">
            <span className="text-[10px] text-indigo-400 font-bold uppercase block">2026-12-25</span>
            <h4 className="text-sm font-bold text-white">Christmas Day</h4>
            <span className="text-[10px] text-slate-400">Mandatory Public Holiday</span>
          </div>
        </div>
      </div>
    </div>
  );
}
