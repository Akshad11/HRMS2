'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { AuditViewer } from '@/components/shared/AuditViewer';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { useAuditLogs, useClearAuditLogsMutation } from '@/hooks/queries';
import { AuditService } from '@/services/AuditService';
import { UserService, SuperAdminUser } from '@/services/UserService';
import { useUserStore } from '@/stores/useUserStore';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Download, Trash2, Search } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

export default function AuditLogsPage() {
  const currentUser = useUserStore((s) => s.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const { data: auditLogs = [], isLoading } = useAuditLogs();
  const clearAuditLogs = useClearAuditLogsMutation();

  const [viewMode, setViewMode] = useState<'all' | 'super_admins'>('all');
  const [superAdmins, setSuperAdmins] = useState<SuperAdminUser[]>([]);
  const [selectedSuperAdminId, setSelectedSuperAdminId] = useState<string>('all');
  const [superAdminLogs, setSuperAdminLogs] = useState<any[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isClearConfirmOpen, setIsClearConfirmOpen] = useState(false);

  useEffect(() => {
    if (currentUser?.isRootSeed) {
      UserService.listSuperAdmins().then(setSuperAdmins).catch(() => {});
    }
  }, [currentUser?.isRootSeed]);

  useEffect(() => {
    if (viewMode === 'super_admins' && currentUser?.isRootSeed) {
      AuditService.getSuperAdminLogs(selectedSuperAdminId)
        .then(setSuperAdminLogs)
        .catch(() => setSuperAdminLogs([]));
    }
  }, [viewMode, selectedSuperAdminId, currentUser?.isRootSeed]);

  // Map backend logs to frontend component format
  const mappedLogs = React.useMemo(() => {
    const source = viewMode === 'super_admins' ? superAdminLogs : auditLogs;
    return source.map((log) => ({
      id: log.id,
      action: log.action,
      user: log.actorEmail || (log.userId ? 'Tenant User' : 'System Administrator'),
      target: log.resource,
      date: log.createdAt,
      ip: log.ipAddress || '127.0.0.1',
      browser: log.userAgent ? log.userAgent.split(' ')[0] : 'Chrome',
      device: 'Server Node',
      oldValues: log.oldValues ? (typeof log.oldValues === 'string' ? log.oldValues : JSON.stringify(log.oldValues)) : undefined,
      newValues: log.newValues ? (typeof log.newValues === 'string' ? log.newValues : JSON.stringify(log.newValues)) : undefined,
    }));
  }, [auditLogs]);

  useEffect(() => {
    if (searchQuery === '') {
      setFilteredLogs(mappedLogs);
    } else {
      const filtered = mappedLogs.filter(
        (log) =>
          log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.user.toLowerCase().includes(searchQuery.toLowerCase()) ||
          log.target.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setFilteredLogs(filtered);
    }
  }, [searchQuery, mappedLogs]);

  const handleExportLogs = () => {
    const headers = ['Timestamp', 'Action', 'User', 'Target', 'Status', 'IP'];
    const rows = filteredLogs.map((l) => [
      l.timestamp,
      l.action,
      l.user,
      l.target,
      l.status,
      l.ip || '',
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `audit_logs_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({
      type: 'success',
      title: 'Logs Exported',
      message: `Exported ${filteredLogs.length} audit log records to CSV.`,
    });
  };

  const handleClearLogs = async () => {
    try {
      await clearAuditLogs.mutateAsync();
      addToast({
        type: 'success',
        title: 'Audit Logs Purged',
        message: 'System-wide activity timeline has been cleared.',
      });
      setIsClearConfirmOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Purge Failed', message: err.message });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Timeline"
        description="View granular, system-wide configuration events, database changes, envelope key rotations, and user sessions."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="text-xs font-bold" onClick={handleExportLogs}>
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-xs text-red-500 hover:text-red-655 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200 font-bold"
              onClick={() => setIsClearConfirmOpen(true)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              Clear Timeline
            </Button>
          </div>
        }
      />

      {/* Filter and timeline list */}
      <div className="space-y-4">
        {currentUser?.isRootSeed && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={viewMode === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('all')}
              className="text-xs font-bold"
            >
              All Platform Logs
            </Button>
            <Button
              variant={viewMode === 'super_admins' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setViewMode('super_admins')}
              className="text-xs font-bold"
            >
              Super Admin Activity
            </Button>
            {viewMode === 'super_admins' && (
              <select
                value={selectedSuperAdminId}
                onChange={(e) => setSelectedSuperAdminId(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-1.5 text-xs font-bold"
              >
                <option value="all">All Super Admins</option>
                {superAdmins.map((sa) => (
                  <option key={sa.id} value={sa.id}>
                    {sa.email} {sa.isRootSeed ? '(Main Seed)' : ''}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}
        <div className="flex items-center gap-2 max-w-md w-full">
          <div className="relative w-full">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search logs by action, actor, or target resource..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full text-xs bg-card border border-border rounded-lg pl-8 pr-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
            />
          </div>
        </div>

        <Card className="border-border bg-card p-6 shadow-sm">
          {filteredLogs.length > 0 ? (
            <AuditViewer logs={filteredLogs} />
          ) : (
            <div className="text-center text-muted-foreground py-16 text-sm">
              <span className="font-semibold block">No matching events logged</span>
              <span className="text-xs">Adjust search term query filters.</span>
            </div>
          )}
        </Card>
      </div>

      <ConfirmationDialog
        isOpen={isClearConfirmOpen}
        onClose={() => setIsClearConfirmOpen(false)}
        onConfirm={handleClearLogs}
        title="Purge Platform Audits"
        description="Are you absolutely sure you want to delete all historical logs? This action scrubs the security activity timeline and is irreversible."
        confirmText="Purge Logs"
        type="danger"
      />
    </div>
  );
}
