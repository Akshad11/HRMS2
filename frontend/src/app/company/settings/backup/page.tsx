'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { getAccessToken, getDynamicBaseUrl } from '@/lib/api-client';
import {
  Database,
  Download,
  Upload,
  ShieldAlert,
  ShieldCheck,
  History,
  FileJson,
  CheckCircle2,
  AlertTriangle,
  Lock,
  RefreshCw,
  Clock,
  HardDrive,
  FileCheck,
} from 'lucide-react';

export default function TenantBackupPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [backupHistory, setBackupHistory] = useState<any[]>([]);

  // Restore state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [parsedPayload, setParsedPayload] = useState<any | null>(null);
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const getApiConfig = () => {
    const rawBaseUrl = getDynamicBaseUrl();
    const baseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl.slice(0, -1) : rawBaseUrl;
    const token = getAccessToken() || localStorage.getItem('rostryx-access-token') || localStorage.getItem('token') || '';
    const tenantId = localStorage.getItem('rostryx-selected-tenant-id') || localStorage.getItem('tenantId') || '';
    return { baseUrl, token, tenantId };
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const { baseUrl, token, tenantId } = getApiConfig();

      const res = await fetch(`${baseUrl}/tenant/backup/history`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-tenant-id': tenantId,
        },
      });

      if (res.ok) {
        const data = await res.json();
        setBackupHistory(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to load backup history', err);
    } finally {
      setLoading(false);
    }
  };

  const handleExportBackup = async () => {
    try {
      setExporting(true);
      const { baseUrl, token, tenantId } = getApiConfig();

      const res = await fetch(`${baseUrl}/tenant/backup/export`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'x-tenant-id': tenantId,
        },
      });

      if (!res.ok) {
        throw new Error('Failed to export tenant backup data');
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tenant-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      a.remove();

      addToast({
        type: 'success',
        title: 'Export Successful',
        message: 'Tenant data snapshot downloaded successfully.',
      });

      fetchHistory();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Export Failed',
        message: err.message || 'Unable to download backup snapshot.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.name.endsWith('.json')) {
      addToast({
        type: 'error',
        title: 'Invalid File',
        message: 'Please select a valid JSON backup snapshot file.',
      });
      return;
    }

    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target?.result as string);
        setParsedPayload(json);
      } catch (err) {
        addToast({
          type: 'error',
          title: 'JSON Parse Error',
          message: 'Selected file is not valid JSON.',
        });
        setSelectedFile(null);
        setParsedPayload(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRestoreSubmit = async () => {
    if (!parsedPayload) return;

    try {
      setRestoring(true);
      const { baseUrl, token, tenantId } = getApiConfig();

      const res = await fetch(`${baseUrl}/tenant/backup/restore`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          'x-tenant-id': tenantId,
        },
        body: JSON.stringify({
          backupPayload: parsedPayload,
          confirmPassword,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || 'Failed to restore tenant snapshot');
      }

      addToast({
        type: 'success',
        title: 'Restore Completed',
        message: 'Tenant data snapshot has been restored successfully.',
      });

      setShowConfirmModal(false);
      setSelectedFile(null);
      setParsedPayload(null);
      setConfirmPassword('');
      fetchHistory();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Restore Failed',
        message: err.message || 'Error occurred during data restoration.',
      });
    } finally {
      setRestoring(false);
    }
  };

  return (
    <div className="p-6 space-y-8 max-w-7xl mx-auto">
      <PageHeader
        title="Tenant Data Backup & Restore"
        description="Export full tenant data snapshots or restore data. Strictly restricted to Tenant Admins."
      />

      {/* Access Restriction Banner */}
      <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ShieldAlert className="h-6 w-6 text-amber-400 shrink-0" />
          <div>
            <h4 className="font-semibold text-amber-200">Tenant Admin Access Restricted</h4>
            <p className="text-sm text-amber-300/80">
              Operations affect all company entities in your active tenant boundary. Restoring a snapshot overwrites active transactional logs.
            </p>
          </div>
        </div>
        <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30 px-3 py-1">
          <Lock className="h-3.5 w-3.5 mr-1 inline" /> Admin Only
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Export Card */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl shadow-xl flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <Download className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Export Tenant Data Snapshot</h3>
                <p className="text-sm text-slate-400">Download encrypted JSON bundle containing employees, attendance, leaves, and settings.</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-950/50 border border-slate-800/80 space-y-2 text-xs text-slate-300">
              <div className="flex justify-between py-1 border-b border-slate-800/50">
                <span className="text-slate-400">Included Datasets</span>
                <span className="font-medium text-slate-200">Employees, Attendance, Leaves, Timesheets, Assets, Shifts</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/50">
                <span className="text-slate-400">Format</span>
                <span className="font-mono text-blue-400">Structured JSON (RFC 8259)</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Tenancy Scope</span>
                <span className="font-medium text-emerald-400">Current Tenant Isolated Only</span>
              </div>
            </div>
          </div>

          <Button
            onClick={handleExportBackup}
            disabled={exporting}
            className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-blue-600/20"
          >
            {exporting ? (
              <>
                <RefreshCw className="h-4 w-4 animate-spin" /> Exporting Snapshot...
              </>
            ) : (
              <>
                <Download className="h-4 w-4" /> Download Backup JSON
              </>
            )}
          </Button>
        </div>

        {/* Restore Card */}
        <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl shadow-xl flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <Upload className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-100">Restore Data Snapshot</h3>
                <p className="text-sm text-slate-400">Upload a previously exported JSON snapshot to restore tenant state.</p>
              </div>
            </div>

            {/* Upload File Input */}
            <div className="border-2 border-dashed border-slate-700/80 hover:border-emerald-500/50 rounded-xl p-5 text-center bg-slate-950/40 transition-colors">
              <input
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                className="hidden"
                id="backup-file-upload"
              />
              <label htmlFor="backup-file-upload" className="cursor-pointer space-y-2 block">
                <FileJson className="h-8 w-8 text-slate-400 mx-auto" />
                <div className="text-sm font-medium text-slate-200">
                  {selectedFile ? selectedFile.name : 'Click to select JSON backup file'}
                </div>
                <div className="text-xs text-slate-500">Only JSON snapshot files exported from HRMS</div>
              </label>
            </div>

            {parsedPayload && (
              <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FileCheck className="h-4 w-4 text-emerald-400" />
                  <span>Valid Backup File Loaded (Version {parsedPayload.version || '1.0'})</span>
                </div>
                <Badge className="bg-emerald-500/20 text-emerald-300">Ready</Badge>
              </div>
            )}
          </div>

          <Button
            onClick={() => setShowConfirmModal(true)}
            disabled={!parsedPayload}
            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" /> Restore Snapshot Data
          </Button>
        </div>
      </div>

      {/* Audit History Log */}
      <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 backdrop-blur-xl shadow-xl space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <History className="h-5 w-5 text-slate-400" />
            <h3 className="text-lg font-bold text-slate-100">Backup & Restore Activity History</h3>
          </div>
          <Button variant="outline" size="sm" onClick={fetchHistory} disabled={loading} className="border-slate-700 text-slate-300">
            <RefreshCw className={`h-3.5 w-3.5 mr-1 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-950/60 text-slate-400 text-xs uppercase border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Executed At</th>
                <th className="py-3 px-4">User ID</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {backupHistory.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-slate-500">
                    No recent backup or restore operations logged.
                  </td>
                </tr>
              ) : (
                backupHistory.map((item, idx) => (
                  <tr key={item.id || idx} className="hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-medium flex items-center gap-2">
                      {item.action === 'TENANT_BACKUP_EXPORT' ? (
                        <span className="inline-flex items-center gap-1.5 text-blue-400">
                          <Download className="h-3.5 w-3.5" /> Backup Export
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-emerald-400">
                          <Upload className="h-3.5 w-3.5" /> Backup Restore
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-400">
                      {item.createdAt ? new Date(item.createdAt).toLocaleString() : 'N/A'}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-400">{item.userId?.slice(0, 8) || 'System'}</td>
                    <td className="py-3 px-4">
                      <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Success</Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-lg font-bold text-slate-100">Confirm Data Restoration</h3>
            </div>

            <p className="text-sm text-slate-300">
              Restoring this snapshot will overwrite current attendance logs, leaves, and transactional records for your tenant.
            </p>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-400">Enter Admin Password to Authorize</label>
              <Input
                type="password"
                placeholder="Admin Account Password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="bg-slate-950 border-slate-800 text-slate-100"
              />
            </div>

            <div className="flex gap-3 justify-end pt-2">
              <Button
                variant="outline"
                onClick={() => {
                  setShowConfirmModal(false);
                  setConfirmPassword('');
                }}
                disabled={restoring}
                className="border-slate-700 text-slate-300"
              >
                Cancel
              </Button>
              <Button
                onClick={handleRestoreSubmit}
                disabled={restoring}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-medium"
              >
                {restoring ? 'Restoring...' : 'Confirm Restore'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
