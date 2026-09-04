'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, EmailTemplate, Employee, SmtpConfig } from '@/services/CompanyApiService';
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
  User,
  UserCheck,
  Building2,
  Calendar,
  DollarSign,
  Clock,
  ArrowRight,
  ExternalLink,
  AlertCircle,
  History,
  CheckCheck,
  Inbox,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import Link from 'next/link';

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

interface SentEmailRecord {
  id: string;
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  body: string;
  templateName?: string;
  messageId?: string;
  sentAt: string;
}

export default function HrEmailTemplatesPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  // Top Tab Navigation: 'library' | 'send' | 'history'
  const [activeMainTab, setActiveMainTab] = useState<'library' | 'send' | 'history'>('library');

  // Shared Data
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [smtpConfig, setSmtpConfig] = useState<SmtpConfig | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Template Library Tab Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Template Library Modal States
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

  // ─── Compose & Send Email Tab State ───────────────────────────────────────
  const [recipientMode, setRecipientMode] = useState<'employee' | 'custom'>('employee');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [employeeSearch, setEmployeeSearch] = useState<string>('');
  const [recipientEmail, setRecipientEmail] = useState<string>('');
  const [recipientName, setRecipientName] = useState<string>('');
  const [ccEmail, setCcEmail] = useState<string>('');
  const [showCcField, setShowCcField] = useState<boolean>(false);

  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [emailSubject, setEmailSubject] = useState<string>('');
  const [emailBody, setEmailBody] = useState<string>('');
  const [templateVariables, setTemplateVariables] = useState<Record<string, string>>({});
  const [sendPreviewTab, setSendPreviewTab] = useState<'preview' | 'source'>('preview');
  const [isSendingEmail, setIsSendingEmail] = useState<boolean>(false);

  // Sent History Log
  const [sentHistory, setSentHistory] = useState<SentEmailRecord[]>([]);
  const [viewHistoryItem, setViewHistoryItem] = useState<SentEmailRecord | null>(null);

  // Load initial data
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const [tmplData, empData, smtpData] = await Promise.allSettled([
        CompanyApiService.getEmailTemplates(),
        CompanyApiService.getEmployees(),
        CompanyApiService.getSmtpConfig(),
      ]);

      if (tmplData.status === 'fulfilled') setTemplates(tmplData.value);
      if (empData.status === 'fulfilled') setEmployees(empData.value);
      if (smtpData.status === 'fulfilled') setSmtpConfig(smtpData.value);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Failed to load data',
        message: err.message || 'Could not fetch email resources.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();

    // Check URL search params for direct tab selection
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab');
      if (tab === 'send' || tab === 'history') {
        setActiveMainTab(tab as any);
      }

      // Load sent email history from localStorage
      try {
        const saved = localStorage.getItem('hrms_hr_sent_emails');
        if (saved) {
          setSentHistory(JSON.parse(saved));
        }
      } catch (e) {
        // ignore
      }
    }
  }, []);

  // Filtered Templates for Library
  const filteredTemplates = templates.filter((t) => {
    const matchesCategory = selectedCategory === 'ALL' || t.category === selectedCategory;
    const matchesQuery =
      searchQuery === '' ||
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.code.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesQuery;
  });

  // Extract all tokens like {{token}} from string
  const extractPlaceholders = (text: string): string[] => {
    if (!text) return [];
    const matches = text.match(/\{\{([a-zA-Z0-9_]+)\}\}/g);
    if (!matches) return [];
    return Array.from(new Set(matches.map((m) => m.replace(/[{}]/g, ''))));
  };

  // Replace {{token}} in string with variable values
  const getInterpolatedContent = (content: string, vars: Record<string, string>): string => {
    if (!content) return '';
    let rendered = content;
    Object.entries(vars).forEach(([key, val]) => {
      const reg = new RegExp(`\\{\\{${key}\\}\\}`, 'g');
      rendered = rendered.replace(reg, val ?? '');
    });
    return rendered;
  };

  // Handle Employee Selection in Compose Tab
  const handleSelectEmployee = (empId: string) => {
    setSelectedEmployeeId(empId);
    const emp = employees.find((e) => e.id === empId);
    if (!emp) return;

    setRecipientEmail(emp.email);
    const fullName = `${emp.firstName} ${emp.lastName}`.trim();
    setRecipientName(fullName);

    setTemplateVariables((prev) => ({
      ...prev,
      employee_name: fullName,
      candidate_name: fullName,
      employee_id: emp.employeeId || '',
      department: emp.department?.name || '',
      designation: emp.designation?.title || '',
      job_title: emp.designation?.title || '',
      salary: emp.salary ? `$${Number(emp.salary).toLocaleString()}` : '$85,000 / year',
      joining_date: emp.joiningDate ? new Date(emp.joiningDate).toLocaleDateString() : 'Immediate',
      company_name: smtpConfig?.fromName || 'Acme Corporation',
      login_url: typeof window !== 'undefined' ? `${window.location.origin}/portal` : 'https://hrms.company.com/portal',
    }));
  };

  // Handle Template Selection in Compose Tab
  const handleApplyTemplate = (tmplId: string) => {
    setSelectedTemplateId(tmplId);
    if (tmplId === 'custom_blank') {
      setEmailSubject('Important Communication from HR Operations');
      setEmailBody(
        `<div style="font-family: Arial, sans-serif; color: #333333; line-height: 1.6; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 12px;">\n  <h2 style="color: #4f46e5; margin-top: 0;">HR Announcement</h2>\n  <p>Dear <strong>{{employee_name}}</strong>,</p>\n  <p>Please review the following communication from the Human Resources team:</p>\n  <div style="background-color: #f8fafc; border-left: 4px solid #4f46e5; padding: 16px; margin: 20px 0;">\n    [Type your custom message here]\n  </div>\n  <p>If you have any questions, please feel free to reply directly to this message.</p>\n  <br/>\n  <p>Warm regards,<br/><strong>HR Operations Team</strong></p>\n</div>`
      );
      setTemplateVariables((prev) => ({
        ...prev,
        employee_name: prev.employee_name || recipientName || 'Team Member',
      }));
      return;
    }

    const tmpl = templates.find((t) => t.id === tmplId);
    if (!tmpl) return;

    setEmailSubject(tmpl.subject);
    setEmailBody(tmpl.body);

    // Scan placeholders from template
    const tokens = extractPlaceholders(`${tmpl.subject} ${tmpl.body}`);
    const updatedVars: Record<string, string> = { ...templateVariables };

    tokens.forEach((t) => {
      if (!updatedVars[t]) {
        if (t === 'company_name') updatedVars[t] = smtpConfig?.fromName || 'Acme Corporation';
        else if (t === 'login_url') updatedVars[t] = typeof window !== 'undefined' ? `${window.location.origin}/portal` : 'https://hrms.company.com/portal';
        else if (t === 'month_year') updatedVars[t] = new Date().toLocaleString('default', { month: 'long', year: 'numeric' });
        else if (t === 'interview_date') updatedVars[t] = new Date(Date.now() + 86400000 * 3).toLocaleDateString();
        else if (t === 'interview_time') updatedVars[t] = '10:00 AM EST';
        else if (t === 'interview_mode') updatedVars[t] = 'Google Meet Video Call';
        else if (t === 'leave_type') updatedVars[t] = 'Annual Paid Leave';
        else if (t === 'start_date') updatedVars[t] = new Date().toLocaleDateString();
        else if (t === 'end_date') updatedVars[t] = new Date(Date.now() + 86400000 * 5).toLocaleDateString();
        else if (t === 'days_count') updatedVars[t] = '5';
        else if (t === 'manager_name') updatedVars[t] = 'HR Operations';
        else if (t === 'employee_name') updatedVars[t] = recipientName || 'Employee';
        else if (t === 'candidate_name') updatedVars[t] = recipientName || 'Candidate';
        else updatedVars[t] = '';
      }
    });

    setTemplateVariables(updatedVars);
  };

  // Quick switch from Library card to Compose Tab
  const handleUseTemplateToSend = (tmpl: EmailTemplate) => {
    setActiveMainTab('send');
    handleApplyTemplate(tmpl.id);
    addToast({
      type: 'info',
      title: 'Template Activated',
      message: `Loaded "${tmpl.name}". Now choose or enter recipient details.`,
    });
  };

  // Dispatch Email to Person
  const handleSendEmailToPerson = async () => {
    if (!recipientEmail || !recipientEmail.includes('@')) {
      addToast({
        type: 'error',
        title: 'Recipient Required',
        message: 'Please provide a valid recipient email address.',
      });
      return;
    }

    if (!emailSubject.trim()) {
      addToast({
        type: 'error',
        title: 'Subject Required',
        message: 'Please enter a subject line for the email.',
      });
      return;
    }

    if (!emailBody.trim()) {
      addToast({
        type: 'error',
        title: 'Message Body Required',
        message: 'Email body cannot be empty.',
      });
      return;
    }

    if (!smtpConfig?.host) {
      addToast({
        type: 'error',
        title: 'SMTP Mail Server Not Set Up',
        message: 'Please configure your mail server settings in Company Settings before sending emails.',
      });
      return;
    }

    setIsSendingEmail(true);
    try {
      const selectedTmpl = templates.find((t) => t.id === selectedTemplateId);
      const res = await CompanyApiService.sendEmailToRecipient({
        recipientEmail,
        recipientName: recipientName || undefined,
        templateId: selectedTemplateId || undefined,
        subject: emailSubject,
        body: emailBody,
        variables: templateVariables,
        cc: ccEmail || undefined,
      });

      addToast({
        type: 'success',
        title: 'Email Successfully Dispatched! ✉️',
        message: res.message || `Message delivered to ${recipientEmail}`,
      });

      // Record to Sent History
      const newHistoryItem: SentEmailRecord = {
        id: `sent-${Date.now()}`,
        recipientEmail,
        recipientName: recipientName || recipientEmail,
        subject: getInterpolatedContent(emailSubject, templateVariables),
        body: getInterpolatedContent(emailBody, templateVariables),
        templateName: selectedTmpl?.name || 'Custom HR Mail',
        messageId: res.messageId,
        sentAt: res.sentAt || new Date().toISOString(),
      };

      const updatedHistory = [newHistoryItem, ...sentHistory].slice(0, 40);
      setSentHistory(updatedHistory);
      try {
        localStorage.setItem('hrms_hr_sent_emails', JSON.stringify(updatedHistory));
      } catch (e) {
        // ignore
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Email Dispatch Failed',
        message: err.response?.data?.message || err.message || 'Could not send email.',
      });
    } finally {
      setIsSendingEmail(false);
    }
  };

  // Template Library Management Handlers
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
        title: 'Validation Error',
        message: 'Name, subject line, and body are required fields.',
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
          message: `"${editingTemplate.name}" has been updated.`,
        });
      } else {
        await CompanyApiService.createEmailTemplate(editingTemplate);
        addToast({
          type: 'success',
          title: 'Template Created',
          message: `"${editingTemplate.name}" created successfully.`,
        });
      }
      setIsEditModalOpen(false);
      fetchData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || err.message || 'Could not save template.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteTemplate = async (tmpl: EmailTemplate) => {
    if (tmpl.isSystem) {
      addToast({
        type: 'error',
        title: 'Cannot Delete System Template',
        message: 'Standard system email templates cannot be deleted.',
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete the email template "${tmpl.name}"?`)) {
      return;
    }

    try {
      await CompanyApiService.deleteEmailTemplate(tmpl.id);
      addToast({
        type: 'success',
        title: 'Template Deleted',
        message: `Template "${tmpl.name}" removed successfully.`,
      });
      fetchData();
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

  const filteredEmployees = employees.filter((emp) => {
    if (!employeeSearch.trim()) return true;
    const q = employeeSearch.toLowerCase();
    const name = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    const email = emp.email.toLowerCase();
    const idCode = (emp.employeeId || '').toLowerCase();
    const dept = (emp.department?.name || '').toLowerCase();
    return name.includes(q) || email.includes(q) || idCode.includes(q) || dept.includes(q);
  });

  const activeTokensInComposer = extractPlaceholders(`${emailSubject} ${emailBody}`);

  return (
    <div className="space-y-8 pb-16">
      <PageHeader
        title="HR Communications & Email Mailer Hub"
        description="Design templates, configure dynamic automated correspondence, and directly dispatch personalized communications to any employee or external contact."
      />

      {/* Main Top Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex items-center gap-2 p-1.5 bg-muted/60 dark:bg-slate-900/80 rounded-2xl border border-border">
          <button
            type="button"
            onClick={() => setActiveMainTab('library')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeMainTab === 'library'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Templates Library</span>
            <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 font-mono">
              {templates.length}
            </Badge>
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab('send')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeMainTab === 'send'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <Send className="h-4 w-4" />
            <span>Send Email to Person</span>
            <span className="bg-emerald-500/20 text-emerald-500 dark:text-emerald-400 border border-emerald-500/30 text-[10px] px-2 py-0.5 rounded-full font-bold animate-pulse">
              Mailer
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMainTab('history')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeMainTab === 'history'
                ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted'
            }`}
          >
            <History className="h-4 w-4" />
            <span>Sent Outbox Log</span>
            {sentHistory.length > 0 && (
              <Badge variant="secondary" className="ml-1 text-[10px] px-1.5 py-0 font-mono">
                {sentHistory.length}
              </Badge>
            )}
          </button>
        </div>

        {/* Global Action on Library Tab */}
        {activeMainTab === 'library' && (
          <Button
            type="button"
            onClick={handleOpenCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl shadow-lg shadow-indigo-600/20 h-10 px-4"
          >
            <Plus className="h-4 w-4" />
            <span>Create Custom Template</span>
          </Button>
        )}
      </div>

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* TAB 1: TEMPLATE LIBRARY                                                */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {activeMainTab === 'library' && (
        <div className="space-y-6">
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
              <p className="text-[11px] text-muted-foreground">Standard pre-configured templates</p>
            </div>

            <div className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-xs">
              <div className="flex items-center justify-between text-muted-foreground">
                <span className="text-xs font-bold uppercase tracking-wider">Custom Templates</span>
                <Sparkles className="h-5 w-5 text-amber-500" />
              </div>
              <div className="text-2xl font-black text-amber-600 dark:text-amber-400">
                {templates.filter((t) => !t.isSystem).length}
              </div>
              <p className="text-[11px] text-muted-foreground">User-created company templates</p>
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

            {/* Search Input */}
            <div className="relative w-full md:w-72">
              <Search className="h-4 w-4 absolute left-3 top-2.5 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search templates, subjects..."
                className="pl-9 h-9 text-xs"
              />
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
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => handleUseTemplateToSend(tmpl)}
                      className="h-8 px-3 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5 rounded-xl shadow-xs"
                    >
                      <Send className="h-3 w-3" />
                      <span>Use & Send</span>
                    </Button>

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
                        title="Send quick test email to yourself"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Test</span>
                      </Button>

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
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* TAB 2: SEND EMAIL TO ANY PERSON (HR DIRECT MAILER)                     */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {activeMainTab === 'send' && (
        <div className="space-y-6">
          {/* SMTP Readiness Status Banner */}
          <div className="p-4 rounded-2xl border bg-card flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                  smtpConfig?.host
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20'
                }`}
              >
                {smtpConfig?.host ? <ShieldCheck className="h-5 w-5" /> : <AlertCircle className="h-5 w-5" />}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-bold text-foreground">
                    {smtpConfig?.host ? 'Mail Server Ready' : 'SMTP Server Not Configured'}
                  </h4>
                  <span
                    className={`text-[10px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                      smtpConfig?.host
                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                    }`}
                  >
                    {smtpConfig?.host ? `Connected (${smtpConfig.host}:${smtpConfig.port})` : 'Action Required'}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {smtpConfig?.host
                    ? `Emails will be dispatched from: ${smtpConfig.fromName || 'HR Operations'} <${smtpConfig.fromEmail || 'no-reply@company.com'}>`
                    : 'Configure your company SMTP credentials in Settings so HR can send emails to employees and candidates.'}
                </p>
              </div>
            </div>

            <Link href="/company/settings">
              <Button variant="outline" size="sm" className="text-xs gap-1.5 rounded-xl">
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Configure SMTP Settings</span>
              </Button>
            </Link>
          </div>

          {/* Mailer 2-Column Workstation */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* LEFT COLUMN: Recipient, Template & Variables (5 cols) */}
            <div className="lg:col-span-5 space-y-6">
              {/* STEP 1: Recipient Selection Card */}
              <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-xs">
                      1
                    </div>
                    <h3 className="text-sm font-bold text-foreground">Select Recipient</h3>
                  </div>

                  {/* Mode Toggle */}
                  <div className="flex items-center gap-1 bg-muted p-1 rounded-xl text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => setRecipientMode('employee')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        recipientMode === 'employee' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                      }`}
                    >
                      Employee
                    </button>
                    <button
                      type="button"
                      onClick={() => setRecipientMode('custom')}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        recipientMode === 'custom' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                      }`}
                    >
                      Any Person
                    </button>
                  </div>
                </div>

                {recipientMode === 'employee' ? (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground">Search & Choose Employee</label>
                      <div className="relative">
                        <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-muted-foreground" />
                        <Input
                          value={employeeSearch}
                          onChange={(e) => setEmployeeSearch(e.target.value)}
                          placeholder="Type name, email, department..."
                          className="pl-8 h-8 text-xs"
                        />
                      </div>
                    </div>

                    <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1 divide-y divide-border/40">
                      {filteredEmployees.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-4">No employees match search.</p>
                      ) : (
                        filteredEmployees.map((emp) => {
                          const isSelected = selectedEmployeeId === emp.id;
                          return (
                            <button
                              key={emp.id}
                              type="button"
                              onClick={() => handleSelectEmployee(emp.id)}
                              className={`w-full text-left p-2.5 rounded-xl flex items-center justify-between gap-3 transition-all ${
                                isSelected
                                  ? 'bg-indigo-600 text-white shadow-xs'
                                  : 'hover:bg-accent text-foreground'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div
                                  className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                    isSelected
                                      ? 'bg-white text-indigo-600'
                                      : 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400'
                                  }`}
                                >
                                  {emp.firstName.charAt(0)}
                                  {emp.lastName.charAt(0)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold truncate">
                                    {emp.firstName} {emp.lastName}
                                  </p>
                                  <p
                                    className={`text-[10px] truncate ${
                                      isSelected ? 'text-indigo-100' : 'text-muted-foreground'
                                    }`}
                                  >
                                    {emp.email} • {emp.designation?.title || 'Staff'}
                                  </p>
                                </div>
                              </div>
                              {isSelected && <Check className="h-4 w-4 shrink-0 text-white" />}
                            </button>
                          );
                        })
                      )}
                    </div>

                    {/* Selected Summary Pill */}
                    {recipientEmail && (
                      <div className="p-2.5 bg-indigo-50/60 dark:bg-indigo-950/40 rounded-xl border border-indigo-200 dark:border-indigo-900/60 text-xs flex items-center justify-between">
                        <div>
                          <span className="text-[10px] uppercase font-bold text-indigo-600 dark:text-indigo-400 block">
                            Target Recipient:
                          </span>
                          <span className="font-bold text-foreground">
                            {recipientName} ({recipientEmail})
                          </span>
                        </div>
                        <Badge variant="outline" className="text-[10px] bg-card">
                          Auto-filled
                        </Badge>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground">Recipient Email Address *</label>
                      <Input
                        type="email"
                        value={recipientEmail}
                        onChange={(e) => setRecipientEmail(e.target.value)}
                        placeholder="e.g. candidate@gmail.com, partner@vendor.com"
                        className="h-9 text-xs"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-muted-foreground">Recipient Full Name</label>
                      <Input
                        type="text"
                        value={recipientName}
                        onChange={(e) => {
                          setRecipientName(e.target.value);
                          setTemplateVariables((prev) => ({
                            ...prev,
                            employee_name: e.target.value,
                            candidate_name: e.target.value,
                          }));
                        }}
                        placeholder="e.g. Alex Mercer"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>
                )}

                {/* Optional CC Field Toggle */}
                <div className="pt-2 border-t border-border">
                  {!showCcField ? (
                    <button
                      type="button"
                      onClick={() => setShowCcField(true)}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" /> Add CC Recipient(s)
                    </button>
                  ) : (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-muted-foreground">CC Email(s)</label>
                        <button
                          type="button"
                          onClick={() => {
                            setShowCcField(false);
                            setCcEmail('');
                          }}
                          className="text-[10px] text-muted-foreground hover:text-foreground"
                        >
                          Remove CC
                        </button>
                      </div>
                      <Input
                        type="text"
                        value={ccEmail}
                        onChange={(e) => setCcEmail(e.target.value)}
                        placeholder="e.g. manager@company.com, hr@company.com"
                        className="h-8 text-xs"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* STEP 2: Select Template Card */}
              <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-xs">
                      2
                    </div>
                    <h3 className="text-sm font-bold text-foreground">Choose Template</h3>
                  </div>

                  {selectedTemplateId && (
                    <button
                      type="button"
                      onClick={() => handleApplyTemplate('custom_blank')}
                      className="text-[11px] text-muted-foreground hover:text-indigo-600 font-semibold"
                    >
                      Clear / Blank
                    </button>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-muted-foreground">Available Templates Catalog</label>
                    <select
                      value={selectedTemplateId}
                      onChange={(e) => handleApplyTemplate(e.target.value)}
                      className="w-full h-10 rounded-xl border border-border bg-card px-3 text-xs text-foreground font-semibold"
                    >
                      <option value="">-- Choose an Email Template --</option>
                      <option value="custom_blank">📝 Blank / Freeform Email</option>
                      {templates.map((tmpl) => (
                        <option key={tmpl.id} value={tmpl.id}>
                          {tmpl.name} ({tmpl.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTemplateId && (
                    <div className="p-3 bg-accent/40 rounded-xl border border-border text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-foreground">
                          {selectedTemplateId === 'custom_blank'
                            ? 'Blank Email'
                            : templates.find((t) => t.id === selectedTemplateId)?.name}
                        </span>
                        <Badge variant="secondary" className="text-[10px]">
                          {selectedTemplateId === 'custom_blank'
                            ? 'Custom'
                            : templates.find((t) => t.id === selectedTemplateId)?.category}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Subject and body loaded into the composer. Edit variables below to preview live.
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* STEP 3: Dynamic Template Variables Card */}
              {activeTokensInComposer.length > 0 && (
                <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
                  <div className="flex items-center justify-between pb-3 border-b border-border">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-xs">
                        3
                      </div>
                      <h3 className="text-sm font-bold text-foreground">Dynamic Placeholders</h3>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono font-bold">
                      {activeTokensInComposer.length} detected
                    </Badge>
                  </div>

                  <p className="text-[11px] text-muted-foreground">
                    Values entered here automatically replace placeholder tokens in the subject line and email body in real-time.
                  </p>

                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {activeTokensInComposer.map((tokenKey) => (
                      <div key={tokenKey} className="space-y-1">
                        <label className="text-[11px] font-mono font-bold text-muted-foreground flex items-center justify-between">
                          <span>{`{{${tokenKey}}}`}</span>
                          <span className="text-[10px] font-sans font-normal text-muted-foreground">
                            {AVAILABLE_PLACEHOLDERS.find((p) => p.token === `{{${tokenKey}}}`)?.label || ''}
                          </span>
                        </label>
                        <Input
                          value={templateVariables[tokenKey] || ''}
                          onChange={(e) =>
                            setTemplateVariables({
                              ...templateVariables,
                              [tokenKey]: e.target.value,
                            })
                          }
                          placeholder={`Value for {{${tokenKey}}}...`}
                          className="h-8 text-xs font-medium"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* RIGHT COLUMN: Visual Live Preview & Editor (7 cols) */}
            <div className="lg:col-span-7 space-y-6">
              <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
                {/* Header & Tabs */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-border">
                  <div>
                    <h3 className="text-sm font-bold text-foreground">Email Composition & Live Preview</h3>
                    <p className="text-xs text-muted-foreground">Verify recipient format and visual layout before dispatch.</p>
                  </div>

                  <div className="flex items-center gap-1 bg-muted p-1 rounded-xl text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => setSendPreviewTab('preview')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                        sendPreviewTab === 'preview' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Visual Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSendPreviewTab('source')}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${
                        sendPreviewTab === 'source' ? 'bg-card text-foreground shadow-xs' : 'text-muted-foreground'
                      }`}
                    >
                      <Code className="h-3.5 w-3.5" />
                      <span>HTML / Text Editor</span>
                    </button>
                  </div>
                </div>

                {/* Email Subject Input */}
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground flex items-center justify-between">
                    <span>Email Subject Line *</span>
                    {activeTokensInComposer.some((t) => emailSubject.includes(`{{${t}}}`)) && (
                      <span className="text-[10px] text-indigo-500 font-bold">Placeholders applied live</span>
                    )}
                  </label>
                  <Input
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder="Enter email subject line..."
                    className="h-10 text-xs font-semibold"
                    required
                  />
                </div>

                {/* Tab: Visual Live Preview */}
                {sendPreviewTab === 'preview' ? (
                  <div className="rounded-2xl border border-slate-700/60 bg-slate-950 overflow-hidden shadow-xl">
                    {/* Simulated Desktop Mail Window Chrome */}
                    <div className="p-3 bg-slate-900 border-b border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-rose-500/80" />
                        <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                        <span className="text-[11px] font-mono text-slate-400 ml-2">HR Corporate Mailer</span>
                      </div>
                      <span className="text-[10px] text-slate-500 font-mono">HTML Email Preview</span>
                    </div>

                    {/* Email Header Info */}
                    <div className="p-4 bg-slate-900/60 border-b border-slate-800/80 text-xs font-mono space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-bold w-14">From:</span>
                        <span className="text-slate-200">
                          {`"${smtpConfig?.fromName || 'HR Operations'}" <${smtpConfig?.fromEmail || 'no-reply@company.com'}>`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-bold w-14">To:</span>
                        <span className="text-emerald-400 font-bold">
                          {recipientEmail ? `"${recipientName || recipientEmail}" <${recipientEmail}>` : '(No recipient selected)'}
                        </span>
                      </div>
                      {ccEmail && (
                        <div className="flex items-center gap-2">
                          <span className="text-slate-400 font-bold w-14">CC:</span>
                          <span className="text-slate-300">{ccEmail}</span>
                        </div>
                      )}
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 font-bold w-14">Subject:</span>
                        <span className="text-white font-bold">
                          {getInterpolatedContent(emailSubject, templateVariables) || '(Subject line empty)'}
                        </span>
                      </div>
                    </div>

                    {/* Rendered Email Body */}
                    <div className="p-6 bg-slate-950 min-h-[320px] max-h-[480px] overflow-y-auto">
                      {emailBody ? (
                        <div
                          className="prose prose-sm dark:prose-invert max-w-none text-slate-200"
                          dangerouslySetInnerHTML={{
                            __html: getInterpolatedContent(emailBody, templateVariables),
                          }}
                        />
                      ) : (
                        <div className="flex flex-col items-center justify-center text-center py-16 text-slate-500 space-y-2">
                          <Mail className="h-10 w-10 opacity-40" />
                          <p className="text-xs">No email template selected or message body is empty.</p>
                          <p className="text-[10px] text-slate-600">Select a template on the left to view the formatted email.</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  /* Tab: HTML Source Code Editor */
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-muted-foreground">HTML Message Body Source</span>
                      <span className="text-[10px] text-muted-foreground">Edit HTML or text directly before dispatch</span>
                    </div>
                    <textarea
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      placeholder="Type HTML email body or plain text here..."
                      rows={14}
                      className="w-full font-mono text-xs p-4 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                    />
                  </div>
                )}

                {/* Action Bar Footer */}
                <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="text-xs text-muted-foreground flex items-center gap-1.5">
                    <Info className="h-3.5 w-3.5 text-indigo-500" />
                    <span>
                      Recipient: <strong className="text-foreground">{recipientEmail || 'None selected'}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSelectedTemplateId('');
                        setEmailSubject('');
                        setEmailBody('');
                        setRecipientEmail('');
                        setRecipientName('');
                        setSelectedEmployeeId('');
                        setTemplateVariables({});
                      }}
                      className="text-xs h-10 px-4 rounded-xl"
                    >
                      Reset Form
                    </Button>

                    <Button
                      type="button"
                      onClick={handleSendEmailToPerson}
                      disabled={isSendingEmail || !recipientEmail || !emailSubject}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 h-10 px-6 rounded-xl shadow-lg shadow-indigo-600/30"
                    >
                      {isSendingEmail ? (
                        <>
                          <RefreshCw className="h-4 w-4 animate-spin" />
                          <span>Dispatching Email...</span>
                        </>
                      ) : (
                        <>
                          <Send className="h-4 w-4" />
                          <span>Send Email Now</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* TAB 3: SENT OUTBOX LOG                                                 */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {activeMainTab === 'history' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between bg-card border border-border p-4 rounded-2xl shadow-xs">
            <div>
              <h3 className="text-sm font-bold text-foreground">HR Mailer Outbox & Sent History</h3>
              <p className="text-xs text-muted-foreground">
                Audit trail of direct emails dispatched during this session.
              </p>
            </div>

            {sentHistory.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (confirm('Clear local sent history log?')) {
                    setSentHistory([]);
                    localStorage.removeItem('hrms_hr_sent_emails');
                  }
                }}
                className="text-xs text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950 h-8"
              >
                Clear History
              </Button>
            )}
          </div>

          {sentHistory.length === 0 ? (
            <div className="p-12 text-center bg-card border border-border rounded-2xl space-y-3">
              <Inbox className="h-12 w-12 mx-auto text-muted-foreground/50" />
              <h3 className="text-base font-bold text-foreground">No Dispatched Emails Yet</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                Any emails you send via the "Send Email to Person" tab will be recorded here with delivery timestamps and message IDs.
              </p>
              <Button
                size="sm"
                onClick={() => setActiveMainTab('send')}
                className="bg-indigo-600 text-white font-bold text-xs gap-1.5 rounded-xl mt-2"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Go to Send Email Tab</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {sentHistory.map((item) => (
                <div
                  key={item.id}
                  className="bg-card border border-border rounded-2xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 hover:border-indigo-500/40 transition-colors shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <CheckCheck className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-sm text-foreground">{item.subject}</span>
                        <Badge variant="outline" className="text-[10px]">
                          {item.templateName || 'Custom Mail'}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Delivered to: <strong className="text-foreground">{item.recipientEmail}</strong>
                        {item.recipientName && item.recipientName !== item.recipientEmail ? ` (${item.recipientName})` : ''} •{' '}
                        <span>{new Date(item.sentAt).toLocaleString()}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end md:self-auto">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setViewHistoryItem(item)}
                      className="text-xs h-8 gap-1 rounded-xl"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>View Content</span>
                    </Button>

                    <Button
                      size="sm"
                      onClick={() => {
                        setActiveMainTab('send');
                        setRecipientEmail(item.recipientEmail);
                        setRecipientName(item.recipientName || '');
                        setEmailSubject(item.subject);
                        setEmailBody(item.body);
                        addToast({
                          type: 'info',
                          title: 'Loaded for Re-sending',
                          message: 'Email content loaded into the composer.',
                        });
                      }}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs h-8 gap-1 rounded-xl"
                    >
                      <Send className="h-3 w-3" />
                      <span>Resend / Clone</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* MODAL: VIEW SENT EMAIL CONTENT                                         */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {viewHistoryItem && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden">
            <div className="p-4 border-b border-border flex items-center justify-between bg-accent/30">
              <div>
                <h3 className="text-sm font-bold text-foreground">Sent Email Dispatch Preview</h3>
                <p className="text-xs text-muted-foreground">
                  Delivered to {viewHistoryItem.recipientEmail} on {new Date(viewHistoryItem.sentAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setViewHistoryItem(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="p-3 bg-muted/50 rounded-xl border border-border text-xs space-y-1 font-mono">
                <p>
                  <strong>Subject:</strong> {viewHistoryItem.subject}
                </p>
                <p>
                  <strong>Recipient:</strong> {viewHistoryItem.recipientEmail}
                </p>
                {viewHistoryItem.messageId && (
                  <p className="text-slate-500">
                    <strong>Message-ID:</strong> {viewHistoryItem.messageId}
                  </p>
                )}
              </div>

              <div
                className="prose prose-sm dark:prose-invert max-w-none p-4 bg-slate-950 rounded-xl border border-slate-800 text-slate-200"
                dangerouslySetInnerHTML={{ __html: viewHistoryItem.body }}
              />
            </div>

            <div className="p-4 border-t border-border flex justify-end">
              <Button variant="outline" size="sm" onClick={() => setViewHistoryItem(null)}>
                Close
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 1: EDIT / CREATE TEMPLATE                                        */}
      {/* ────────────────────────────────────────────────────────────────────── */}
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
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        editorTab === 'preview'
                          ? 'bg-indigo-600 text-white'
                          : 'text-muted-foreground hover:text-foreground'
                      }`}
                    >
                      Live Rendered Preview
                    </button>
                  </div>
                  <span className="text-[11px] text-muted-foreground font-mono">Standard HTML format</span>
                </div>

                {editorTab === 'edit' ? (
                  <textarea
                    value={editingTemplate.body || ''}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, body: e.target.value })}
                    rows={12}
                    className="w-full font-mono text-xs p-4 rounded-xl border border-border bg-card text-foreground focus:outline-none focus:ring-2 focus:ring-indigo-500 leading-relaxed"
                    placeholder="Write HTML content here..."
                    required
                  />
                ) : (
                  <div className="p-4 rounded-xl border border-border bg-accent/20 min-h-[250px] max-h-[400px] overflow-y-auto">
                    <div
                      className="prose prose-sm dark:prose-invert max-w-none"
                      dangerouslySetInnerHTML={{
                        __html: getInterpolatedContent(editingTemplate.body || '', {
                          employee_name: 'John Doe',
                          company_name: 'Acme Corporation',
                          department: 'Engineering',
                          designation: 'Senior Developer',
                          employee_id: 'EMP-0042',
                          login_url: 'https://hrms.company.com/portal',
                          leave_type: 'Annual Paid Leave',
                          start_date: '2026-09-01',
                          end_date: '2026-09-05',
                          days_count: '5',
                          manager_name: 'Sarah Connor',
                          candidate_name: 'Alex Mercer',
                          job_title: 'Full Stack Engineer',
                          salary: '$120,000 / year',
                        }),
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-border">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={editingTemplate.isActive ?? true}
                    onChange={(e) => setEditingTemplate({ ...editingTemplate, isActive: e.target.checked })}
                    className="rounded border-border text-indigo-600 focus:ring-indigo-500"
                  />
                  <label htmlFor="isActive" className="text-xs font-medium text-foreground cursor-pointer">
                    Enable template for notifications and automations
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={() => setIsEditModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSaving}
                    size="sm"
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                  >
                    {isSaving ? 'Saving Template...' : 'Save Template'}
                  </Button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ────────────────────────────────────────────────────────────────────── */}
      {/* MODAL 2: SEND TEST PREVIEW EMAIL                                       */}
      {/* ────────────────────────────────────────────────────────────────────── */}
      {isTestModalOpen && targetTestTemplate && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-600 dark:text-indigo-400">
                  <Send className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-foreground">Send Test Preview Email</h3>
                  <p className="text-xs text-muted-foreground">Template: {targetTestTemplate.name}</p>
                </div>
              </div>
              <button
                onClick={() => setIsTestModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-3.5 bg-accent/40 rounded-xl border border-border text-xs space-y-1">
              <span className="font-bold text-muted-foreground block text-[10px] uppercase">Subject Preview</span>
              <p className="font-semibold text-foreground truncate">{targetTestTemplate.subject}</p>
            </div>

            <div className="space-y-1.5 text-xs">
              <label className="font-bold text-muted-foreground uppercase tracking-wider">
                Recipient Email Address *
              </label>
              <Input
                type="email"
                value={testRecipient}
                onChange={(e) => setTestRecipient(e.target.value)}
                placeholder="your.email@example.com"
                required
                className="h-9 text-xs"
              />
              <p className="text-[11px] text-muted-foreground">
                Delivered using your configured SMTP settings with mock placeholder data.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
              <Button type="button" variant="outline" size="sm" onClick={() => setIsTestModalOpen(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleSendTestEmail}
                disabled={isSendingTest || !testRecipient}
                size="sm"
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5"
              >
                {isSendingTest ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    <span>Sending...</span>
                  </>
                ) : (
                  <>
                    <Send className="h-3.5 w-3.5" />
                    <span>Send Test Email</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
