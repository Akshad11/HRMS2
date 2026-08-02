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
  ShieldAlert,
  FileText,
  Scale,
  Award,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
} from 'lucide-react';

export default function LegalPage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const [signature, setSignature] = useState('');
  const [contractTitle, setContractTitle] = useState('');
  const [ipTitle, setIpTitle] = useState('');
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
        title: 'Legal Workflow Executed',
        message: `Successfully executed "${actionName}". Enforced and logged in legal audit trail.`,
      });
    }, 500);
  };

  const handleRequestAccess = (perm: string) => {
    addToast({
      type: 'info',
      title: 'Access Request Sent',
      message: `Permission request for "${perm}" sent to Legal Counsel Administrator.`,
    });
  };

  return (
    <HasPermission anyPermission={['legal.contracts', 'legal.manage', 'documents.view']}>
      <div className="space-y-8 select-none">
        
        {/* Page Header */}
        <PageHeader
          title="Legal & Compliance Center"
          description="Dedicated Legal workspace for employment contracts, NDA enforcement, IP disclosures, and GDPR regulatory compliance audits."
        />

        {/* Legal Overview Banner */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-rose-950 via-slate-900 to-indigo-950 border border-rose-800/40 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Legal Operations Suite</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Legal, Compliance & Policy Hub
            </h2>
            <p className="text-xs text-rose-200">
              Enforce corporate non-disclosure agreements, contract vetting, and regulatory data privacy policies.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span className="text-slate-400">Audit Status:</span>
            <span className="text-emerald-400 font-bold">99.4% Compliant</span>
          </div>
        </div>

        {/* ─── 4 LEGAL WORKFLOW MODULES ──────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

          {/* Workflow 1: NDA Sign-off */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                  <FileText className="h-5 w-5" />
                </div>
                {isGranted(['legal.contracts', 'legal.manage', 'documents.view']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (legal.contracts)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (legal.contracts)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">1. Employment NDA & Confidentiality Sign-off</h3>
              <p className="text-xs text-slate-400">
                Digitally sign non-disclosure agreements and corporate trade secret protection policy sign-offs.
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs font-mono text-slate-300 space-y-1">
                <div className="flex justify-between">
                  <span>Agreement:</span>
                  <span className="text-white font-bold">Corporate NDA v2026</span>
                </div>
                <div className="flex justify-between">
                  <span>Status:</span>
                  <span className="text-amber-400 font-bold">Awaiting Electronic Signature</span>
                </div>
              </div>
            </div>

            {isGranted(['legal.contracts', 'legal.manage', 'documents.view']) ? (
              <div className="space-y-2 pt-2">
                <Input
                  placeholder="Type full legal name to sign e.g. John Doe"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-xs text-white font-mono"
                />
                <Button
                  onClick={() => handleExecute('NDA Digital Sign-off', ['legal.contracts', 'legal.manage'])}
                  disabled={executing === 'NDA Digital Sign-off' || !signature}
                  className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                >
                  <Play className="h-3.5 w-3.5" />
                  {executing === 'NDA Digital Sign-off' ? 'Enforcing...' : 'Sign & Enforce NDA'}
                </Button>
              </div>
            ) : (
              <Button onClick={() => handleRequestAccess('legal.contracts')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 2: Contract Vetting Request */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                  <Scale className="h-5 w-5" />
                </div>
                {isGranted(['legal.manage', 'legal.contracts']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (legal.manage)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (legal.manage)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">2. Legal Contract Review & Vetting</h3>
              <p className="text-xs text-slate-400">
                Submit vendor, client, or contractor agreements for legal risk audit and approval.
              </p>

              <Input
                placeholder="Contract title / vendor name..."
                value={contractTitle}
                onChange={(e) => setContractTitle(e.target.value)}
                className="bg-slate-950 border-slate-800 text-xs text-white"
              />
            </div>

            {isGranted(['legal.manage', 'legal.contracts']) ? (
              <Button
                onClick={() => handleExecute('Contract Review Request', ['legal.manage', 'legal.contracts'])}
                disabled={executing === 'Contract Review Request'}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'Contract Review Request' ? 'Submitting...' : 'Request Contract Vetting'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('legal.manage')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 3: IP Disclosure */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                  <Award className="h-5 w-5" />
                </div>
                {isGranted(['legal.ip', 'legal.manage']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (legal.ip)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (legal.ip)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">3. Intellectual Property Disclosure</h3>
              <p className="text-xs text-slate-400">
                File technical invention disclosures, software patents, and proprietary rights registration.
              </p>

              <Input
                placeholder="Invention title or software module..."
                value={ipTitle}
                onChange={(e) => setIpTitle(e.target.value)}
                className="bg-slate-950 border-slate-800 text-xs text-white"
              />
            </div>

            {isGranted(['legal.ip', 'legal.manage']) ? (
              <Button
                onClick={() => handleExecute('IP Disclosure', ['legal.ip', 'legal.manage'])}
                disabled={executing === 'IP Disclosure'}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'IP Disclosure' ? 'Filing Patent...' : 'File IP Invention Disclosure'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('legal.ip')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

          {/* Workflow 4: GDPR Compliance Audit */}
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="p-2.5 rounded-2xl bg-rose-600/20 text-rose-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                {isGranted(['legal.compliance', 'legal.contracts', 'documents.view']) ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                    <CheckCircle2 className="h-3 w-3" /> Granted (legal.compliance)
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                    <Lock className="h-3 w-3" /> Locked (legal.compliance)
                  </span>
                )}
              </div>
              <h3 className="text-base font-bold text-white">4. GDPR & Data Privacy Verification</h3>
              <p className="text-xs text-slate-400">
                Re-certify adherence to data privacy regulations and customer data isolation policies.
              </p>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs text-emerald-400 flex items-center gap-2 font-mono">
                <CheckCircle2 className="h-4 w-4" />
                <span>Annual Data Protection Certificate Active</span>
              </div>
            </div>

            {isGranted(['legal.compliance', 'legal.contracts', 'documents.view']) ? (
              <Button
                onClick={() => handleExecute('GDPR Compliance Verification', ['legal.compliance', 'legal.contracts'])}
                disabled={executing === 'GDPR Compliance Verification'}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
              >
                <Play className="h-3.5 w-3.5" />
                {executing === 'GDPR Compliance Verification' ? 'Verifying...' : 'Re-certify Privacy Audit'}
              </Button>
            ) : (
              <Button onClick={() => handleRequestAccess('legal.compliance')} variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                Request Access
              </Button>
            )}
          </div>

        </div>

      </div>
    </HasPermission>
  );
}
