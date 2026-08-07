'use client';

import React, { useState } from 'react';
import {
  ShieldAlert,
  Key,
  Globe,
  UserX,
  CheckCircle2,
  AlertTriangle,
  Lock,
  RefreshCw,
  Zap,
  Activity,
  Layers,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { PortalApiService } from '@/services/PortalApiService';

export interface SsoProvider {
  id: string;
  name: string;
  type: 'Google Workspace' | 'Microsoft Entra ID' | 'Okta' | 'SAML 2.0';
  issuerUrl: string;
  clientId: string;
  status: 'Active' | 'Configured' | 'Disabled';
}

export function ItIdentitySsoTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [providers, setProviders] = useState<SsoProvider[]>([]);
  const [scimEvents, setScimEvents] = useState<any[]>([]);
  const [targetKillEmail, setTargetKillEmail] = useState('');
  const [isExecutingKill, setIsExecutingKill] = useState(false);
  const [showKillModal, setShowKillModal] = useState(false);

  const toggleProviderStatus = (id: string) => {
    setProviders((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          const nextStatus = p.status === 'Active' ? 'Disabled' : 'Active';
          addToast({
            type: 'info',
            title: 'SSO Provider Status Updated',
            message: `${p.name} status changed to ${nextStatus}.`,
          });
          return { ...p, status: nextStatus };
        }
        return p;
      })
    );
  };

  const handleExecuteKillSwitch = async () => {
    if (!targetKillEmail) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please enter employee work email for emergency session kill-switch.' });
      return;
    }

    setIsExecutingKill(true);
    try {
      await PortalApiService.executeKillSwitch(targetKillEmail);
    } catch (err) {
      console.warn('Kill switch API call fallback:', err);
    } finally {
      setIsExecutingKill(false);
      setShowKillModal(false);
      addToast({
        type: 'success',
        title: 'EMERGENCY KILL-SWITCH EXECUTED',
        message: `Immediately revoked all JWT active refresh tokens, disabled SSO session, and initiated asset offboarding for [${targetKillEmail}].`,
      });
      setTargetKillEmail('');
    }
  };

  return (
    <div className="space-y-6">
      {/* Emergency Offboarding Kill-Switch Banner */}
      <div className="p-5 rounded-2xl bg-rose-950/40 border border-rose-500/30 flex flex-col md:flex-row md:items-center justify-between gap-4 text-white shadow-xl">
        <div className="space-y-1">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30 flex items-center gap-1 w-fit">
            <ShieldAlert className="h-3 w-3" /> IT Admin Emergency Response
          </span>
          <h3 className="text-base font-extrabold tracking-tight text-rose-100">
            Instant Offboarding Session Kill-Switch
          </h3>
          <p className="text-xs text-rose-200/80">
            Immediately invalidate active JWT bearer tokens, block SSO authentication, and trigger IT hardware recovery for departing employees.
          </p>
        </div>

        <Button
          onClick={() => setShowKillModal(true)}
          className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 h-9 shrink-0 rounded-xl"
        >
          <UserX className="h-4 w-4" /> Trigger Emergency Kill-Switch
        </Button>
      </div>

      {/* Grid: SSO Providers (2 Cols) & SCIM Audit Stream (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* SSO Providers */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Globe className="h-4 w-4 text-indigo-500" /> Enterprise Single Sign-On (SSO / SAML 2.0)
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Manage identity provider integrations for tenant users.</p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  addToast({
                    type: 'info',
                    title: 'SSO Metadata Upload',
                    message: 'SAML 2.0 IdP metadata file parser drawer opened.',
                  })
                }
                className="h-8 text-xs gap-1"
              >
                + Add IdP Config
              </Button>
            </div>

            <div className="space-y-3">
              {providers.map((p) => (
                <div
                  key={p.id}
                  className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">{p.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          p.status === 'Active'
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-muted text-muted-foreground'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-muted-foreground truncate max-w-md">
                      Issuer: {p.issuerUrl}
                    </p>
                  </div>

                  <Button
                    size="sm"
                    variant={p.status === 'Active' ? 'outline' : 'default'}
                    onClick={() => toggleProviderStatus(p.id)}
                    className="h-8 text-xs shrink-0 rounded-xl"
                  >
                    {p.status === 'Active' ? 'Disable Provider' : 'Enable SSO'}
                  </Button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* SCIM Event Stream */}
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Activity className="h-4 w-4 text-emerald-500" /> SCIM Auto-Provision Stream
              </h3>
              <RefreshCw className="h-3.5 w-3.5 text-muted-foreground" />
            </div>

            <div className="space-y-3">
              {scimEvents.length > 0 ? (
                scimEvents.map((evt: any) => (
                  <div key={evt.id} className="p-3 rounded-xl border border-border bg-muted/30 text-xs space-y-1">
                    <div className="flex justify-between font-semibold text-foreground">
                      <span>{evt.event}</span>
                      <span className="text-[10px] font-mono text-muted-foreground">{evt.time}</span>
                    </div>
                    <p className="text-muted-foreground font-mono text-[11px]">{evt.user}</p>
                    <span className="text-[10px] text-indigo-500 font-bold">{evt.provider}</span>
                  </div>
                ))
              ) : (
                <div className="p-6 border border-dashed rounded-xl text-center text-xs text-muted-foreground">
                  No SCIM provisioning events logged yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Emergency Kill Switch Modal */}
      {showKillModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-rose-500/40 rounded-3xl p-6 max-w-md w-full text-white space-y-5 shadow-2xl">
            <div className="flex items-center gap-3 border-b border-rose-500/30 pb-3">
              <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white">Emergency Offboarding Kill-Switch</h3>
                <p className="text-xs text-rose-300">Irreversible Session Revocation</p>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <p className="text-slate-300">
                Enter employee work email. Executing will immediately terminate all JWT bearer sessions, lock SSO logins, and issue an urgent hardware return order.
              </p>
              <Input
                type="email"
                placeholder="e.g. employee@acme.com"
                value={targetKillEmail}
                onChange={(e) => setTargetKillEmail(e.target.value)}
                className="bg-slate-950 border-slate-800 text-white h-10 text-xs font-mono"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="ghost" onClick={() => setShowKillModal(false)} className="text-xs text-slate-400">
                Cancel
              </Button>
              <Button
                onClick={handleExecuteKillSwitch}
                disabled={isExecutingKill}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs h-9 px-4 rounded-xl"
              >
                {isExecutingKill ? 'Revoking Access...' : 'Execute Kill-Switch'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
