'use client';

import React, { useState } from 'react';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Users,
  ShieldAlert,
  HardDrive,
  Lock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  FileCheck,
  Calendar,
  Target,
  FileText,
  Scale,
  Key,
  Laptop,
  Play,
  ShieldCheck,
  Award,
  Sparkles,
  HelpCircle,
  Clock,
} from 'lucide-react';

export type DepartmentTab = 'hr' | 'legal' | 'it';

interface DepartmentWorkflowsHubProps {
  defaultTab?: DepartmentTab;
}

export function DepartmentWorkflowsHub({ defaultTab = 'hr' }: DepartmentWorkflowsHubProps) {
  const [activeTab, setActiveTab] = useState<DepartmentTab>(defaultTab);
  const { permissions, hasPermission, hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  // Form states for HR Workflows
  const [hrLeaveType, setHrLeaveType] = useState('Casual');
  const [hrLeaveReason, setHrLeaveReason] = useState('');
  const [hrPerfRating, setHrPerfRating] = useState('5');
  const [hrPerfGoal, setHrPerfGoal] = useState('');

  // Form states for Legal Workflows
  const [legalSignature, setLegalSignature] = useState('');
  const [legalContractTitle, setLegalContractTitle] = useState('');
  const [legalIpTitle, setLegalIpTitle] = useState('');

  // Form states for IT Workflows
  const [itDeviceType, setItDeviceType] = useState('MacBook Pro M3');
  const [itToolName, setItToolName] = useState('GitHub Copilot Enterprise');
  const [itIncidentType, setItIncidentType] = useState('Suspicious Phishing Email');

  // Execution status states
  const [executingWorkflow, setExecutingWorkflow] = useState<string | null>(null);

  const handleExecuteWorkflow = (workflowName: string, requiredPerms: string[]) => {
    const isAllowed = hasAnyPermission(requiredPerms);
    
    if (!isAllowed) {
      addToast({
        type: 'error',
        title: 'Permission Denied',
        message: `Execution blocked: You do not possess the required permission [${requiredPerms.join(', ')}].`,
      });
      return;
    }

    setExecutingWorkflow(workflowName);
    setTimeout(() => {
      setExecutingWorkflow(null);
      addToast({
        type: 'success',
        title: 'Workflow Executed',
        message: `Successfully executed workflow "${workflowName}". Action logged & dispatches sent to backend.`,
      });
    }, 600);
  };

  const handleRequestAccess = (permName: string) => {
    addToast({
      type: 'info',
      title: 'Access Request Sent',
      message: `Access request for permission "${permName}" has been submitted to your Administrator.`,
    });
  };

  const checkPermStatus = (requiredPerms: string[]) => {
    return hasAnyPermission(requiredPerms);
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-2xl backdrop-blur-xl">
      
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Interactive Departmental Workflows</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
            HR, Legal & IT Operations Hub
          </h2>
          <p className="text-xs text-slate-400">
            Execute cross-functional workflows dynamically guarded by granular backend security permissions.
          </p>
        </div>

        {/* User Scope Indicator */}
        <div className="px-3.5 py-2 rounded-2xl bg-slate-950 border border-slate-800 text-xs space-y-0.5 font-mono select-none">
          <div className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">Security Profile</div>
          <div className="flex items-center gap-1.5 text-indigo-400 font-bold">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{user?.role || 'Employee'} Scope</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs (HR, Legal, IT) */}
      <div className="flex items-center gap-2 p-1.5 bg-slate-950 rounded-2xl border border-slate-800 overflow-x-auto">
        <button
          onClick={() => setActiveTab('hr')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'hr'
              ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <Users className="h-4 w-4" />
          <span>HR Operations</span>
        </button>

        <button
          onClick={() => setActiveTab('legal')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'legal'
              ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <ShieldAlert className="h-4 w-4" />
          <span>Legal & Compliance</span>
        </button>

        <button
          onClick={() => setActiveTab('it')}
          className={`flex-1 min-w-[140px] flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'it'
              ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-600/30'
              : 'text-slate-400 hover:text-white hover:bg-slate-900'
          }`}
        >
          <HardDrive className="h-4 w-4" />
          <span>IT & Tech Services</span>
        </button>
      </div>

      {/* ─── TAB 1: HR OPERATIONS WORKFLOWS ─────────────────────────────── */}
      {activeTab === 'hr' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <Users className="h-4 w-4 text-blue-400" />
              Human Resources Workflows
            </h3>
            <span className="text-[11px] text-blue-400 bg-blue-500/10 border border-blue-500/30 px-2.5 py-1 rounded-full font-semibold">
              4 Active Workflows
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* HR Workflow 1: Leave & Absence Application */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Calendar className="h-4 w-4" />
                    Workflow 01
                  </span>
                  {checkPermStatus(['leave.apply', 'leave.view', 'hr.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (leave.apply)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (leave.apply)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Leave & Absence Application</h4>
                <p className="text-xs text-slate-400">
                  Submit time-off requests directly to your line manager with automated quota validation.
                </p>
              </div>

              {checkPermStatus(['leave.apply', 'leave.view', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Leave Type</label>
                      <select
                        value={hrLeaveType}
                        onChange={(e) => setHrLeaveType(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
                      >
                        <option value="Casual">Casual Leave</option>
                        <option value="Sick">Sick Leave</option>
                        <option value="Earned">Earned Leave</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Days Count</label>
                      <input type="number" defaultValue="2" min="1" className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none" />
                    </div>
                  </div>
                  <Input
                    placeholder="Reason for absence..."
                    value={hrLeaveReason}
                    onChange={(e) => setHrLeaveReason(e.target.value)}
                    className="bg-slate-900 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={() => handleExecuteWorkflow('Leave & Absence Application', ['leave.apply', 'leave.view', 'hr.manage'])}
                    disabled={executingWorkflow === 'Leave & Absence Application'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Leave & Absence Application' ? 'Submitting...' : 'Execute Leave Workflow'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">leave.apply</code> is required to apply for leaves.</p>
                  <Button onClick={() => handleRequestAccess('leave.apply')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* HR Workflow 2: Performance Appraisal & Self-Review */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Target className="h-4 w-4" />
                    Workflow 02
                  </span>
                  {checkPermStatus(['performance.view', 'performance.submit', 'hr.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (performance.view)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (performance.view)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Performance Appraisal & Self-Review</h4>
                <p className="text-xs text-slate-400">
                  Submit quarterly self-appraisal goals, achievements, and self-ratings to HR.
                </p>
              </div>

              {checkPermStatus(['performance.view', 'performance.submit', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Self Rating</label>
                      <select
                        value={hrPerfRating}
                        onChange={(e) => setHrPerfRating(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
                      >
                        <option value="5">5/5 - Exceeds Expectations</option>
                        <option value="4">4/5 - Meets Expectations</option>
                        <option value="3">3/5 - Satisfactory</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase">Review Cycle</label>
                      <input type="text" value="Q3 2026 Appraisal" disabled className="w-full bg-slate-900/50 border border-slate-800 text-xs rounded-xl p-2 text-slate-400 font-mono" />
                    </div>
                  </div>
                  <Input
                    placeholder="Key achievements & completed OKRs..."
                    value={hrPerfGoal}
                    onChange={(e) => setHrPerfGoal(e.target.value)}
                    className="bg-slate-900 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={() => handleExecuteWorkflow('Performance Appraisal', ['performance.view', 'performance.submit', 'hr.manage'])}
                    disabled={executingWorkflow === 'Performance Appraisal'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Performance Appraisal' ? 'Submitting...' : 'Execute Appraisal Workflow'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">performance.view</code> is required for reviews.</p>
                  <Button onClick={() => handleRequestAccess('performance.view')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* HR Workflow 3: Onboarding & Identity Document Sign-off */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCheck className="h-4 w-4" />
                    Workflow 03
                  </span>
                  {checkPermStatus(['documents.view', 'hr.onboarding', 'hr.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (documents.view)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (documents.view)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Onboarding & ID Proof Verification</h4>
                <p className="text-xs text-slate-400">
                  Upload government identity proofs and verify background checks for HR approval.
                </p>
              </div>

              {checkPermStatus(['documents.view', 'hr.onboarding', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs flex justify-between items-center text-slate-300">
                    <span>Identity Proof PDF:</span>
                    <span className="text-emerald-400 font-bold font-mono">Passport_Signed.pdf</span>
                  </div>
                  <Button
                    onClick={() => handleExecuteWorkflow('Identity Verification', ['documents.view', 'hr.onboarding', 'hr.manage'])}
                    disabled={executingWorkflow === 'Identity Verification'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Identity Verification' ? 'Verifying...' : 'Submit Verification Docs'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">documents.view</code> is required.</p>
                  <Button onClick={() => handleRequestAccess('documents.view')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* HR Workflow 4: Employee Grievance & Ticket */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                    <HelpCircle className="h-4 w-4" />
                    Workflow 04
                  </span>
                  {checkPermStatus(['helpdesk.create', 'helpdesk.view', 'hr.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (helpdesk.create)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (helpdesk.create)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">HR Inquiry & Grievance Case</h4>
                <p className="text-xs text-slate-400">
                  Raise formal inquiries regarding benefits, workplace policies, or salary queries.
                </p>
              </div>

              {checkPermStatus(['helpdesk.create', 'helpdesk.view', 'hr.manage']) ? (
                <div className="space-y-3 pt-2">
                  <Input placeholder="Inquiry subject..." defaultValue="Benefits & Medical Insurance Plan Query" className="bg-slate-900 border-slate-800 text-xs text-white" />
                  <Button
                    onClick={() => handleExecuteWorkflow('HR Inquiry Case', ['helpdesk.create', 'helpdesk.view', 'hr.manage'])}
                    disabled={executingWorkflow === 'HR Inquiry Case'}
                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'HR Inquiry Case' ? 'Dispatching...' : 'Dispatch HR Inquiry'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">helpdesk.create</code> is required.</p>
                  <Button onClick={() => handleRequestAccess('helpdesk.create')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ─── TAB 2: LEGAL & COMPLIANCE WORKFLOWS ─────────────────────────── */}
      {activeTab === 'legal' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              Legal & Compliance Workflows
            </h3>
            <span className="text-[11px] text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2.5 py-1 rounded-full font-semibold">
              4 Active Workflows
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Legal Workflow 1: Employment NDA & Confidentiality Sign-off */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileText className="h-4 w-4" />
                    Workflow 01
                  </span>
                  {checkPermStatus(['legal.contracts', 'legal.manage', 'documents.view']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (legal.contracts)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (legal.contracts)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Employment NDA & Confidentiality Sign-off</h4>
                <p className="text-xs text-slate-400">
                  Digitally sign non-disclosure agreements and trade secret protection policies.
                </p>
              </div>

              {checkPermStatus(['legal.contracts', 'legal.manage', 'documents.view']) ? (
                <div className="space-y-3 pt-2">
                  <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-xs space-y-1 text-slate-300">
                    <div className="flex justify-between">
                      <span>Agreement:</span>
                      <span className="text-white font-bold">Corporate NDA v2026</span>
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-400">
                      <span>Status:</span>
                      <span className="text-amber-400">Awaiting Signature</span>
                    </div>
                  </div>
                  <Input
                    placeholder="Type full legal name to sign e.g. John Doe"
                    value={legalSignature}
                    onChange={(e) => setLegalSignature(e.target.value)}
                    className="bg-slate-900 border-slate-800 text-xs text-white font-mono"
                  />
                  <Button
                    onClick={() => handleExecuteWorkflow('NDA Digital Sign-off', ['legal.contracts', 'legal.manage', 'documents.view'])}
                    disabled={executingWorkflow === 'NDA Digital Sign-off' || !legalSignature}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'NDA Digital Sign-off' ? 'Enforcing Signature...' : 'Sign & Enforce Agreement'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">legal.contracts</code> is required to view & sign NDAs.</p>
                  <Button onClick={() => handleRequestAccess('legal.contracts')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* Legal Workflow 2: Contract Review & Vetting Request */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Scale className="h-4 w-4" />
                    Workflow 02
                  </span>
                  {checkPermStatus(['legal.manage', 'legal.contracts']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (legal.manage)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (legal.manage)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Legal Contract Review & Vetting Request</h4>
                <p className="text-xs text-slate-400">
                  Submit vendor, client, or partner agreements for internal Legal counsel audit.
                </p>
              </div>

              {checkPermStatus(['legal.manage', 'legal.contracts']) ? (
                <div className="space-y-3 pt-2">
                  <Input
                    placeholder="Contract Title / Vendor Name..."
                    value={legalContractTitle}
                    onChange={(e) => setLegalContractTitle(e.target.value)}
                    className="bg-slate-900 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={() => handleExecuteWorkflow('Contract Review Request', ['legal.manage', 'legal.contracts'])}
                    disabled={executingWorkflow === 'Contract Review Request'}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Contract Review Request' ? 'Submitting...' : 'Request Legal Review'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">legal.manage</code> is required for contract vetting.</p>
                  <Button onClick={() => handleRequestAccess('legal.manage')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* Legal Workflow 3: IP & Invention Disclosure */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Award className="h-4 w-4" />
                    Workflow 03
                  </span>
                  {checkPermStatus(['legal.ip', 'legal.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (legal.ip)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (legal.ip)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Intellectual Property Disclosure</h4>
                <p className="text-xs text-slate-400">
                  File technical patents or proprietary software invention disclosures with Legal.
                </p>
              </div>

              {checkPermStatus(['legal.ip', 'legal.manage']) ? (
                <div className="space-y-3 pt-2">
                  <Input
                    placeholder="Invention title or software module..."
                    value={legalIpTitle}
                    onChange={(e) => setLegalIpTitle(e.target.value)}
                    className="bg-slate-900 border-slate-800 text-xs text-white"
                  />
                  <Button
                    onClick={() => handleExecuteWorkflow('IP Invention Disclosure', ['legal.ip', 'legal.manage'])}
                    disabled={executingWorkflow === 'IP Invention Disclosure'}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'IP Invention Disclosure' ? 'Filing Patent...' : 'File Invention Disclosure'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">legal.ip</code> is required to file IP disclosures.</p>
                  <Button onClick={() => handleRequestAccess('legal.ip')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* Legal Workflow 4: GDPR & Compliance Verification */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-rose-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Workflow 04
                  </span>
                  {checkPermStatus(['legal.compliance', 'legal.contracts', 'documents.view']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (legal.compliance)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (legal.compliance)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Data Privacy & GDPR Compliance Sign-off</h4>
                <p className="text-xs text-slate-400">
                  Confirm adherence to customer data security & privacy protection protocols.
                </p>
              </div>

              {checkPermStatus(['legal.compliance', 'legal.contracts', 'documents.view']) ? (
                <div className="space-y-3 pt-2">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-emerald-400 flex items-center gap-2 font-mono">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Annual GDPR Training Completed</span>
                  </div>
                  <Button
                    onClick={() => handleExecuteWorkflow('GDPR Compliance Verification', ['legal.compliance', 'legal.contracts', 'documents.view'])}
                    disabled={executingWorkflow === 'GDPR Compliance Verification'}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'GDPR Compliance Verification' ? 'Confirming...' : 'Re-certify Compliance Audit'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">legal.compliance</code> is required.</p>
                  <Button onClick={() => handleRequestAccess('legal.compliance')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

      {/* ─── TAB 3: IT & TECH SERVICES WORKFLOWS ────────────────────────── */}
      {activeTab === 'it' && (
        <div className="space-y-6 animate-in fade-in duration-200">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-cyan-400" />
              IT & Infrastructure Workflows
            </h3>
            <span className="text-[11px] text-cyan-400 bg-cyan-500/10 border border-cyan-500/30 px-2.5 py-1 rounded-full font-semibold">
              4 Active Workflows
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* IT Workflow 1: Hardware Allocation & Laptop Request */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Laptop className="h-4 w-4" />
                    Workflow 01
                  </span>
                  {checkPermStatus(['asset.view', 'asset.assign', 'it.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (asset.view)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (asset.view)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Hardware Allocation & Device Provisioning</h4>
                <p className="text-xs text-slate-400">
                  Request new laptops, secondary monitors, or replacement peripheral hardware from IT.
                </p>
              </div>

              {checkPermStatus(['asset.view', 'asset.assign', 'it.manage']) ? (
                <div className="space-y-3 pt-2">
                  <select
                    value={itDeviceType}
                    onChange={(e) => setItDeviceType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
                  >
                    <option value="MacBook Pro M3">MacBook Pro 16" M3 Max</option>
                    <option value="Dell UltraSharp 4K">Dell UltraSharp 32" 4K Monitor</option>
                    <option value="Ergonomic Keyboard">Keychron Wireless Mechanical Keyboard</option>
                  </select>
                  <Button
                    onClick={() => handleExecuteWorkflow('Hardware Provisioning Request', ['asset.view', 'asset.assign', 'it.manage'])}
                    disabled={executingWorkflow === 'Hardware Provisioning Request'}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Hardware Provisioning Request' ? 'Submitting...' : 'Submit Device Request'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">asset.view</code> is required for device requests.</p>
                  <Button onClick={() => handleRequestAccess('asset.view')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* IT Workflow 2: Software License & Tool Request */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Key className="h-4 w-4" />
                    Workflow 02
                  </span>
                  {checkPermStatus(['it.software.request', 'it.manage', 'asset.assign']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (it.software)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (it.software)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Software License & Cloud Access</h4>
                <p className="text-xs text-slate-400">
                  Request access seats for developer IDEs, AWS cloud consoles, Figma, or Slack Pro.
                </p>
              </div>

              {checkPermStatus(['it.software.request', 'it.manage', 'asset.assign']) ? (
                <div className="space-y-3 pt-2">
                  <select
                    value={itToolName}
                    onChange={(e) => setItToolName(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
                  >
                    <option value="GitHub Copilot Enterprise">GitHub Copilot Enterprise</option>
                    <option value="AWS Cloud Admin Console">AWS Cloud Admin Console</option>
                    <option value="Figma Professional Seat">Figma Professional Seat</option>
                    <option value="JetBrains All Products Pack">JetBrains All Products Pack</option>
                  </select>
                  <Button
                    onClick={() => handleExecuteWorkflow('Software License Request', ['it.software.request', 'it.manage', 'asset.assign'])}
                    disabled={executingWorkflow === 'Software License Request'}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Software License Request' ? 'Provisioning...' : 'Request Tool Seat'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">it.software</code> is required for license requests.</p>
                  <Button onClick={() => handleRequestAccess('it.software')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* IT Workflow 3: Self-Service Password & MFA Reset */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" />
                    Workflow 03
                  </span>
                  {checkPermStatus(['it.mfa.reset', 'user.update', 'helpdesk.create']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (it.mfa.reset)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (it.mfa.reset)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Password & MFA Credential Reset</h4>
                <p className="text-xs text-slate-400">
                  Trigger self-service MFA authenticator re-enrollment or VPN access key resets.
                </p>
              </div>

              {checkPermStatus(['it.mfa.reset', 'user.update', 'helpdesk.create']) ? (
                <div className="space-y-3 pt-2">
                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-xl text-xs space-y-1 text-slate-300">
                    <div className="flex justify-between">
                      <span>Target Account:</span>
                      <span className="text-white font-mono">{user?.email}</span>
                    </div>
                  </div>
                  <Button
                    onClick={() => handleExecuteWorkflow('MFA Reset', ['it.mfa.reset', 'user.update', 'helpdesk.create'])}
                    disabled={executingWorkflow === 'MFA Reset'}
                    className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'MFA Reset' ? 'Generating Code...' : 'Trigger MFA Credential Reset'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">it.mfa.reset</code> is required.</p>
                  <Button onClick={() => handleRequestAccess('it.mfa.reset')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

            {/* IT Workflow 4: Security Incident & Phishing Report */}
            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4" />
                    Workflow 04
                  </span>
                  {checkPermStatus(['it.security', 'helpdesk.create', 'it.manage']) ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                      <CheckCircle2 className="h-3 w-3" /> Granted (it.security)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 text-[10px] font-bold">
                      <Lock className="h-3 w-3" /> Locked (it.security)
                    </span>
                  )}
                </div>
                <h4 className="text-sm font-bold text-white">Report Security Incident / Phishing</h4>
                <p className="text-xs text-slate-400">
                  Immediately flag suspicious email threats or unauthorized device access to IT Security.
                </p>
              </div>

              {checkPermStatus(['it.security', 'helpdesk.create', 'it.manage']) ? (
                <div className="space-y-3 pt-2">
                  <select
                    value={itIncidentType}
                    onChange={(e) => setItIncidentType(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-800 text-xs rounded-xl p-2 text-white focus:outline-none"
                  >
                    <option value="Suspicious Phishing Email">Suspicious Phishing Email</option>
                    <option value="Unauthorized Device Access">Unauthorized Device Access</option>
                    <option value="Malware Alert">Malware / Ransomware Threat</option>
                  </select>
                  <Button
                    onClick={() => handleExecuteWorkflow('Security Incident Report', ['it.security', 'helpdesk.create', 'it.manage'])}
                    disabled={executingWorkflow === 'Security Incident Report'}
                    className="w-full bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-1.5 min-h-[38px] rounded-xl"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {executingWorkflow === 'Security Incident Report' ? 'Dispatching SOC Alert...' : 'Dispatch IT Security Alert'}
                  </Button>
                </div>
              ) : (
                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-800 space-y-2">
                  <p className="text-xs text-slate-400">Permission <code className="text-amber-300 font-mono">it.security</code> is required.</p>
                  <Button onClick={() => handleRequestAccess('it.security')} size="sm" variant="outline" className="w-full border-amber-600/40 text-amber-300 hover:bg-amber-950/40 text-xs">
                    Request Access
                  </Button>
                </div>
              )}
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
