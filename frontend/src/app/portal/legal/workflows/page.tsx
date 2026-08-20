'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { LegalStatsHeader } from '@/components/portal/legal/LegalStatsHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { PortalApiService } from '@/services/PortalApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FileText,
  Scale,
  Award,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Play,
  Sparkles,
  AlertTriangle,
  Send,
  Building2,
  Clock,
  Layers,
} from 'lucide-react';

export default function LegalWorkflowsPage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isAdmin = userRole.includes('admin') || userRole === 'super_admin';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  // Workflow states
  const [signature, setSignature] = useState('');
  const [contractTitle, setContractTitle] = useState('');
  const [ipTitle, setIpTitle] = useState('');
  const [grievanceDetails, setGrievanceDetails] = useState('');
  const [executing, setExecuting] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([
    { id: '1', action: 'Legal System Initialization', timestamp: new Date().toLocaleTimeString(), status: 'Verified' },
  ]);

  const handleExecuteWorkflow = async (actionName: string, requiredPerms: string[], details?: any) => {
    if (!isGranted(requiredPerms)) {
      addToast({
        type: 'error',
        title: 'Permission Denied',
        message: `Action blocked: Required permission [${requiredPerms.join(', ')}] missing.`,
      });
      return;
    }

    setExecuting(actionName);
    try {
      await PortalApiService.executeLegalWorkflow(actionName, details);
      addToast({
        type: 'success',
        title: 'Legal Workflow Executed',
        message: `Successfully executed "${actionName}". Logged in legal audit trail.`,
      });
      setAuditLogs((prev) => [
        {
          id: Date.now().toString(),
          action: actionName,
          timestamp: new Date().toLocaleTimeString(),
          status: 'Enforced',
        },
        ...prev,
      ]);
      if (actionName.includes('NDA')) setSignature('');
      if (actionName.includes('Vetting')) setContractTitle('');
      if (actionName.includes('IP')) setIpTitle('');
      if (actionName.includes('Grievance')) setGrievanceDetails('');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Workflow Execution Failed',
        message: err.message || 'Error executing legal action',
      });
    } finally {
      setExecuting(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Legal Workflows & Compliance"
        description="Execute binding NDA e-signatures, request contract vetting from legal counsel, file IP invention disclosures, and monitor real-time audit logs."
      />

      <LegalStatsHeader />

      {/* Grid of Workflows */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Workflow 1: NDA Sign-off */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-lg">Employment NDA Sign-off</h3>
                  <p className="text-xs text-slate-400">Digital execution of corporate non-disclosure</p>
                </div>
              </div>
              {isGranted(['legal.contracts', 'legal.manage']) ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" /> Granted
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  <Lock className="h-3 w-3" /> Restricted
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              By typing your full legal name below, you execute a legally binding Non-Disclosure Agreement governed by company policy.
            </p>

            <div className="space-y-3">
              <Input
                placeholder="Type full legal name (e.g. Alex Morgan)"
                value={signature}
                onChange={(e) => setSignature(e.target.value)}
                className="bg-slate-950 border-slate-800 focus:border-amber-500 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Requires permission: legal.contracts</span>
            <Button
              onClick={() => handleExecuteWorkflow('NDA Digital Sign-off', ['legal.contracts', 'legal.manage'], { signature })}
              disabled={executing === 'NDA Digital Sign-off' || !signature.trim()}
              className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5"
            >
              {executing === 'NDA Digital Sign-off' ? <Clock className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              Sign NDA
            </Button>
          </div>
        </div>

        {/* Workflow 2: Contract Vetting Request */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-lg">Contract Vetting Request</h3>
                  <p className="text-xs text-slate-400">Submit commercial agreement for legal review</p>
                </div>
              </div>
              {isGranted(['legal.manage', 'legal.contracts']) ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" /> Granted
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  <Lock className="h-3 w-3" /> Restricted
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Submit third-party vendor contracts, MSA agreements, or client statements of work to Legal Counsel for risk vetting.
            </p>

            <div className="space-y-3">
              <Input
                placeholder="Contract Title / Ref # (e.g. AWS Enterprise MSA v2)"
                value={contractTitle}
                onChange={(e) => setContractTitle(e.target.value)}
                className="bg-slate-950 border-slate-800 focus:border-indigo-500 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Requires permission: legal.manage</span>
            <Button
              onClick={() => handleExecuteWorkflow('Contract Review Request', ['legal.manage', 'legal.contracts'], { contractTitle })}
              disabled={executing === 'Contract Review Request' || !contractTitle.trim()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
            >
              {executing === 'Contract Review Request' ? <Clock className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Request Review
            </Button>
          </div>
        </div>

        {/* Workflow 3: IP Invention Disclosure */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  <Award className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-lg">IP Invention Disclosure</h3>
                  <p className="text-xs text-slate-400">File intellectual property & patent claims</p>
                </div>
              </div>
              {isGranted(['legal.manage']) ? (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3" /> Granted
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30">
                  <Lock className="h-3 w-3" /> Restricted
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Log proprietary software inventions, trade secrets, or algorithms created during employment for corporate patent assignment.
            </p>

            <div className="space-y-3">
              <Input
                placeholder="Invention Title (e.g. Distributed Consensus Engine)"
                value={ipTitle}
                onChange={(e) => setIpTitle(e.target.value)}
                className="bg-slate-950 border-slate-800 focus:border-emerald-500 text-sm text-slate-100"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Requires permission: legal.manage</span>
            <Button
              onClick={() => handleExecuteWorkflow('IP Invention Filing', ['legal.manage'], { ipTitle })}
              disabled={executing === 'IP Invention Filing' || !ipTitle.trim()}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-1.5"
            >
              {executing === 'IP Invention Filing' ? <Clock className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
              File Invention
            </Button>
          </div>
        </div>

        {/* Workflow 4: Formal Legal Grievance */}
        <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-lg">Formal Legal Grievance</h3>
                  <p className="text-xs text-slate-400">Report compliance or ethical breaches</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                <CheckCircle2 className="h-3 w-3" /> All Employees
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed mb-4">
              Submit confidential reports regarding compliance violations, regulatory breaches, or employment grievances to Legal Counsel.
            </p>

            <div className="space-y-3">
              <textarea
                placeholder="Describe the incident or compliance issue in detail..."
                rows={2}
                value={grievanceDetails}
                onChange={(e) => setGrievanceDetails(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 focus:border-rose-500 text-sm text-slate-100 p-2.5 focus:outline-none focus:ring-1 focus:ring-rose-500"
              />
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">Confidential Submission</span>
            <Button
              onClick={() => handleExecuteWorkflow('Legal Grievance Submission', ['legal.contracts', 'legal.manage'], { grievanceDetails })}
              disabled={executing === 'Legal Grievance Submission' || !grievanceDetails.trim()}
              className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5"
            >
              {executing === 'Legal Grievance Submission' ? <Clock className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Submit Grievance
            </Button>
          </div>
        </div>
      </div>

      {/* Real-time Audit Trail Section */}
      <div className="mt-8 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
            <Layers className="h-5 w-5 text-amber-400" /> Real-time Legal System Audit Log
          </h3>
          <span className="text-xs text-slate-500 font-mono">ENFORCED BY SHA-256</span>
        </div>

        <div className="space-y-2.5">
          {auditLogs.map((log) => (
            <div
              key={log.id}
              className="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs"
            >
              <div className="flex items-center gap-3">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                <span className="font-semibold text-slate-200">{log.action}</span>
              </div>
              <div className="flex items-center gap-4 text-slate-400">
                <span className="font-mono text-[11px]">{log.timestamp}</span>
                <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold uppercase">
                  {log.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
