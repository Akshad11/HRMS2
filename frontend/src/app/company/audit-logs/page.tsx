'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Search, Clock, Key, DollarSign, Lock, AlertCircle } from 'lucide-react';

export default function AdminAuditLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    CompanyApiService.getAuditLogs().then(setLogs).catch(console.error);
  }, []);

  const filteredLogs = logs.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (l.action && l.action.toLowerCase().includes(q)) ||
      (l.details && l.details.toLowerCase().includes(q)) ||
      (l.userEmail && l.userEmail.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-8">
      <PageHeader
        title="Security Audit Logs & Activity Trail"
        description="Comprehensive audit log recording system actions, salary edits, password resets, permission changes, and tenant settings updates."
      />

      {/* Controls Bar */}
      <div className="flex items-center justify-between gap-4 bg-card border border-border rounded-2xl p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-indigo-500" />
          <span className="text-xs font-bold text-foreground">Live Security Audit Log Stream</span>
        </div>

        <div className="relative w-64">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search audit trail logs..."
            className="w-full bg-background border border-border rounded-xl pl-9 pr-4 py-2 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
      </div>

      {/* Audit Logs Table */}
      <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Timestamp</th>
                <th className="p-3.5">Action Event</th>
                <th className="p-3.5">Audit Details</th>
                <th className="p-3.5 rounded-r-xl">User Account</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border font-mono">
              {filteredLogs.map((log) => (
                <tr key={log.id} className="hover:bg-muted/40 transition-colors text-xs">
                  <td className="p-3.5 text-muted-foreground">
                    {log.createdAt ? new Date(log.createdAt).toLocaleString() : '2026-07-25 17:30:00'}
                  </td>
                  <td className="p-3.5">
                    <Badge variant="outline" className="text-[10px] font-bold border-indigo-500/40 text-indigo-500">
                      {log.action || 'SECURITY_EVENT'}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-sans font-semibold text-foreground max-w-md">
                    {log.details || 'Admin updated system configuration'}
                  </td>
                  <td className="p-3.5 font-sans font-bold text-indigo-600 dark:text-indigo-400">
                    {log.userEmail || 'admin@acme.com'}
                  </td>
                </tr>
              ))}
              {filteredLogs.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-8 text-center text-muted-foreground font-sans">No audit log records found.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
