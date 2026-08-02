'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Database, HardDrive, ShieldCheck, Save, Cloud } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

export default function StoragePage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const addToast = useNotificationStore((state) => state.addToast);

  const storage = settings?.storage || DEFAULT_SETTINGS.storage;

  const [provider, setProvider] = useState(storage.provider ?? DEFAULT_SETTINGS.storage.provider);
  const [bucketName, setBucketName] = useState(storage.bucketName ?? DEFAULT_SETTINGS.storage.bucketName);
  const [region, setRegion] = useState(storage.region ?? DEFAULT_SETTINGS.storage.region);
  const [endpoint, setEndpoint] = useState(storage.endpoint ?? DEFAULT_SETTINGS.storage.endpoint);
  const [maxUploadSizeMb, setMaxUploadSizeMb] = useState(storage.maxUploadSizeMb ?? DEFAULT_SETTINGS.storage.maxUploadSizeMb);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const st = settings?.storage || DEFAULT_SETTINGS.storage;
    setProvider(st.provider ?? DEFAULT_SETTINGS.storage.provider);
    setBucketName(st.bucketName ?? DEFAULT_SETTINGS.storage.bucketName);
    setRegion(st.region ?? DEFAULT_SETTINGS.storage.region);
    setEndpoint(st.endpoint ?? DEFAULT_SETTINGS.storage.endpoint);
    setMaxUploadSizeMb(st.maxUploadSizeMb ?? DEFAULT_SETTINGS.storage.maxUploadSizeMb);
  }, [settings]);

  const handleSaveStorage = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const updates = {
      provider,
      bucketName,
      region,
      endpoint,
      maxUploadSizeMb: Number(maxUploadSizeMb),
    };

    setTimeout(() => {
      const oldStorageVal = settings.storage;
      updateSettingGroup('storage', updates);

      AuditService.logEvent({
        action: 'STORAGE_SETTINGS_UPDATED',
        user: 'admin@system.com',
        target: 'AWS Storage Vault',
        oldValues: JSON.stringify(oldStorageVal),
        newValues: JSON.stringify(updates),
      });

      addToast({
        type: 'success',
        title: 'Storage Settings Applied',
        message: 'Endpoint addresses and storage limits updated.',
      });
      setIsSaving(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Storage Configurations"
        description="Establish file storage providers, connect S3 endpoints, configure bucket partitions, and manage upload limit caps."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left config form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveStorage}>
            <Card className="border-border bg-card shadow-sm">
              <CardHeader className="flex flex-row items-center justify-between pb-4">
                <div className="space-y-1">
                  <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                    <Cloud className="h-4.5 w-4.5 text-primary" />
                    Cloud Storage Provider
                  </CardTitle>
                  <CardDescription>Setup storage adapters and AWS keys links.</CardDescription>
                </div>
                <Badge variant="outline" className="text-blue-500 border-blue-100 flex items-center gap-1">
                  <Database className="h-3.5 w-3.5" />
                  Local Vault Adapter
                </Badge>
              </CardHeader>
              <CardContent className="space-y-4 text-xs">
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground block mb-1.5">Adapter Provider</label>
                    <select
                      value={provider}
                      onChange={(e: any) => setProvider(e.target.value)}
                      className="w-full text-sm bg-card border border-border rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                    >
                      <option value="local">Local Filesystem Adapter (Mock)</option>
                      <option value="s3">Amazon Web Services (S3 Bucket)</option>
                      <option value="gcs">Google Cloud Storage (GCS)</option>
                      <option value="azure">Azure Blob Storage</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Active Bucket Name</label>
                    <Input value={bucketName} onChange={(e) => setBucketName(e.target.value)} required className="bg-card border-border text-sm" />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Region Adapter</label>
                    <Input value={region} onChange={(e) => setRegion(e.target.value)} required className="bg-card border-border text-sm" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Custom Endpoint URL (Optional)</label>
                    <Input value={endpoint} onChange={(e) => setEndpoint(e.target.value)} className="bg-card border-border text-sm" />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Maximum Upload Size Cap (MB)</label>
                  <Input type="number" value={maxUploadSizeMb} onChange={(e) => setMaxUploadSizeMb(Number(e.target.value))} required className="bg-card border-border text-sm w-1/2" />
                </div>

              </CardContent>
              <CardFooter className="border-t border-border pt-4 flex justify-end shrink-0">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? 'Applying configurations...' : 'Save Storage Parameters'}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </div>

        {/* Right Info pane */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <HardDrive className="h-4.5 w-4.5 text-slate-400" />
                Storage Telemetry
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                File uploads are isolated by tenant subdirectories (e.g. <code>/storage/tenants/[tenantId]/*</code>) automatically.
              </p>
              <p>
                All documents, employee profile pictures, and bank details uploads will pass through dynamic encryption algorithms prior to saving on the bucket.
              </p>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
