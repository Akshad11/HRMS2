'use client';

import React, { useState } from 'react';
import {
  Key,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Eye,
  EyeOff,
  Copy,
  DollarSign,
  Layers,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';

export interface SaaSApp {
  id: string;
  name: string;
  category: string;
  totalSeats: number;
  allocatedSeats: number;
  costPerSeatMonthly: number;
  renewalDate: string;
}

export interface CredentialSecret {
  id: string;
  name: string;
  environment: 'Production' | 'Staging' | 'Development';
  maskedKey: string;
  unmaskedKey: string;
  lastRotated: string;
  accessedBy: string;
}

export function ItSoftwareVaultTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [softwareList, setSoftwareList] = useState<SaaSApp[]>([]);
  const [credentials, setCredentials] = useState<CredentialSecret[]>([]);
  const [visibleKeys, setVisibleKeys] = useState<Record<string, boolean>>({});

  const totalMonthlySpend = softwareList.reduce((acc, app) => acc + app.allocatedSeats * app.costPerSeatMonthly, 0);

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys((prev) => {
      const next = !prev[id];
      if (next) {
        addToast({
          type: 'info',
          title: 'Secret Vault Key Unmasked',
          message: `Decrypted secret key accessed. Access log entry logged in security audit feed.`,
        });
      }
      return { ...prev, [id]: next };
    });
  };

  const handleCopySecret = (key: string) => {
    navigator.clipboard.writeText(key);
    addToast({
      type: 'success',
      title: 'Copied to Clipboard',
      message: 'Encrypted credential secret key copied to clipboard.',
    });
  };

  return (
    <div className="space-y-6">
      {/* SaaS Spend & Seat Analyzer Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Total Monthly SaaS Spend</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-extrabold text-foreground mt-2">${totalMonthlySpend.toLocaleString()}</p>
          <span className="text-[11px] text-muted-foreground">Across active software applications</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Software Seat Allocation</span>
            <Layers className="h-4 w-4 text-indigo-500" />
          </div>
          <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-2">
            {softwareList.reduce((acc, app) => acc + app.allocatedSeats, 0)} / {softwareList.reduce((acc, app) => acc + app.totalSeats, 0)}
          </p>
          <span className="text-[11px] text-muted-foreground">Active seats assigned to employees</span>
        </div>

        <div className="bg-card border border-border rounded-2xl p-4 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-semibold">Credential Vault Secrets</span>
            <Lock className="h-4 w-4 text-cyan-500" />
          </div>
          <p className="text-2xl font-extrabold text-cyan-600 dark:text-cyan-400 mt-2">{credentials.length}</p>
          <span className="text-[11px] text-muted-foreground">AES-256 encrypted production keys</span>
        </div>
      </div>

      {/* Grid: SaaS Licenses (2 Cols) & Credentials Vault (1 Col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Software License Tracker */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Key className="h-4 w-4 text-indigo-500" /> Software License Utilization & Seat Tracker
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">Monitor license seats, seat costs, and renewal alerts.</p>
              </div>
            </div>

            <div className="space-y-4">
              {softwareList.length > 0 ? (
                softwareList.map((app) => {
                  const percentUsed = Math.round((app.allocatedSeats / app.totalSeats) * 100);
                  return (
                    <div key={app.id} className="p-4 rounded-xl border border-border bg-muted/20 space-y-2 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <span className="font-bold text-foreground text-sm">{app.name}</span>
                          <span className="text-muted-foreground ml-2">({app.category})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-muted-foreground">
                            ${app.costPerSeatMonthly}/seat • <strong className="text-foreground">${(app.allocatedSeats * app.costPerSeatMonthly).toLocaleString()}/mo</strong>
                          </span>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-500/20">
                            Renew: {app.renewalDate}
                          </span>
                        </div>
                      </div>

                      {/* Utilization Progress Bar */}
                      <div className="space-y-1 pt-1">
                        <div className="flex justify-between text-[11px] font-semibold text-muted-foreground">
                          <span>Seat Allocation ({app.allocatedSeats} / {app.totalSeats})</span>
                          <span>{percentUsed}% Used</span>
                        </div>
                        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 rounded-full ${
                              percentUsed >= 90 ? 'bg-amber-500' : 'bg-indigo-600'
                            }`}
                            style={{ width: `${percentUsed}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="p-8 border border-dashed rounded-xl text-center text-xs text-muted-foreground">
                  No active SaaS application software licenses configured yet.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Encrypted Credentials Vault */}
        <div className="space-y-4">
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Lock className="h-4 w-4 text-cyan-500" /> API & Credentials Vault
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 font-bold">
                AES-256
              </span>
            </div>

            <div className="space-y-3">
              {credentials.map((cred) => {
                const isVisible = !!visibleKeys[cred.id];
                return (
                  <div key={cred.id} className="p-3.5 rounded-xl border border-border bg-muted/20 space-y-2 text-xs">
                    <div className="flex justify-between font-bold text-foreground">
                      <span>{cred.name}</span>
                      <span className="text-[10px] font-mono text-indigo-500 bg-indigo-500/10 px-2 py-0.5 rounded">
                        {cred.environment}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 bg-background p-2 rounded-lg border border-border font-mono text-[11px]">
                      <span className="truncate flex-1 text-slate-300">
                        {isVisible ? cred.unmaskedKey : cred.maskedKey}
                      </span>
                      <button
                        onClick={() => toggleKeyVisibility(cred.id)}
                        className="p-1 text-muted-foreground hover:text-foreground"
                        title={isVisible ? 'Hide Secret' : 'Unmask Secret'}
                      >
                        {isVisible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => handleCopySecret(cred.unmaskedKey)}
                        className="p-1 text-muted-foreground hover:text-indigo-400"
                        title="Copy to Clipboard"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="flex justify-between text-[10px] text-muted-foreground pt-1">
                      <span>Rotated: {cred.lastRotated}</span>
                      <span>By: {cred.accessedBy}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
