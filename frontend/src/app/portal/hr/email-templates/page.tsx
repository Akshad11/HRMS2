'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, EmailTemplate } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Mail,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Send,
  Eye,
  Sparkles,
  CheckCircle2,
  XCircle,
  FileText,
  Layers,
  Code,
  Globe,
  Info,
  X,
  Copy,
  Check,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';

const CATEGORY_OPTIONS = [
  { id: 'ALL', label: 'All Templates', icon: Layers },
  { id: 'ONBOARDING', label: 'Onboarding', color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-200 dark:border-indigo-800' },
  { id: 'LEAVE', label: 'Leave & Absence', color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800' },
  { id: 'RECRUITMENT', label: 'Recruitment', color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-200 dark:border-purple-800' },
  { id: 'PAYROLL', label: 'Payroll & Comp', color: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800' },
  { id: 'GENERAL', label: 'General / Announcements', color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800' },
];

const AVAILABLE_PLACEHOLDERS = [
  { token: '{{employee_name}}', label: 'Employee Name', desc: 'Full name of employee' },
  { token: '{{company_name}}', label: 'Company Name', desc: 'Legal organization name' },
  { token: '{{department}}', label: 'Department', desc: 'Assigned department name' },
  { token: '{{designation}}', label: 'Designation', desc: 'Assigned job title' },
  { token: '{{employee_id}}', label: 'Employee Code', desc: 'Generated Employee ID' },
  { token: '{{login_url}}', label: 'Portal Link', desc: 'Employee Portal URL' },
  { token: '{{leave_type}}', label: 'Leave Type', desc: 'Category of leave request' },
  { token: '{{start_date}}', label: 'Start Date', desc: 'Effective start date' },
  { token: '{{end_date}}', label: 'End Date', desc: 'Effective end date' },
  { token: '{{manager_name}}', label: 'Manager Name', desc: 'Direct manager full name' },
  { token: '{{candidate_name}}', label: 'Candidate Name', desc: 'Recruitment candidate name' },
  { token: '{{job_title}}', label: 'Job Opening Title', desc: 'Title of vacant job opening' },
  { token: '{{salary}}', label: 'Salary / Compensation', desc: 'Salary amount string' },
];

export default function HrEmailTemplatesPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modal State
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Partial<EmailTemplate>>({
    name: '',
    code: '',
    category: 'GENERAL',
    subject: '',
    body: '',
    placeholders: [],
    isActive: true,
  });
  const [editorTab, setEditorTab] = useState<'edit' | 'preview'>('edit');
  const [isSaving, setIsSaving] = useState(false);

  // Test Send Modal State
  const [isTestModalOpen, setIsTestModalOpen] = useState(false);
  const [targetTestTemplate, setTargetTestTemplate] = useState<EmailTemplate | null>(null);
  const [testRecipient, setTestRecipient] = useState('');
  const [isSendingTest, setIsSendingTest] = useState(false);

  const fetchTemplates = async () => {
    setIsLoading(true);
    try {
      const data = await CompanyApiService.getEmailTemplates();
      setTemplates(data);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Failed to load templates',
        message: err.message || 'Could not fetch email templates.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const filteredTemplates = templates.filter((t) => {
    const matchesCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
    const matchesQuery =
      searchQuery === '' ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  const handleOpenCreateModal = () => {
    setEditingTemplate({
      name: '',
      code: '',
      category: 'GENERAL',
      subject: '',
      body: '<h2>Hello {{employee_name}},</h2>\n<p>Write your email template content here...</p>',
      placeholders: ['employee_name', 'company_name'],
      isActive: true,
      isSystem: false,
    });
    setEditorTab('edit');
    setIsEditModalOpen(true);
  };

  const handleOpenEditModal = (tmpl: EmailTemplate) => {
    setEditingTemplate({ ...tmpl });
    setEditorTab('edit');
    setIsEditModalOpen(true);
  };

  const handleSaveTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTemplate.name || !editingTemplate.subject || !editingTemplate.body) {
      addToast({
        type: 'error',
        title: 'Missing Required Fields',
        message: 'Please provide Template Name, Subject, and Email Body content.',
      });
      return;
    }

    setIsSaving(true);
    try {
      if (editingTemplate.id) {
        await CompanyApiService.updateEmailTemplate(editingTemplate.id, editingTemplate);
        addToast({
          type: 'success',
          title: 'Template Updated',
          message: `Email template '${editingTemplate.name}' saved successfully.`,
        });
      } else {
        await CompanyApiService.createEmailTemplate(editingTemplate);
        addToast({
          type: 'success',
          title: 'Template Created',
          message: `Custom template '${editingTemplate.name}' created successfully.`,
        });
      }
      setIsEditModalOpen(false);
      fetchTemplates();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Action Failed',
        message: err.response?.data?.message || err.message || 'Failed to save email template.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTemplate = async (tmpl: EmailTemplate) => {
    if (tmpl.isSystem) {
      addToast({
        type: 'error',
        title: 'System Protected',
        message: 'Standard system email templates cannot be deleted.',
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete custom template '${tmpl.name}'?`)) return;

    try {
      await CompanyApiService.deleteEmailTemplate(tmpl.id);
      addToast({
        type: 'success',
        title: 'Template Deleted',
        message: `Email template '${tmpl.name}' was removed.`,
      });
      fetchTemplates();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.response?.data?.message || err.message || 'Failed to delete template.',
      });
    }
  };

  const handleOpenTestModal = (tmpl: EmailTemplate) => {
    setTargetTestTemplate(tmpl);
    setTestRecipient('');
    setIsTestModalOpen(true);
  };

  const handleSendTestEmail = async () => {
    if (!targetTestTemplate || !testRecipient) {
      addToast({
        type: 'error',
        title: 'Recipient Required',
        message: 'Please enter a recipient email address.',
      });
      return;
    }

    setIsSendingTest(true);
    try {
      const res = await CompanyApiService.sendTestTemplateEmail(targetTestTemplate.id, testRecipient);
      addToast({
        type: 'success',
        title: 'Preview Email Dispatched!',
        message: res.message || `Test email preview sent to ${testRecipient}`,
      });
      setIsTestModalOpen(false);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delivery Failed',
        message: err.response?.data?.message || err.message || 'Could not send test preview email.',
      });
    } finally {
      setIsSendingTest(false);
    }
  };

  const handleInsertTokenToBody = (token: string) => {
    setEditingTemplate((prev) => ({
      ...prev,
      body: (prev.body || '') + ' ' + token,
    }));
  };

  const renderSamplePreviewHtml = (htmlContent: string) => {
    if (!htmlContent) return '<p>No content provided</p>';
    const sampleVars: Record<string, string> = {
      employee_name: 'John Doe',
      company_name: 'Acme Corporation',
      designation: 'Senior Software Engineer',
      department: 'Engineering',
      employee_id: '26ENG0042',
      login_url: 'https://hrms.acme.com/portal',
      leave_type: 'Paid Annual Leave',
      start_date: '2026-09-01',
      end_date: '2026-09-05',
      days_count: '5',
      manager_name: 'Sarah Connor',
      rejection_reason: 'Overlapping team vacation schedule during release week.',
      candidate_name: 'Alex Mercer',
      job_title: 'Full Stack Developer',
      interview_date: '2026-08-25',
      interview_time: '10:00 AM EST',
      interview_mode: 'Google Meet Video Call',
      joining_date: '2026-09-15',
      salary: '$120,000 / year',
    };

    let rendered = htmlContent;
    Object.entries(sampleVars).forEach(([k, v]) => {
      const reg = new RegExp(`\\{\\{${k}\\}\\}`, 'g');
      rendered = rendered.replace(reg, v);
    });
    return rendered;
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Email Templates & Communication Management"
        description="Design, customize, and manage corporate email templates for onboarding welcome messages, leave approvals, recruitment offers, and company announcements."
      />

      {/* KPI Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Total Templates</span>
            <Mail className="h-5 w-5 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-foreground">{templates.length}</div>
          <p className="text-[11px] text-muted-foreground">Active templates in HR suite</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Active Status</span>
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
            {templates.filter((t) => t.isActive).length}
          </div>
          <p className="text-[11px] text-muted-foreground">Enabled for automated dispatch</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">System Templates</span>
            <Globe className="h-5 w-5 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-purple-600 dark:text-purple-400">
            {templates.filter((t) => t.isSystem).length}
          </div>
          <p className="text-[11px] text-muted-foreground">Pre-configured standard templates</p>
        </div>

        <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-xs font-bold uppercase tracking-wider">Custom Templates</span>
            <Sparkles className="h-5 w-5 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
            {templates.filter((t) => !t.isSystem).length}
          </div>
          <p className="text-[11px] text-muted-foreground">User-created custom templates</p>
        </div>
      </div>

      {/* Filter & Action Controls */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 bg-card border border-border p-4 rounded-2xl shadow-xs">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-1.5 overflow-x-auto">
          {CATEGORY_OPTIONS.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-500/20'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Search & Create Button */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search template name, subject..."
              className="h-9 pl-9 text-xs w-64 bg-card"
            />
          </div>

          <Button
            type="button"
            onClick={handleOpenCreateModal}
            className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-indigo-500/20"
          >
            <Plus className="h-4 w-4" />
            <span>Create Custom Template</span>
          </Button>
        </div>
      </div>

      {/* Templates Grid */}
      {isLoading ? (
        <div className="flex items-center justify-center p-12 text-muted-foreground">
          <RefreshCw className="h-6 w-6 animate-spin text-indigo-500" />
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3">
          <Mail className="h-12 w-12 mx-auto text-muted-foreground/50" />
          <h3 className="text-base font-bold text-foreground">No Email Templates Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            No email templates match your category selection or search query. Click "Create Custom Template" to design a new one.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTemplates.map((tmpl) => (
            <div
              key={tmpl.id}
              className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs flex flex-col justify-between hover:border-indigo-500/40 transition-colors group"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="space-y-1">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded-md inline-block">
                      {tmpl.code}
                    </span>
                    <h3 className="text-sm font-bold text-foreground leading-snug group-hover:text-indigo-600 transition-colors">
                      {tmpl.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {tmpl.isSystem ? (
                      <Badge className="bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-200 dark:border-purple-800 text-[10px]">
                        System
                      </Badge>
                    ) : (
                      <Badge className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-800 text-[10px]">
                        Custom
                      </Badge>
                    )}
                  </div>
                </div>

                <div className="text-xs space-y-1">
                  <span className="font-bold text-muted-foreground uppercase tracking-wider text-[10px]">Subject Line</span>
                  <p className="font-medium text-foreground truncate">{tmpl.subject}</p>
                </div>

                {/* Placeholders List */}
                {tmpl.placeholders && tmpl.placeholders.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
                      <Code className="h-3 w-3 text-indigo-500" /> Dynamic Variables:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {tmpl.placeholders.slice(0, 4).map((p) => (
                        <span key={p} className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent text-foreground">
                          {`{{${p}}}`}
                        </span>
                      ))}
                      {tmpl.placeholders.length > 4 && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-accent text-muted-foreground">
                          +{tmpl.placeholders.length - 4} more
                        </span>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Buttons Footer */}
              <div className="pt-4 border-t border-border flex items-center justify-between gap-2">
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenEditModal(tmpl)}
                    className="h-8 px-2.5 text-xs text-muted-foreground hover:text-foreground gap-1"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleOpenTestModal(tmpl)}
                    className="h-8 px-2.5 text-xs text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950 gap-1"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Test Mail</span>
                  </Button>
                </div>

                {!tmpl.isSystem && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => handleDeleteTemplate(tmpl)}
                    className="h-8 w-8 text-rose-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                    title="Delete custom template"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: EDIT / CREATE TEMPLATE */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card border border-border rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between p-5 border-b border-border bg-accent/30">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600 text-white">
                  <Mail className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">
                    {editingTemplate.id ? `Edit Template: ${editingTemplate.name}` : 'Create Custom Email Template'}
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Define Subject line, HTML content body, and dynamic replacement variable tokens.
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTemplate} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    Template Name *
                  </label>
                  <Input
                    value={editingTemplate.name || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, name: e.target.value })}
                    placeholder="e.g. Leave Approval Email"
                    required
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    System Unique Code *
                  </label>
                  <Input
                    value={editingTemplate.code || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, code: e.target.value.toUpperCase() })}
                    placeholder="e.g. LEAVE_APPROVAL_V2"
                    required
                    disabled={editingTemplate.isSystem}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                    Category *
                  </label>
                  <select
                    value={editingTemplate.category || 'GENERAL'}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, category: e.target.value })}
                    className="w-full h-9 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-medium"
                  >
                    <option value="ONBOARDING">Onboarding</option>
                    <option value="LEAVE">Leave & Absence</option>
                    <option value="RECRUITMENT">Recruitment</option>
                    <option value="PAYROLL">Payroll & Comp</option>
                    <option value="GENERAL">General / Announcement</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <label className="font-bold text-muted-foreground uppercase tracking-wider">
                    Email Subject Line *
                  </label>
                  <span className="text-[11px] text-muted-foreground">Click variables below to insert into subject</span>
                </div>
                <Input
                  value={editingTemplate.subject || ''}
                  onChange={(e) => setEditingTemplate({ ...editingTemplate, subject: e.target.value })}
                  placeholder="e.g. Welcome to {{company_name}}, {{employee_name}}!"
                  required
                  className="h-10 text-xs font-medium"
                />
              </div>

              {/* Dynamic Variable Chips Bar */}
              <div className="p-3 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-xl border border-indigo-200 dark:border-indigo-900/60 space-y-2">
                <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                  Dynamic Replacement Tokens (Click to append to HTML body):
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_PLACEHOLDERS.map((item) => (
                    <button
                      key={item.token}
                      type="button"
                      onClick={() => handleInsertTokenToBody(item.token)}
                      className="px-2.5 py-1 rounded-lg bg-card border border-border hover:border-indigo-500 hover:text-indigo-600 transition-colors text-[11px] font-mono font-bold text-foreground flex items-center gap-1"
                      title={item.desc}
                    >
                      <span>{item.token}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Editor Tabs: Edit Code vs Rendered Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between border-b border-border pb-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setEditorTab('edit')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        editorTab === 'edit'
                          ? 'bg-indigo-600 text-white'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      HTML Body Editor
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditorTab('preview')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                        editorTab === 'preview'
                          ? 'bg-indigo-600 text-white'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Live Rendered Preview
                    </button>
                  </div>
                </div>

                {editorTab === 'edit' ? (
                  <textarea
                    rows={12}
                    value={editingTemplate.body || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, body: e.target.value })}
                    placeholder="Enter HTML template content..."
                    className="w-full rounded-xl border border-border bg-card p-4 font-mono text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    required
                  />
                ) : (
                  <div className="p-6 bg-white rounded-xl border border-border text-slate-900 min-h-[300px] overflow-y-auto">
                    <div
                      dangerouslySetInnerHTML={{
                        __html: renderSamplePreviewHtml(editingTemplate.body || ''),
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Modal Footer */}
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <label className="text-xs font-bold text-muted-foreground flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingTemplate.isActive ?? true}
                      onChange={(e) => setEditingTemplate({ ...editingTemplate, isActive: e.target.checked })}
                      className="h-4 w-4 rounded border-border text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                    />
                    <span>Active for automated emails</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsEditModalOpen(false)}
                    className="h-9 px-4 text-xs"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving}
                    className="h-9 px-5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-indigo-500/20"
                  >
                    {isSaving ? 'Saving Template...' : 'Save Template'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: SEND TEST PREVIEW MAIL */}
      {isTestModalOpen && targetTestTemplate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Send className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-sm font-bold text-foreground">Send Test Email Preview</h3>
              </div>
              <button
                onClick={() => setIsTestModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-accent/40 border border-border space-y-1">
                <span className="font-bold text-muted-foreground uppercase text-[10px]">Testing Template:</span>
                <p className="font-bold text-foreground">{targetTestTemplate.name}</p>
                <p className="text-muted-foreground font-mono text-[11px] truncate">Subject: {targetTestTemplate.subject}</p>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wider block">
                  Recipient Email Address *
                </label>
                <Input
                  type="email"
                  value={testRecipient}
                  onChange={(e) => setTestRecipient(e.target.value)}
                  placeholder="e.g. employee@company.com"
                  required
                  className="h-10 text-xs"
                />
                <p className="text-[10px] text-muted-foreground">
                  Test email will be rendered with realistic sample employee values and sent via your corporate SMTP server.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button
                type="button"
                variant="ghost"
                onClick={() => setIsTestModalOpen(false)}
                className="h-9 text-xs"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSendTestEmail}
                disabled={isSendingTest}
                className="h-9 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 shadow-md shadow-indigo-500/20"
              >
                <Send className="h-3.5 w-3.5" />
                {isSendingTest ? 'Sending Email...' : 'Send Preview'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
