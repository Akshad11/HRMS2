'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { PortalApiService } from '@/services/PortalApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Mail,
  Send,
  Code,
  Eye,
  Layers,
  Plus,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Zap,
  Users,
  Building2,
  Sparkles,
  RefreshCw,
  Copy,
  Type,
  FileCheck,
  ToggleLeft,
  ToggleRight,
  ChevronRight,
  X,
  Radio,
  Settings2,
} from 'lucide-react';

const WORKFLOW_EVENTS = [
  'NDA Digital Sign-off',
  'Contract Review Request',
  'IP Invention Disclosure',
  'GDPR Compliance Verification',
  'Confidential Grievance Record',
  'Employee Onboarding Completed',
  'Leave Request Approved',
];

const TARGET_ROLES = [
  'HR Team',
  'Legal Counsel',
  'Tenant Admin',
  'Employee',
  'All Employees',
];

const DEPARTMENTS = ['All', 'Engineering', 'Human Resources', 'Legal', 'Sales & Marketing', 'Operations', 'Finance'];

const EMAIL_TOKENS = [
  { token: '{{employee_name}}', label: 'Employee Name', example: 'Alex Morgan' },
  { token: '{{workflow_action}}', label: 'Workflow Event', example: 'NDA Digital Sign-off' },
  { token: '{{effective_date}}', label: 'Effective Date', example: new Date().toISOString().split('T')[0] },
  { token: '{{company_name}}', label: 'Company Name', example: 'ACME Enterprise Corp' },
  { token: '{{department}}', label: 'Department', example: 'Engineering' },
  { token: '{{action_url}}', label: 'Action Link URL', example: 'https://hrms.acme.com/portal/legal' },
  { token: '{{tenant_name}}', label: 'Tenant Name', example: 'ACME Tenant #102' },
];

