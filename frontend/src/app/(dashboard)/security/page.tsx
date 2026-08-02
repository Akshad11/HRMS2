'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Lock, Globe, Server, Save, Activity } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

export default function SecurityPage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const addToast = useNotificationStore((state) => state.addToast);

  const security = settings?.security || DEFAULT_SETTINGS.security;

  // Local Form state
  const [mfaRequired, setMfaRequired] = useState(security.mfaRequired ?? DEFAULT_SETTINGS.security.mfaRequired);
  const [sessionTimeout, setSessionTimeout] = useState(security.sessionTimeout ?? DEFAULT_SETTINGS.security.sessionTimeout);
  const [passwordMinLength, setPasswordMinLength] = useState(security.passwordMinLength ?? DEFAULT_SETTINGS.security.passwordMinLength);
  const [passwordRequireSpecial, setPasswordRequireSpecial] = useState(security.passwordRequireSpecial ?? DEFAULT_SETTINGS.security.passwordRequireSpecial);
  const [failedAttemptsLockout, setFailedAttemptsLockout] = useState(security.failedAttemptsLockout ?? DEFAULT_SETTINGS.security.failedAttemptsLockout);
  const [ipAllowlist, setIpAllowlist] = useState((security.ipAllowlist || DEFAULT_SETTINGS.security.ipAllowlist).join(', '));
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const sec = settings?.security || DEFAULT_SETTINGS.security;
    setMfaRequired(sec.mfaRequired ?? DEFAULT_SETTINGS.security.mfaRequired);
    setSessionTimeout(sec.sessionTimeout ?? DEFAULT_SETTINGS.security.sessionTimeout);
    setPasswordMinLength(sec.passwordMinLength ?? DEFAULT_SETTINGS.security.passwordMinLength);
    setPasswordRequireSpecial(sec.passwordRequireSpecial ?? DEFAULT_SETTINGS.security.passwordRequireSpecial);
    setFailedAttemptsLockout(sec.failedAttemptsLockout ?? DEFAULT_SETTINGS.security.failedAttemptsLockout);
    setIpAllowlist((sec.ipAllowlist || DEFAULT_SETTINGS.security.ipAllowlist).join(', '));
  }, [settings]);

  const handleSaveSecurity = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const parsedIps = ipAllowlist
      .split(',')
      .map((ip) => ip.trim())
      .filter(Boolean);

    const updates = {
      mfaRequired,
      sessionTimeout: Number(sessionTimeout),
      passwordMinLength: Number(passwordMinLength),
      passwordRequireSpecial,
      failedAttemptsLockout: Number(failedAttemptsLockout),
      ipAllowlist: parsedIps,
    };

    setTimeout(() => {
      const oldSecurityVal = settings.security;
      updateSettingGroup('security', updates);

      AuditService.logEvent({
        action: 'SECURITY_POLICY_UPDATED',
        user: 'admin@system.com',
        target: 'Platform Global Policy',
        oldValues: JSON.stringify(oldSecurityVal),
        newValues: JSON.stringify(updates),
      });

      addToast({
        type: 'success',
        title: 'Policy Updated',
        message: 'Platform security configurations applied successfully.',
      });
      setIsSaving(false);
    }, 450);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Center"
        description="Monitor system security health, establish session thresholds, manage login policies, and restrict IP ranges."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Forms */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveSecurity}>
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                  <Lock className="h-4.5 w-4.5 text-primary" />
                  Access & Password Lock Policies
                </CardTitle>
                <CardDescription>Configure authentication filters and default strength bounds.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 text-xs">
                
                {/* MFA enforcement */}
                <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-border rounded-xl">
                  <div>
                    <p className="font-bold text-foreground">Enforce Mandatory Multi-Factor Authentication (MFA)</p>
                    <p className="text-muted-foreground text-[10px]">Require all administrators and tenant users to configure MFA code syncs.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={mfaRequired}
                    onChange={(e) => setMfaRequired(e.target.checked)}
                    className="rounded border-slate-350 text-primary focus:ring-primary h-4.5 w-4.5 shrink-0 cursor-pointer"
                  />
                </div>

                {/* password limits */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Minimum Password Length</label>
                    <Input
                      type="number"
                      value={passwordMinLength}
                      onChange={(e) => setPasswordMinLength(Number(e.target.value))}
                      min={6}
                      className="bg-card border-border text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Session Expiration (Minutes)</label>
                    <Input
                      type="number"
                      value={sessionTimeout}
                      onChange={(e) => setSessionTimeout(Number(e.target.value))}
                      min={5}
                      className="bg-card border-border text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Failed Logins Lockout Threshold</label>
                    <Input
                      type="number"
                      value={failedAttemptsLockout}
                      onChange={(e) => setFailedAttemptsLockout(Number(e.target.value))}
                      min={3}
                      className="bg-card border-border text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground block mb-2">Special Character Requirement</label>
                    <div className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-900 border border-border rounded-lg">
                      <span className="text-[10px] text-muted-foreground">Require symbols & numbers</span>
                      <input
                        type="checkbox"
                        checked={passwordRequireSpecial}
                        onChange={(e) => setPasswordRequireSpecial(e.target.checked)}
                        className="rounded border-slate-350 text-primary h-4 w-4"
                      />
                    </div>
                  </div>
                </div>

                {/* IP Allowlist */}
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                    <Globe className="h-3.5 w-3.5" />
                    Global IP Range Allowlist
                  </label>
                  <p className="text-[10px] text-muted-foreground">
                    Comma separated list of static IP addresses. Leave empty to allow logins from any network gateway.
                  </p>
                  <Input
                    placeholder="e.g. 192.168.1.1, 10.0.0.5"
                    value={ipAllowlist}
                    onChange={(e) => setIpAllowlist(e.target.value)}
                    className="bg-card border-border font-mono text-sm"
                  />
                </div>

              </CardContent>
              <CardFooter className="border-t border-border pt-4 flex justify-end shrink-0">
                <Button type="submit" disabled={isSaving} className="flex items-center gap-1.5 font-bold">
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Applying parameters...' : 'Apply Policies'}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </div>

        {/* Right Dashboard Telemetry score */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <ShieldCheck className="h-4.5 w-4.5 text-emerald-500" />
                Security Health Check
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="flex flex-col items-center justify-center p-6 border border-dashed border-border rounded-xl bg-slate-50 dark:bg-slate-900/40 gap-2">
                <span className="text-4xl font-extrabold text-foreground tracking-tight">A+</span>
                <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  Secure Configuration
                </span>
              </div>
              <div className="space-y-2.5">
                <div className="flex justify-between items-center py-1.5 border-b border-border">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Server className="h-3.5 w-3.5 text-slate-400" />
                    SQL Isolation
                  </span>
                  <Badge variant="outline" className="text-emerald-500 border-emerald-100">Enforced</Badge>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                    TLS Gateway
                  </span>
                  <Badge variant="outline" className="text-emerald-500 border-emerald-100">Active</Badge>
                </div>
                <div className="flex justify-between items-center py-1.5 border-b border-border">
                  <span className="text-muted-foreground flex items-center gap-1">
                    <Activity className="h-3.5 w-3.5 text-slate-400" />
                    IP Allowlist
                  </span>
                  <span className="font-semibold text-slate-700 dark:text-slate-350">
                    {(security?.ipAllowlist || DEFAULT_SETTINGS.security.ipAllowlist).length > 0
                      ? `${(security?.ipAllowlist || DEFAULT_SETTINGS.security.ipAllowlist).length} constraints`
                      : 'Unrestricted'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
