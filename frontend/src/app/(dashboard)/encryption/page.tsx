'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, RefreshCw, Key, ShieldAlert, Cpu, Database } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

interface EncryptedField {
  table: string;
  field: string;
  type: string;
  status: 'Encrypted' | 'Hashed';
}

const mockEncryptedFields: EncryptedField[] = [
  { table: 'User', field: 'passwordHash', type: 'VARCHAR(255)', status: 'Hashed' },
  { table: 'User', field: 'mfaSecret', type: 'VARCHAR(255)', status: 'Encrypted' },
  { table: 'Employee', field: 'ssn', type: 'VARCHAR(50)', status: 'Encrypted' },
  { table: 'Employee', field: 'bankAccountNumber', type: 'VARCHAR(100)', status: 'Encrypted' },
  { table: 'Tenant', field: 'apiKeySalt', type: 'VARCHAR(128)', status: 'Encrypted' },
  { table: 'ApiKey', field: 'secretMask', type: 'VARCHAR(128)', status: 'Encrypted' },
];

export default function EncryptionPage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const addToast = useNotificationStore((state) => state.addToast);

  const security = settings?.security || DEFAULT_SETTINGS.security;

  const [algorithm, setAlgorithm] = useState(security?.encryptionAlgorithm || 'AES-256-GCM');
  const [rotationDays, setRotationDays] = useState(security?.keyRotationIntervalDays || 90);
  const [lastRotationDate, setLastRotationDate] = useState(security?.lastRotationDate || '2026-06-01');
  const [isRotating, setIsRotating] = useState(false);

  const handleRotateKey = async () => {
    setIsRotating(true);
    addToast({
      type: 'info',
      title: 'Rotation Initialized',
      message: 'Generating new root keys in AWS KMS and prepping cluster...',
    });

    // Simulate key rotation re-encryption of data columns
    setTimeout(() => {
      const todayStr = new Date().toISOString().split('T')[0];
      setLastRotationDate(todayStr);
      
      updateSettingGroup('security', {
        lastRotationDate: todayStr,
      });

      AuditService.logEvent({
        action: 'ENCRYPTION_KEY_ROTATED',
        user: 'admin@system.com',
        target: 'Root KMS Key Block',
      });

      addToast({
        type: 'success',
        title: 'Key Rotation Success',
        message: 'Re-encrypted database columns successfully with the new root keys.',
      });
      setIsRotating(false);
    }, 2500); // 2.5 second simulate re-encryption
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Encryption Center"
        description="Manage database column-level encryption keys, configure KMS rotation policies, and trigger root key rotations."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left main config */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border bg-card shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-4">
              <div className="space-y-1">
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                  <Key className="h-4.5 w-4.5 text-primary" />
                  KMS Keys Config
                </CardTitle>
                <CardDescription>Configure primary crypto algorithm and automated intervals.</CardDescription>
              </div>
              <Badge variant="outline" className="text-emerald-500 border-emerald-100 dark:border-emerald-950 flex items-center gap-1">
                <ShieldCheck className="h-3.5 w-3.5" />
                FIPS 140-2 Compliant
              </Badge>
            </CardHeader>
            <CardContent className="space-y-6 text-xs">
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Crypto Encryption Standard</label>
                  <select
                    value={algorithm}
                    onChange={(e: any) => {
                      setAlgorithm(e.target.value);
                      updateSettingGroup('security', { encryptionAlgorithm: e.target.value });
                    }}
                    className="w-full text-sm bg-card border border-border rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  >
                    <option value="AES-256-GCM">AES-256-GCM (Recommended)</option>
                    <option value="ChaCha20-Poly1305">ChaCha20-Poly1305 (Ultra Fast)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Rotation Schedule Interval</label>
                  <select
                    value={rotationDays}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setRotationDays(val);
                      updateSettingGroup('security', { keyRotationIntervalDays: val });
                    }}
                    className="w-full text-sm bg-card border border-border rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  >
                    <option value={30}>Every 30 Days</option>
                    <option value={90}>Every 90 Days (Standard)</option>
                    <option value={180}>Every 180 Days</option>
                  </select>
                </div>
              </div>

              {/* Status details */}
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-border space-y-3">
                <div className="flex justify-between items-center py-1 border-b border-border">
                  <span className="text-muted-foreground">Last Rotation Action</span>
                  <span className="font-bold text-foreground">{lastRotationDate}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-border">
                  <span className="text-muted-foreground">Automated Scheduled Date</span>
                  <span className="font-bold text-foreground">
                    {new Date(new Date(lastRotationDate).getTime() + rotationDays * 24 * 3600 * 1000)
                      .toISOString()
                      .split('T')[0]}
                  </span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-muted-foreground">Key Authority</span>
                  <Badge variant="outline" className="text-blue-500 border-blue-100">AWS KMS Integration</Badge>
                </div>
              </div>

              {/* Rotation Trigger Button */}
              <div className="pt-2 border-t border-border flex justify-end shrink-0">
                <Button
                  onClick={handleRotateKey}
                  disabled={isRotating}
                  className="flex items-center gap-1.5 font-bold"
                >
                  <RefreshCw className={`h-4 w-4 ${isRotating ? 'animate-spin' : ''}`} />
                  {isRotating ? 'Re-encrypting column records...' : 'Trigger Manual Key Rotation'}
                </Button>
              </div>

            </CardContent>
          </Card>

          {/* Encrypted columns table */}
          <Card className="border-border bg-card shadow-sm p-6">
            <div className="mb-4">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Encrypted Fields Reference</h3>
              <p className="text-xs text-muted-foreground">Fields automatically protected in PostgreSQL database layers.</p>
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-bold uppercase tracking-wider border-b border-border">
                  <tr>
                    <th className="p-3 w-1/3">Table Model</th>
                    <th className="p-3">Field Column</th>
                    <th className="p-3">Type Schema</th>
                    <th className="p-3 text-right">Protection Method</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-slate-800 dark:text-slate-200">
                  {mockEncryptedFields.map((col, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="p-3 font-bold">{col.table}</td>
                      <td className="p-3 font-mono">{col.field}</td>
                      <td className="p-3 text-muted-foreground font-mono">{col.type}</td>
                      <td className="p-3 text-right">
                        <Badge variant={col.status === 'Hashed' ? 'secondary' : 'default'}>
                          {col.status}
                        </Badge>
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
                Security Warning
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Triggering manual rotation updates the KMS envelope root key block. 
              </p>
              <p className="font-semibold text-foreground">
                This triggers a background re-indexing task that cycles all encrypted columns. Under heavy load, this might impact API latency benchmarks temporarily.
              </p>
              <p>
                Ensure database backups are executed successfully prior to rotating envelope keys.
              </p>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
