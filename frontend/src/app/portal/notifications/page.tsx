'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Bell, Megaphone, ShieldAlert } from 'lucide-react';

export default function NotificationsPage() {
  return (
    <div className="space-y-8">
      <PageHeader title="Notifications & System Feed" description="Broadcast announcements, system security notifications, and approval updates." />
      <div className="space-y-3">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-start gap-3">
          <Megaphone className="h-5 w-5 text-indigo-400 mt-0.5 shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-white">Q3 All-Hands Company Meeting</h4>
            <p className="text-xs text-slate-400">Join us live this Thursday at 10 AM PST for Q3 product roadmap announcements.</p>
          </div>
        </div>
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-emerald-400 mt-0.5 shrink-0" />
          <div>
            <h4 className="text-xs font-bold text-white">Security Infrastructure Audit Complete</h4>
            <p className="text-xs text-slate-400">All tenant systems verified for SOC2 & ISO27001 compliance standards.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
