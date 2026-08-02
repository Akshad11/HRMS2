'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Flag, Save, HelpCircle } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

export default function FeatureFlagsPage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const addToast = useNotificationStore((state) => state.addToast);

  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const f = settings?.featureFlags || DEFAULT_SETTINGS.featureFlags;
    setFlags(f);
  }, [settings]);

  const handleToggle = (key: string) => {
    const updated = { ...flags, [key]: !flags[key] };
    setFlags(updated);
    
    setIsSaving(true);
    setTimeout(() => {
      updateSettingGroup('featureFlags', updated);

      AuditService.logEvent({
        action: 'FEATURE_FLAG_TOGGLED',
        user: 'admin@system.com',
        target: `Feature Flag: ${key}`,
        oldValues: JSON.stringify({ [key]: !updated[key] }),
        newValues: JSON.stringify({ [key]: updated[key] }),
      });

      addToast({
        type: 'success',
        title: 'Flag Toggled',
        message: `${key} status modified successfully.`,
      });
      setIsSaving(false);
    }, 200);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Feature Flags"
        description="Gate beta modules, manage release triggers, and toggle software options globally."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Flags List */}
        <div className="lg:col-span-2 space-y-4">
          <Card className="border-border bg-card p-6 shadow-sm space-y-4">
            {Object.keys(flags).map((key) => (
              <div key={key} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-border rounded-xl">
                <div className="space-y-0.5">
                  <p className="text-sm font-bold text-foreground font-mono">{key}</p>
                  <p className="text-xs text-muted-foreground">
                    {key === 'enableMfa' ? 'Mandate multi-factor authentications globally.' :
                     key === 'enableSso' ? 'Active single sign-on parameters overrides.' :
                     key === 'enableAuditLogs' ? 'Capture and write query events logs.' :
                     key === 'enableStorageLimits' ? 'Impose capacity checks on file size uploads.' :
                     'Toggle custom charts reports modules in analytics dashboards.'}
                  </p>
                </div>
                
                {/* Switch Toggle */}
                <button
                  onClick={() => handleToggle(key)}
                  disabled={isSaving}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary ${
                    flags[key] ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      flags[key] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </Card>
        </div>

        {/* Right FAQs */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <HelpCircle className="h-4.5 w-4.5 text-blue-500" />
                Release Pipelines
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Feature flags allow you to decouple software deployments from feature releases, enabling safe canary tests.
              </p>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
