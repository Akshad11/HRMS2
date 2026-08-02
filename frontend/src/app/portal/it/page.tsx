'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  HardDrive,
  Laptop,
  Key,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';

export default function ItInfrastructurePage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const [deviceType, setDeviceType] = useState('MacBook Pro M3');
  const [toolName, setToolName] = useState('GitHub Copilot Enterprise');
  const [incidentType, setIncidentType] = useState('Suspicious Phishing Email');
  const [executing, setExecuting] = useState<string | null>(null);

  const userRole = (user?.role || '').toLowerCase();
  const isAdmin = userRole.includes('admin') || userRole === 'super_admin';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  const handleExecute = (actionName: string, requiredPerms: string[]) => {
    if (!isGranted(requiredPerms)) {
      addToast({
        type: 'error',
        title: 'Permission Denied',
        message: `Action blocked: Required permission [${requiredPerms.join(', ')}] missing.`,
      });
      return;
    }

    setExecuting(actionName);
    setTimeout(() => {
      setExecuting(null);
      addToast({
        type: 'success',
        title: 'IT Workflow Executed',
        message: `Successfully executed "${actionName}". IT ticket & SOC log updated.`,
      });
    }, 500);
  };

  const handleRequestAccess = (perm: string) => {
    addToast({
      type: 'info',
      title: 'Access Request Sent',
      message: `Permission request for "${perm}" sent to IT Helpdesk Admin.`,
    });
  };

  return (
    <HasPermission anyPermission={['it.manage', 'asset.assign', 'asset.view']}>
      <div className="space-y-8 select-none">
        
        {/* Page Header */}
        <PageHeader
          title="IT Infrastructure & Tech Services Console"
          description="Dedicated IT workspace for workstation allocations, SaaS license provisioning, password/MFA resets, and SOC security incident alerts."
        />

        {/* IT Overview Banner */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-cyan-950 via-slate-900 to-indigo-950 border border-cyan-800/40 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>IT & Tech Operations Suite</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              IT Provisioning & Security Services
            </h2>
            <p className="text-xs text-cyan-200">
              Manage hardware allocations, VPN credentials, SaaS license seats, and MFA security resets.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            <span className="text-slate-400">VPN Status:</span>
            <span className="text-emerald-400 font-bold">Connected • Secure</span>
          </div>
        </div>

        {/* ─── 4 IT WORKFLOW MODULES ──────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Workflow 1: Hardware Device Request */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-cyan-600/20 text-cyan-400">
                  <Laptop className="h-5 w-5" />
                </div>
                {isGranted(['asset.view', 'asset.assign', 'it.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (asset.view)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (asset.view)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">1. Hardware Allocation & Laptop Provisioning</h3>
              <p className="text-xs text-slate-400">
                Request new workstations, 4K monitors, or replacement peripheral hardware from IT inventory.
              </p>

              <select
                value={deviceType}
                onChange={(e) => setDeviceType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
              >
                <option value="MacBook Pro M3">MacBook Pro 16" M3 Max</option>
                <option value="Dell UltraSharp 4K">Dell UltraSharp 32" 4K Monitor</option>
                <option value="Keychron Keyboard">Keychron Wireless Mechanical Keyboard</option>
              </select>
            </div>

            {isGranted(['asset.view', 'asset.assign', 'it.manage']) ? (
              <Button
                onClick={() => handleExecute('Hardware Request', ['asset.view', 'asset.assign', 'it.manage'])}
                disabled={executing === 'Hardware Request'}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'Hardware Request' ? 'Submitting...' : 'Submit Device Provisioning Request'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('asset.view')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 2: Software License Request */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-cyan-600/20 text-cyan-400">
                  <Key className="h-5 w-5" />
                </div>
                {isGranted(['it.software.request', 'it.manage', 'asset.assign']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (it.software)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (it.software)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">2. Software License & Cloud Access</h3>
              <p className="text-xs text-slate-400">
                Request access licenses for GitHub Copilot, AWS cloud consoles, Figma Pro, or Slack.
              </p>

              <select
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
              >
                <option value="GitHub Copilot Enterprise">GitHub Copilot Enterprise</option>
                <option value="AWS Cloud Admin Console">AWS Cloud Admin Console</option>
                <option value="Figma Professional Seat">Figma Professional Seat</option>
                <option value="JetBrains All Products Pack">JetBrains All Products Pack</option>
              </select>
            </div>

            {isGranted(['it.software.request', 'it.manage', 'asset.assign']) ? (
              <Button
                onClick={() => handleExecute('Software License Request', ['it.software.request', 'it.manage'])}
                disabled={executing === 'Software License Request'}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'Software License Request' ? 'Provisioning...' : 'Request SaaS Tool Access'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('it.software.request')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 3: Password & MFA Reset */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-cyan-600/20 text-cyan-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                {isGranted(['it.mfa.reset', 'user.update', 'helpdesk.create']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (it.mfa.reset)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (it.mfa.reset)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">3. Password & MFA Security Reset</h3>
              <p className="text-xs text-slate-400">
                Trigger self-service MFA authenticator re-enrollment or VPN access key resets.
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 flex justify-between">
                <span>Account Email:</span>
                <span className="text-white font-bold">{user?.email}</span>
              </div>
            </div>

            {isGranted(['it.mfa.reset', 'user.update', 'helpdesk.create']) ? (
              <Button
                onClick={() => handleExecute('MFA Security Reset', ['it.mfa.reset', 'user.update'])}
                disabled={executing === 'MFA Security Reset'}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'MFA Security Reset' ? 'Generating...' : 'Trigger MFA Credential Reset'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('it.mfa.reset')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 4: Security Phishing Incident Report */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                  <AlertCircle className="h-5 w-5" />
                </div>
                {isGranted(['it.security', 'helpdesk.create', 'it.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (it.security)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (it.security)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">4. Report Security Phishing Incident</h3>
              <p className="text-xs text-slate-400">
                Immediately flag suspicious email threats or malware activity to IT Security SOC.
              </p>

              <select
                value={incidentType}
                onChange={(e) => setIncidentType(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
              >
                <option value="Suspicious Phishing Email">Suspicious Phishing Email</option>
                <option value="Unauthorized Device Access">Unauthorized Device Access</option>
                <option value="Malware Alert">Malware / Ransomware Threat</option>
              </select>
            </div>

            {isGranted(['it.security', 'helpdesk.create', 'it.manage']) ? (
              <Button
                onClick={() => handleExecute('Security Alert Report', ['it.security', 'helpdesk.create'])}
                disabled={executing === 'Security Alert Report'}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'Security Alert Report' ? 'Dispatching SOC Alert...' : 'Dispatch IT Security Alert'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('it.security')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

        </div>

      </div>
    </HasPermission>
  );
}
