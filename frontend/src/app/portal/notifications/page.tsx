'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Bell, Megaphone, ShieldAlert, FileText, CheckCircle2, Clock } from 'lucide-react';
import { useUserStore } from '@/stores/useUserStore';

export default function NotificationsPage() {
  const { user } = useUserStore();
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedNotifs = JSON.parse(localStorage.getItem('hrms_notifications') || '[]');
      setNotifications(savedNotifs);
    }
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader title="Notifications & System Feed" description="Broadcast announcements, system security notifications, and assigned document alerts." />

      <div className="space-y-3">
        {/* Dynamic Assigned Document & System Notifications */}
        {notifications.map((n) => (
          <div key={n.id} className="p-4 bg-slate-900 border border-indigo-500/30 rounded-2xl flex items-start gap-3 shadow-lg">
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  {n.title}
                  <span className="text-[10px] bg-indigo-600 text-white font-mono px-2 py-0.5 rounded-full font-bold">
                    Target: {n.userName || n.userEmail || 'Employee'}
                  </span>
                </h4>
                <span className="text-[10px] text-slate-500 font-mono flex items-center gap-1">
                  <Clock className="h-3 w-3" /> {new Date(n.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p className="text-xs text-slate-300">{n.message}</p>
            </div>
          </div>
        ))}

        {/* Default System Announcements */}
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