export default function EmailAutomationPage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  // Active Tab
  const [activeTab, setActiveTab] = useState<'rules' | 'broadcast' | 'builder'>('builder');

  // HTML Email Builder State
  const [htmlTemplates, setHtmlTemplates] = useState<any[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<any | null>(null);
  const [editorForm, setEditorForm] = useState<any>({
    title: 'Custom HTML Email Template',
    subject: '📢 Important Notification for {{employee_name}}',
    category: 'General Notifications',
    brandColor: '#e11d48',
    htmlContent: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #0f172a; color: #f8fafc; border-radius: 16px; overflow: hidden; border: 1px solid #1e293b;">
  <div style="background: linear-gradient(135deg, #4c0519 0%, #0f172a 100%); padding: 32px; text-align: center; border-bottom: 1px solid #881337;">
    <div style="display: inline-block; background-color: rgba(225, 29, 72, 0.2); color: #fda4af; font-size: 11px; font-weight: bold; padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 12px;">Corporate Notice</div>
    <h1 style="margin: 0; font-size: 22px; font-weight: 800; color: #ffffff;">Notification Title</h1>
    <p style="margin: 6px 0 0 0; font-size: 13px; color: #cbd5e1;">Issued for {{company_name}}</p>
  </div>
  <div style="padding: 32px;">
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">Hello {{employee_name}},</p>
    <p style="font-size: 14px; line-height: 1.6; color: #e2e8f0;">This email is regarding your workflow event: <strong>{{workflow_action}}</strong> on <strong>{{effective_date}}</strong>.</p>
    <div style="text-align: center; margin: 28px 0;">
      <a href="{{action_url}}" style="background-color: #e11d48; color: #ffffff; text-decoration: none; font-size: 13px; font-weight: bold; padding: 12px 28px; border-radius: 10px; display: inline-block;">Open Action Link</a>
    </div>
  </div>
</div>`,
  });

  // Workflow Rules State
  const [workflowRules, setWorkflowRules] = useState<any[]>([]);
  const [showRuleModal, setShowRuleModal] = useState(false);
  const [newRuleEvent, setNewRuleEvent] = useState('NDA Digital Sign-off');
  const [newRuleTemplateId, setNewRuleTemplateId] = useState('');
  const [newRuleRecipients, setNewRuleRecipients] = useState<string[]>(['HR Team', 'Legal Counsel']);

  // Broadcast Dispatcher State
  const [broadcastSubject, setBroadcastSubject] = useState('');
  const [broadcastTargetGroup, setBroadcastTargetGroup] = useState('All Employees');
  const [broadcastDepartment, setBroadcastDepartment] = useState('All');
  const [broadcastTemplateId, setBroadcastTemplateId] = useState('');
  const [dispatchLogs, setDispatchLogs] = useState<any[]>([]);
  const [dispatching, setDispatching] = useState(false);

  // Live Test Data for Preview
  const [previewValues, setPreviewValues] = useState({
    employee_name: 'Alex Morgan',
    workflow_action: 'NDA Digital Sign-off',
    effective_date: new Date().toISOString().split('T')[0],
    company_name: 'ACME Enterprise Corp',
    department: 'Engineering',
    action_url: 'https://hrms.acme.com/portal/legal',
    tenant_name: 'ACME Global Tenant',
  });

  // ─── Fetch Data ────────────────────────────────────────────────────────────
  const fetchTemplates = async () => {
    try {
      const tpls = await PortalApiService.getHtmlEmailTemplates();
      setHtmlTemplates(tpls || []);
      if (tpls && tpls.length > 0 && !activeTemplate) {
        setActiveTemplate(tpls[0]);
        setEditorForm(tpls[0]);
        setNewRuleTemplateId(tpls[0].id);
        setBroadcastTemplateId(tpls[0].id);
      }
    } catch {
      setHtmlTemplates([]);
    }
  };

  const fetchRules = async () => {
    try {
      const rules = await PortalApiService.getWorkflowEmailRules();
      setWorkflowRules(rules || []);
    } catch {
      setWorkflowRules([]);
    }
  };

  const fetchLogs = async () => {
    try {
      const logs = await PortalApiService.getEmailDispatchLogs();
      setDispatchLogs(logs || []);
    } catch {
      setDispatchLogs([]);
    }
  };

  useEffect(() => {
    fetchTemplates();
    fetchRules();
    fetchLogs();
  }, []);

  // ─── HTML Email Builder Actions ───────────────────────────────────────────
  const handleSelectTemplate = (tpl: any) => {
    setActiveTemplate(tpl);
    setEditorForm({ ...tpl });
  };

  const handleCreateNewTemplate = () => {
    const blank = {
      id: null,
      title: 'New HTML Email Template',
      subject: 'Notice for {{employee_name}}',
      category: 'General Notifications',
      brandColor: '#e11d48',
      htmlContent: `<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0f172a; color: #ffffff; padding: 24px; border-radius: 12px;">\n  <h2>Custom HTML Notice</h2>\n  <p>Hello {{employee_name}},</p>\n  <p>Enter email body text here...</p>\n</div>`,
    };
    setActiveTemplate(blank);
    setEditorForm(blank);
  };

  const handleInsertToken = (token: string) => {
    setEditorForm((prev: any) => ({
      ...prev,
      htmlContent: (prev.htmlContent || '') + ` ${token} `,
    }));
    addToast({ type: 'info', title: 'Token Inserted', message: `Inserted ${token} into HTML editor.` });
  };

  const handleSaveTemplate = async () => {
    if (!editorForm.title) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Template title is required.' });
      return;
    }
    try {
      const saved = await PortalApiService.saveHtmlEmailTemplate(editorForm);
      addToast({ type: 'success', title: 'Template Saved', message: `Saved HTML Template "${saved.title}".` });
      fetchTemplates();
      setActiveTemplate(saved);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.message || 'Could not save HTML template.' });
    }
  };

  const handleDeleteTemplate = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete HTML template "${title}"?`)) return;
    try {
      await PortalApiService.deleteHtmlEmailTemplate(id);
      addToast({ type: 'success', title: 'Template Deleted', message: 'HTML template removed.' });
      fetchTemplates();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  // Rendered HTML string with replaced tokens for Live Preview
  const getRenderedHtml = () => {
    let html = editorForm.htmlContent || '';
    Object.entries(previewValues).forEach(([token, val]) => {
      const reg = new RegExp(`{{\\s*${token}\\s*}}`, 'g');
      html = html.replace(reg, val);
    });
    return html;
  };

  // ─── Workflow Email Rules Actions ──────────────────────────────────────────
  const handleSaveRule = async () => {
    try {
      await PortalApiService.saveWorkflowEmailRule({
        eventName: newRuleEvent,
        templateId: newRuleTemplateId || (htmlTemplates[0] ? htmlTemplates[0].id : ''),
        recipients: newRuleRecipients,
        enabled: true,
      });
      addToast({ type: 'success', title: 'Rule Created', message: `Automated email trigger attached to "${newRuleEvent}".` });
      setShowRuleModal(false);
      fetchRules();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Rule Failed', message: err.message });
    }
  };

  const handleToggleRule = async (rule: any) => {
    try {
      await PortalApiService.saveWorkflowEmailRule({
        ...rule,
        enabled: !rule.enabled,
      });
      fetchRules();
      addToast({ type: 'info', title: 'Rule Updated', message: `Rule ${rule.eventName} ${!rule.enabled ? 'Enabled' : 'Disabled'}.` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Toggle Failed', message: err.message });
    }
  };

  const handleDeleteRule = async (id: string) => {
    try {
      await PortalApiService.deleteWorkflowEmailRule(id);
      addToast({ type: 'success', title: 'Rule Removed', message: 'Workflow trigger deleted.' });
      fetchRules();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  // ─── Broadcast Dispatcher Action ──────────────────────────────────────────
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!broadcastSubject) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Subject line is required.' });
      return;
    }

    setDispatching(true);
    try {
      const res = await PortalApiService.sendBroadcastEmail({
        subject: broadcastSubject,
        targetGroup: broadcastTargetGroup,
        selectedDepartment: broadcastDepartment,
        templateId: broadcastTemplateId,
      });

      addToast({
        type: 'success',
        title: 'Broadcast Dispatched!',
        message: res.message || `Dispatched notice to ${broadcastTargetGroup}.`,
      });

      setBroadcastSubject('');
      fetchLogs();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Broadcast Failed', message: err.message || 'Error sending broadcast.' });
    } finally {
      setDispatching(false);
    }
  };

  return (
    <HasPermission anyPermission={['legal.manage', 'company.settings', 'documents.view']}>
      <div className="space-y-8 pb-12">
        {/* Page Header */}
        <PageHeader
          title="Workflow Email Automation & HTML Builder"
          description="Configure automated workflow email triggers, Tenant Admin bulk broadcast dispatchers, and custom HTML email templates."
        />

        {/* Banner Header */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-rose-950 via-slate-900 to-indigo-950 border border-rose-800/40 text-white shadow-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-bold border border-rose-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Email Automation Engine</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white">
              Workflow Email Triggers & HTML Designer
            </h2>
            <p className="text-xs text-rose-200/90 leading-relaxed">
              Automatically trigger targeted HTML email notices to HR, Legal, Tenant Admins, or employees whenever workflow steps complete.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 font-mono text-xs bg-slate-950/90 px-4 py-3 rounded-2xl border border-slate-800 shadow-inner">
              <Zap className="h-4 w-4 text-amber-400" />
              <span className="text-slate-400">Rules Active:</span>
              <span className="text-amber-400 font-bold">{workflowRules.filter((r) => r.enabled).length} Triggers</span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs bg-slate-950/90 px-4 py-3 rounded-2xl border border-slate-800 shadow-inner">
              <Mail className="h-4 w-4 text-rose-400" />
              <span className="text-slate-400">Dispatches:</span>
              <span className="text-white font-bold">{dispatchLogs.length} Sent</span>
            </div>
          </div>
        </div>

        {/* ─── TAB NAVIGATION ─────────────────────────────────────────────────── */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-2">
          <button
            onClick={() => setActiveTab('builder')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'builder'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Code className="h-4 w-4" />
            <span>1. Full HTML Email Builder</span>
          </button>

          <button
            onClick={() => setActiveTab('rules')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'rules'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Zap className="h-4 w-4" />
            <span>2. Workflow Email Automation Rules</span>
          </button>

          <button
            onClick={() => setActiveTab('broadcast')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs font-bold transition-all ${
              activeTab === 'broadcast'
                ? 'bg-rose-600 text-white shadow-lg shadow-rose-900/30'
                : 'bg-slate-900/60 text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Send className="h-4 w-4" />
            <span>3. Tenant Admin Broadcast Dispatcher</span>
          </button>
        </div>

        {/* ─── TAB 1: FULL HTML EMAIL BUILDER & LIVE PREVIEW ──────────────────── */}
        {activeTab === 'builder' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Sidebar: Templates & Tokens Palette */}
            <div className="space-y-6">
              {/* Template Selector Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Layers className="h-4 w-4 text-rose-400" /> HTML Templates
                  </h3>
                  <Button
                    onClick={handleCreateNewTemplate}
                    size="sm"
                    className="bg-rose-600 hover:bg-rose-700 text-white text-xs gap-1 rounded-xl"
                  >
                    <Plus className="h-3.5 w-3.5" /> New Template
                  </Button>
                </div>

                <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                  {htmlTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      onClick={() => handleSelectTemplate(tpl)}
                      className={`p-3 rounded-2xl border text-xs cursor-pointer transition-all ${
                        activeTemplate?.id === tpl.id
                          ? 'bg-rose-950/60 border-rose-500/80 text-white shadow-md'
                          : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="font-bold flex items-center justify-between">
                        <span>{tpl.title}</span>
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: tpl.brandColor || '#e11d48' }} />
                      </div>
                      <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1">
                        <span className="text-rose-400 font-semibold">{tpl.category}</span>
                        <span>{tpl.updatedAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Tokens Palette */}
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl">
                <div className="flex items-center gap-2">
                  <Type className="h-4 w-4 text-rose-400" />
                  <h3 className="text-sm font-bold text-white">Dynamic Email Tokens</h3>
                </div>
                <p className="text-[11px] text-slate-400">Click to insert placeholder tokens into subject line or HTML code editor:</p>

                <div className="flex flex-wrap gap-2">
                  {EMAIL_TOKENS.map((t) => (
                    <button
                      key={t.token}
                      onClick={() => handleInsertToken(t.token)}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500 text-xs font-mono text-rose-300 hover:bg-rose-950/40 transition-all text-left group"
                    >
                      <span className="font-bold">{t.token}</span>
                      <span className="block text-[9px] text-slate-500 group-hover:text-slate-300">{t.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Main Column: Dual Code Editor & Live Preview */}
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
                {/* Editor Action Header */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div>
                    <h3 className="text-base font-bold text-white">HTML Email Editor & Brand Customizer</h3>
                    <p className="text-xs text-slate-400">Edit HTML markup, subject lines, and brand accent colors.</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      onClick={handleSaveTemplate}
                      className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold gap-1.5 rounded-xl"
                    >
                      <FileCheck className="h-3.5 w-3.5" /> Save HTML Template
                    </Button>

                    {activeTemplate?.id && (
                      <Button
                        onClick={() => handleDeleteTemplate(activeTemplate.id, activeTemplate.title)}
                        variant="outline"
                        className="border-rose-900/40 text-rose-400 hover:bg-rose-950/40 text-xs rounded-xl"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Form Controls */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Template Title</label>
                    <Input
                      value={editorForm.title}
                      onChange={(e) => setEditorForm({ ...editorForm, title: e.target.value })}
                      className="bg-slate-950 border-slate-800 text-xs text-white"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-bold text-slate-300">Email Subject Line (with Tokens)</label>
                    <Input
                      value={editorForm.subject}
                      onChange={(e) => setEditorForm({ ...editorForm, subject: e.target.value })}
                      className="bg-slate-950 border-slate-800 text-xs text-white font-mono"
                    />
                  </div>
                </div>

                {/* HTML Source Code Editor */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Code className="h-4 w-4 text-rose-400" /> HTML Source Code Editor
                    </label>
                    <span className="text-[10px] text-slate-400">Inline styles supported</span>
                  </div>
                  <textarea
                    rows={10}
                    value={editorForm.htmlContent}
                    onChange={(e) => setEditorForm({ ...editorForm, htmlContent: e.target.value })}
                    className="w-full p-4 bg-slate-950 border border-slate-800 rounded-2xl text-xs font-mono text-slate-200 focus:outline-none focus:border-rose-500 leading-relaxed"
                  />
                </div>

                {/* REAL-TIME LIVE HTML PREVIEW */}
                <div className="space-y-3 pt-4 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
                      <Eye className="h-4 w-4" /> Live Rendered Email Preview
                    </label>
                    <span className="text-[10px] text-slate-400">Responsive Email Preview</span>
                  </div>

                  <div className="p-6 bg-slate-950 rounded-2xl border border-slate-800 overflow-hidden shadow-inner">
                    <div
                      dangerouslySetInnerHTML={{ __html: getRenderedHtml() }}
                      className="w-full overflow-x-auto"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ─── TAB 2: WORKFLOW EMAIL AUTOMATION RULES ─────────────────────────── */}
        {activeTab === 'rules' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between bg-slate-900 p-5 rounded-3xl border border-slate-800 shadow-xl">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-400" /> Automated Workflow Trigger Rules
                </h3>
                <p className="text-xs text-slate-400">Map completed workflow steps to automatic HTML email dispatchers.</p>
              </div>

              <Button
                onClick={() => setShowRuleModal(true)}
                className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-2 rounded-2xl px-5"
              >
                <Plus className="h-4 w-4" /> Create Automation Rule
              </Button>
            </div>

            {/* Rules Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {workflowRules.map((rule) => (
                <div
                  key={rule.id}
                  className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-3xl p-5 space-y-4 flex flex-col justify-between shadow-xl"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold">
                        Trigger: Workflow Step
                      </span>

                      <button
                        onClick={() => handleToggleRule(rule)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold transition-all ${
                          rule.enabled
                            ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                            : 'bg-slate-800 text-slate-400 border border-slate-700'
                        }`}
                      >
                        {rule.enabled ? <ToggleRight className="h-4 w-4 text-emerald-400" /> : <ToggleLeft className="h-4 w-4 text-slate-400" />}
                        <span>{rule.enabled ? 'Active' : 'Disabled'}</span>
                      </button>
                    </div>

                    <h4 className="text-sm font-bold text-white">{rule.eventName}</h4>

                    <div className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-xs font-mono space-y-1.5 text-slate-300">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Attached Template:</span>
                        <span className="text-rose-400 font-bold">
                          {htmlTemplates.find((t) => t.id === rule.templateId)?.title || rule.templateId}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Target Recipients:</span>
                        <span className="text-white font-bold">{rule.recipients?.join(', ')}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800/80">
                    <Button
                      onClick={() => handleDeleteRule(rule.id)}
                      variant="outline"
                      className="border-rose-900/40 text-rose-400 hover:bg-rose-950/40 text-xs rounded-xl"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove Rule
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ─── TAB 3: TENANT ADMIN BROADCAST DISPATCHER ────────────────────────── */}
        {activeTab === 'broadcast' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left Column: Broadcast Dispatch Console */}
            <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl">
              <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
                <div className="p-3 rounded-2xl bg-rose-600/20 text-rose-400">
                  <Send className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Tenant Admin Bulk Broadcast Console</h3>
                  <p className="text-xs text-slate-400">Dispatch required notices, policy items, or announcements to all or selected employees.</p>
                </div>
              </div>

              <form onSubmit={handleSendBroadcast} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Broadcast Subject Line</label>
                  <Input
                    placeholder="e.g. Mandatory Annual Policy Sign-off Required"
                    value={broadcastSubject}
                    onChange={(e) => setBroadcastSubject(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-xs text-white"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Target Employee Group</label>
                    <select
                      value={broadcastTargetGroup}
                      onChange={(e) => setBroadcastTargetGroup(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5"
                    >
                      <option value="All Employees">All Company Employees (142 Active)</option>
                      <option value="Department">Specific Department</option>
                      <option value="HR & Legal Only">HR & Legal Team Only (12 Members)</option>
                    </select>
                  </div>

                  {broadcastTargetGroup === 'Department' && (
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-slate-300">Select Department</label>
                      <select
                        value={broadcastDepartment}
                        onChange={(e) => setBroadcastDepartment(e.target.value)}
                        className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5"
                      >
                        {DEPARTMENTS.filter((d) => d !== 'All').map((d) => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-300">Attach HTML Email Template</label>
                    <select
                      value={broadcastTemplateId}
                      onChange={(e) => setBroadcastTemplateId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5"
                    >
                      {htmlTemplates.map((t) => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-800 flex justify-end">
                  <Button
                    type="submit"
                    disabled={dispatching || !broadcastSubject}
                    className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs gap-2 rounded-2xl px-6 py-2.5 shadow-lg shadow-rose-950"
                  >
                    <Send className="h-4 w-4" />
                    {dispatching ? 'Sending Broadcast...' : 'Dispatch Broadcast Email Now'}
                  </Button>
                </div>
              </form>
            </div>

            {/* Right Column: Dispatch History Logs */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileCheck className="h-4 w-4 text-emerald-400" /> Recent Email Dispatch Logs
              </h3>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {dispatchLogs.map((log) => (
                  <div key={log.id} className="p-3 bg-slate-950 rounded-2xl border border-slate-800 text-xs space-y-1.5 font-mono">
                    <div className="flex items-center justify-between">
                      <span className="text-white font-bold truncate max-w-[180px]">{log.subject}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold border border-emerald-500/20">
                        {log.status}
                      </span>
                    </div>
                    <div className="flex justify-between text-[10px] text-slate-400">
                      <span>Group: {log.targetGroup}</span>
                      <span>{log.recipientsCount} Recipients</span>
                    </div>
                    <div className="text-[10px] text-slate-500">{new Date(log.timestamp).toLocaleString()}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ─── CREATE RULE MODAL ──────────────────────────────────────────────── */}
        {showRuleModal && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Zap className="h-5 w-5 text-amber-400" /> Add Workflow Email Trigger Rule
                </h3>
                <button onClick={() => setShowRuleModal(false)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Select Workflow Event Trigger</label>
                  <select
                    value={newRuleEvent}
                    onChange={(e) => setNewRuleEvent(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5"
                  >
                    {WORKFLOW_EVENTS.map((ev) => (
                      <option key={ev} value={ev}>{ev}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Attach HTML Email Template</label>
                  <select
                    value={newRuleTemplateId}
                    onChange={(e) => setNewRuleTemplateId(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 text-xs text-white rounded-xl px-3 py-2.5"
                  >
                    {htmlTemplates.map((t) => (
                      <option key={t.id} value={t.id}>{t.title}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-300">Select Target Recipients</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {TARGET_ROLES.map((role) => {
                      const selected = newRuleRecipients.includes(role);
                      return (
                        <button
                          key={role}
                          type="button"
                          onClick={() => {
                            if (selected) {
                              setNewRuleRecipients(newRuleRecipients.filter((r) => r !== role));
                            } else {
                              setNewRuleRecipients([...newRuleRecipients, role]);
                            }
                          }}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                            selected
                              ? 'bg-rose-600 text-white border-rose-500 shadow-md'
                              : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
                          }`}
                        >
                          {role}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                  <Button type="button" variant="ghost" onClick={() => setShowRuleModal(false)} className="text-xs text-slate-400">
                    Cancel
                  </Button>
                  <Button onClick={handleSaveRule} className="bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl">
                    Save Automation Rule
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}
