'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { useBackups, useTriggerBackupMutation, useDeleteBackupMutation } from '@/hooks/queries';
import { BackupService, SystemBackup } from '@/services/BackupService';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, ShieldAlert, Archive, Download } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

export default function BackupsPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const { data: backups = [], isLoading } = useBackups();
  const triggerBackup = useTriggerBackupMutation();
  const deleteBackup = useDeleteBackupMutation();

  const [isBackupRunning, setIsBackupRunning] = useState(false);

  // Delete modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingBackup, setDeletingBackup] = useState<SystemBackup | null>(null);

  const handleTriggerBackup = async () => {
    setIsBackupRunning(true);
    addToast({
      type: 'info',
      title: 'Backup Initialized',
      message: 'Running live database schema snapshot...',
    });

    try {
      const result = await triggerBackup.mutateAsync('Manual');
      addToast({
        type: 'success',
        title: 'Backup Created',
        message: `Snapshot file "${result.fileName}" saved successfully to S3 storage.`,
      });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Backup Failed', message: err.message });
    } finally {
      setIsBackupRunning(false);
    }
  };

  const handleDeleteBackup = async () => {
    if (!deletingBackup) return;
    try {
      await deleteBackup.mutateAsync(deletingBackup.id);
      addToast({
        type: 'success',
        title: 'Backup Removed',
        message: `Snapshot file "${deletingBackup.fileName}" has been deleted.`,
      });
      setIsDeleteOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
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
        title="Database Snapshots & Backups"
        description="Trigger database dumps, configure S3 backup archives, check backup cron schedules, and restore nodes."
        actions={
          <Button onClick={handleTriggerBackup} disabled={isBackupRunning}>
            <Plus className="mr-2 h-4 w-4" />
            {isBackupRunning ? 'Snapshotting DB...' : 'Trigger Manual Backup'}
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left backups Table list */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-bold uppercase tracking-wider border-b border-border">
                  <tr>
                    <th className="p-3 w-1/2">Snapshot File name</th>
                    <th className="p-3">File Size</th>
                    <th className="p-3">Trigger Type</th>
                    <th className="p-3">Creation Date</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-slate-800 dark:text-slate-200">
                  {backups.map((bk) => (
                    <tr key={bk.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="p-3 font-bold flex items-center gap-2">
                        <Archive className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="font-mono">{bk.fileName}</span>
                      </td>
                      <td className="p-3 text-muted-foreground">{bk.size}</td>
                      <td className="p-3">
                        <Badge variant="outline">{bk.type}</Badge>
                      </td>
                      <td className="p-3 text-slate-400">
                        {new Date(bk.createdAt).toLocaleDateString()}
                      </td>
                      <td className="p-3">
                        <Badge variant={bk.status === 'Success' ? 'success' : 'destructive'}>{bk.status}</Badge>
                      </td>
                      <td className="p-3 text-right">
                        <div className="flex gap-1 justify-end">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Download Snapshot"
                            onClick={async () => {
                              try {
                                await BackupService.downloadBackup(bk.id, bk.fileName);
                                addToast({ type: 'success', title: 'Download Started', message: `${bk.fileName} downloaded.` });
                              } catch (err: any) {
                                addToast({ type: 'error', title: 'Download Failed', message: err?.message || 'Unable to download backup.' });
                              }
                            }}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 hover:text-red-655 hover:bg-red-50 dark:hover:bg-red-950/20"
                            onClick={() => {
                              setDeletingBackup(bk);
                              setIsDeleteOpen(true);
                            }}
                            title="Delete Snapshot"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Info panels */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <ShieldAlert className="h-4.5 w-4.5 text-amber-500" />
                Snapshot Policies
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Platform backup processes automatically take a full snapshot of the Postgres DB cluster every 24 hours at 02:00 UTC.
              </p>
              <p>
                Snapshots are stored on an isolated AWS Glacier vault with a 30 day retention schedule.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Delete backup modal */}
      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteBackup}
        title="Delete Backup Snapshot"
        description={`Are you absolutely sure you want to permanently delete the backup dump "${deletingBackup?.fileName}"? This action cannot be undone.`}
        confirmText="Scrub File"
        type="danger"
      />
    </div>
  );
}
