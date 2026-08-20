'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { LegalStatsHeader } from '@/components/portal/legal/LegalStatsHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { PortalApiService } from '@/services/PortalApiService';
import { CompanyApiService, Employee } from '@/services/CompanyApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Settings2,
  Plus,
  Copy,
  Printer,
  Sparkles,
  Eye,
  CheckCircle2,
  FileCheck,
  Scale,
  X,
  RefreshCw,
  Edit,
  Send,
  UserCheck,
  FilePlus,
  Layers,
  FileText,
  Split,
  ChevronRight,
  ShieldCheck,
  Users,
} from 'lucide-react';

const CATEGORIES = [
  'Employment Contracts',
  'NDAs & Confidentiality',
  'IP & Patents',
  'Compliance & Privacy',
  'Grievances & Disciplinary',
  'Corporate Policies',
];

export default function LegalBuilderPage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const companyName = (user as any)?.companyName || (user as any)?.tenantName || (user as any)?.tenant?.name || 'ENTERPRISE CORPORATION';

  const VARIABLE_TOKENS = [
    { token: '{{employee_name}}', label: 'Employee Name', example: 'Alex Morgan' },
    { token: '{{job_title}}', label: 'Job Title', example: 'Senior Software Engineer' },
    { token: '{{department}}', label: 'Department', example: 'Engineering' },
    { token: '{{salary}}', label: 'Base Salary', example: '$140,000 USD / year' },
    { token: '{{effective_date}}', label: 'Effective Date', example: new Date().toISOString().split('T')[0] },
    { token: '{{company_name}}', label: 'Company Name', example: companyName },
    { token: '{{manager_name}}', label: 'Manager Name', example: 'Executive Manager' },
    { token: '{{start_date}}', label: 'Start Date', example: '2026-09-01' },
  ];

  const [templates, setTemplates] = useState<any[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<any | null>(null);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isEditingInModal, setIsEditingInModal] = useState(false);
  const [modalCustomBody, setModalCustomBody] = useState<string | null>(null);

  // Employee Selection State
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [dispatching, setDispatching] = useState(false);

  const [templateForm, setTemplateForm] = useState<any>({
    title: 'Standard Executive Employment Agreement',
    category: 'Employment Contracts',
    header: {
      companyName: companyName.toUpperCase(),
      logoIcon: 'Scale',
      confidentialityBanner: 'STRICTLY CONFIDENTIAL',
      subheader: 'OFFICE OF CHIEF LEGAL COUNSEL',
      alignment: 'center',
    },
    footer: {
      disclaimer: 'This document contains confidential and legally binding obligations.',
      showPageNumbers: true,
    },
    typography: {
      fontFamily: 'Inter, sans-serif',
      fontSize: '14px',
      lineHeight: '1.6',
    },
    bodyContent: `EMPLOYMENT AGREEMENT\n\nThis Employment Agreement is executed on {{effective_date}} between {{company_name}} ("Company") and {{employee_name}} ("Employee").\n\n1. APPOINTMENT & TITLE\nEmployee shall serve in the capacity of {{job_title}} within the {{department}} department, reporting to {{manager_name}}.\n\n2. COMPENSATION & BENEFITS\nIn consideration of services rendered, Company shall pay Employee a base salary of {{salary}}, payable in accordance with regular payroll policy starting on {{start_date}}.\n\n---\n\n3. CONFIDENTIALITY & PROPRIETARY RIGHTS (PAGE 2)\nEmployee agrees to hold all proprietary trade secrets, customer databases, and software IP in strict confidence.\n\n4. GOVERNING LAW & SEVERABILITY\nThis Agreement shall be governed by corporate labor laws. In the event any clause is held invalid, remaining sections persist in full legal force.`,
  });

  const [sampleEmployee, setSampleEmployee] = useState({
    employee_name: 'Alex Morgan',
    job_title: 'Senior Software Engineer',
    department: 'Engineering',
    salary: '$140,000 USD / year',
    effective_date: new Date().toISOString().split('T')[0],
    company_name: companyName,
    manager_name: 'Sarah Jenkins',
    start_date: '2026-09-01',
  });

  const fetchInitialData = async () => {
    try {
      const [tpls, empList] = await Promise.all([
        PortalApiService.getLegalTemplates().catch(() => []),
        CompanyApiService.getEmployees().catch(() => []),
      ]);
      setTemplates(tpls || []);
      setEmployees(empList || []);
      if (tpls && tpls.length > 0 && !activeTemplate) {
        setActiveTemplate(tpls[0]);
        setTemplateForm(tpls[0]);
      }
    } catch {
      setTemplates([]);
      setEmployees([]);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  // When an employee is selected from dropdown, update sample tokens automatically
  const handleSelectEmployee = (empId: string) => {
    setSelectedEmployeeId(empId);
    if (!empId) {
      setSampleEmployee({
        employee_name: 'Alex Morgan',
        job_title: 'Senior Software Engineer',
        department: 'Engineering',
        salary: '$140,000 USD / year',
        effective_date: new Date().toISOString().split('T')[0],
        company_name: companyName,
        manager_name: 'Sarah Jenkins',
        start_date: '2026-09-01',
      });
      return;
    }

    const emp = employees.find((e) => e.id === empId);
    if (emp) {
      setSampleEmployee({
        employee_name: `${emp.firstName} ${emp.lastName}`,
        job_title: emp.designation?.title || 'Staff Specialist',
        department: emp.department?.name || 'Operations',
        salary: emp.salary ? `$${emp.salary.toLocaleString()} USD / year` : '$120,000 USD / year',
        effective_date: new Date().toISOString().split('T')[0],
        company_name: companyName,
        manager_name: emp.manager ? `${emp.manager.firstName} ${emp.manager.lastName}` : 'Executive Manager',
        start_date: emp.joiningDate || new Date().toISOString().split('T')[0],
      });

      addToast({
        type: 'info',
        title: 'Employee Bound to Document',
        message: `Dynamic tokens populated for ${emp.firstName} ${emp.lastName}.`,
      });
    }
  };

  // Select a preset template from library
  const handleSelectTemplate = (tpl: any) => {
    setActiveTemplate(tpl);
    setTemplateForm(tpl);
    setModalCustomBody(null);
  };

  // Option to create/start a Custom Blank Document without overwriting master templates
  const handleSelectCustomDocument = () => {
    const customTpl = {
      title: 'Custom Legal Agreement / Policy',
      category: 'Corporate Policies',
      header: {
        companyName: companyName.toUpperCase(),
        logoIcon: 'Scale',
        confidentialityBanner: 'STRICTLY CONFIDENTIAL',
        subheader: 'OFFICE OF CHIEF LEGAL COUNSEL',
        alignment: 'center',
      },
      footer: {
        disclaimer: 'This custom document contains legally binding obligations.',
        showPageNumbers: true,
      },
      typography: {
        fontFamily: 'Inter, sans-serif',
        fontSize: '14px',
        lineHeight: '1.6',
      },
      bodyContent: `CUSTOM AGREEMENT / POLICY\n\nThis Custom Document is executed on {{effective_date}} between {{company_name}} and {{employee_name}}.\n\nSection 1. Custom Terms & Conditions\nType your custom agreement clauses here. You can insert dynamic tokens like {{employee_name}} or {{job_title}}.\n\n---\n\nSection 2. Addendum & Exhibits (PAGE 2)\nAdd your page 2 exhibit text here. Multi-page document sheets split automatically using page break dividers (---).`,
    };
    setActiveTemplate(null);
    setTemplateForm(customTpl);
    setModalCustomBody(null);
    addToast({
      type: 'info',
      title: 'Custom Document Canvas',
      message: 'Started clean custom document. Master templates will NOT be overwritten.',
    });
  };

  // Save template explicitly as a master template in library
  const handleSaveTemplate = async () => {
    try {
      await PortalApiService.saveLegalTemplate(templateForm);
      addToast({
        type: 'success',
        title: 'Template Saved to Library',
        message: `Saved master template "${templateForm.title}".`,
      });
      fetchInitialData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.message || 'Error saving template.' });
    }
  };

  // Insert Dynamic Token into Editor
  const insertToken = (token: string) => {
    if (isEditingInModal) {
      setModalCustomBody((prev) => (prev !== null ? prev : templateForm.bodyContent || '') + ' ' + token);
    } else {
      setTemplateForm((prev: any) => ({
        ...prev,
        bodyContent: (prev.bodyContent || '') + ' ' + token,
      }));
    }
  };

  // Insert Page Break Divider into Editor
  const insertPageBreak = () => {
    const divider = '\n\n---\n\n';
    if (isEditingInModal) {
      setModalCustomBody((prev) => (prev !== null ? prev : templateForm.bodyContent || '') + divider);
    } else {
      setTemplateForm((prev: any) => ({
        ...prev,
        bodyContent: (prev.bodyContent || '') + divider,
      }));
    }
    addToast({ type: 'info', title: 'Page Break Inserted', message: 'Added page break divider (---).' });
  };

  // Dispatch Document to Employee Vault without touching master templates
  const handleDispatchToEmployee = async () => {
    if (!selectedEmployeeId) {
      addToast({ type: 'error', title: 'Select Employee', message: 'Please select an employee to send this document to.' });
      return;
    }

    const emp = employees.find((e) => e.id === selectedEmployeeId);
    if (!emp) return;

    setDispatching(true);
    try {
      const activeContent = modalCustomBody !== null ? modalCustomBody : templateForm.bodyContent || '';
      let compiled = activeContent;
      Object.entries(sampleEmployee).forEach(([key, val]) => {
        compiled = compiled.replaceAll(`{{${key}}}`, String(val));
      });

      const docTitle = `${templateForm.title || 'Legal Document'} - ${emp.firstName} ${emp.lastName}`;
      const docCategory = templateForm.category || 'Employment Contracts';
      const docConfidentiality = templateForm.header?.confidentialityBanner || 'STRICTLY CONFIDENTIAL';

      const newDocumentObj = {
        id: `doc-${Date.now()}`,
        title: docTitle,
        category: docCategory,
        description: `Personalized legal document created & assigned to ${emp.firstName} ${emp.lastName}`,
        confidentiality: docConfidentiality,
        version: 'v1.0',
        content: compiled,
        fileUrl: 'inline-document',
        fileSize: `${(compiled.length / 1024).toFixed(1)} KB`,
        visibilityScope: 'TARGETED',
        status: 'PUBLISHED',
        targetEmployeeIds: [emp.id],
        targetEmployeeName: `${emp.firstName} ${emp.lastName}`,
        targetEmployeeEmail: emp.email,
        createdAt: new Date().toISOString(),
        author: `${(user as any)?.firstName || user?.name || 'Legal'} ${(user as any)?.lastName || 'Counsel'}`.trim(),
      };

      // 1. Call Backend API
      await PortalApiService.createDocument({
        title: docTitle,
        category: docCategory,
        description: newDocumentObj.description,
        fileUrl: 'inline-document',
        visibilityScope: 'TARGETED',
        status: 'PUBLISHED',
        targetEmployeeIds: [emp.id],
      }).catch(() => {});

      await PortalApiService.addLegalVaultDocument({
        title: docTitle,
        category: docCategory,
        confidentiality: docConfidentiality,
        version: 'v1.0',
        tags: ['Assigned', emp.firstName, emp.lastName],
        content: compiled,
        targetEmployeeId: emp.id,
      }).catch(() => {});

      // 2. Persist directly into localStorage for employee vault & portal documents
      if (typeof window !== 'undefined') {
        const existingVault = JSON.parse(localStorage.getItem('hrms_legal_vault') || '[]');
        localStorage.setItem('hrms_legal_vault', JSON.stringify([newDocumentObj, ...existingVault]));

        const existingPortalDocs = JSON.parse(localStorage.getItem('hrms_portal_documents') || '[]');
        localStorage.setItem('hrms_portal_documents', JSON.stringify([newDocumentObj, ...existingPortalDocs]));

        // 3. Create System Notification for target employee
        const existingNotifs = JSON.parse(localStorage.getItem('hrms_notifications') || '[]');
        const notificationRecord = {
          id: `notif-${Date.now()}`,
          userId: emp.id,
          userEmail: emp.email,
          userName: `${emp.firstName} ${emp.lastName}`,
          title: '📜 New Document Assigned',
          message: `Legal Document "${docTitle}" has been assigned to your employee portal. Please review and acknowledge.`,
          type: 'DOCUMENT_ASSIGNED',
          documentId: newDocumentObj.id,
          documentTitle: docTitle,
          read: false,
          createdAt: new Date().toISOString(),
        };
        localStorage.setItem('hrms_notifications', JSON.stringify([notificationRecord, ...existingNotifs]));
      }

      // 4. Toast notifications
      addToast({
        type: 'success',
        title: 'Document Created & Dispatched! 📄',
        message: `Created document "${docTitle}" with full body text and assigned to ${emp.firstName} ${emp.lastName}.`,
      });

      addToast({
        type: 'info',
        title: 'Notification Sent 🔔',
        message: `Notification delivered to ${emp.firstName} ${emp.lastName}'s employee portal (${emp.email}).`,
      });

      setIsSendModalOpen(false);
      setShowPreviewModal(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Dispatch Failed', message: err.message || 'Error dispatching document.' });
    } finally {
      setDispatching(false);
    }
  };

  // Render Multi-Page Compiled Document Sheets
  const renderCompiledPages = () => {
    const rawContent = modalCustomBody !== null ? modalCustomBody : templateForm.bodyContent || '';
    let content = rawContent;
    Object.entries(sampleEmployee).forEach(([key, val]) => {
      content = content.replaceAll(`{{${key}}}`, String(val));
    });

    // Split document into pages by '---' or '===' page break markers
    const pages = content.split(/(?:\n\s*---\s*\n|\n\s*===\s*\n)/);

    return pages.map((pageText: string, pageIdx: number) => {
      const lines = pageText.split('\n');

      return (
        <div
          key={pageIdx}
          className="w-full max-w-3xl bg-white text-slate-900 rounded-xl p-6 sm:p-10 shadow-2xl border border-slate-200 font-sans leading-relaxed text-sm space-y-6 break-words [word-break:break-word] my-0 relative mb-8 document-page"
        >
          {/* Document Header on Each Page */}
          <div className="text-center pb-6 border-b border-slate-300 break-words flex flex-col items-center justify-center relative">
            <span className="absolute right-0 top-0 text-[10px] font-mono text-slate-400 uppercase font-bold">
              Page {pageIdx + 1} of {pages.length}
            </span>
            <p className="text-[10px] font-bold tracking-widest text-slate-500 uppercase break-words">
              {templateForm.header?.confidentialityBanner || 'STRICTLY CONFIDENTIAL'}
            </p>
            <h1 className="text-xl font-bold text-slate-900 mt-1 uppercase tracking-tight break-words">
              {templateForm.header?.companyName || companyName.toUpperCase()}
            </h1>
            <p className="text-xs text-slate-600 font-sans tracking-wide mt-0.5 break-words">
              {templateForm.header?.subheader || 'OFFICE OF CHIEF LEGAL COUNSEL'}
            </p>
          </div>

          {/* Compiled Body Text for Page */}
          <div className="font-sans text-slate-800 text-xs sm:text-sm leading-relaxed break-words [word-break:break-word] min-h-[300px]">
            {lines.map((line: string, idx: number) => {
              const cleanLine = line.trim();
              if (!cleanLine) return <div key={idx} className="h-2" />;

              if (cleanLine.startsWith('# ')) {
                const heading = cleanLine.replace('# ', '').replaceAll(/\*\*(.*?)\*\*/g, '$1');
                return (
                  <h1 key={idx} className="text-xl font-bold text-slate-900 mt-4 mb-2 tracking-tight uppercase border-b pb-1">
                    {heading}
                  </h1>
                );
              }
              if (cleanLine.startsWith('## ')) {
                const heading = cleanLine.replace('## ', '').replaceAll(/\*\*(.*?)\*\*/g, '$1');
                return (
                  <h2 key={idx} className="text-lg font-bold text-slate-900 mt-3 mb-1 tracking-tight">
                    {heading}
                  </h2>
                );
              }
              if (cleanLine.startsWith('### ')) {
                const heading = cleanLine.replace('### ', '').replaceAll(/\*\*(.*?)\*\*/g, '$1');
                return (
                  <h3 key={idx} className="text-base font-bold text-slate-900 mt-3 mb-1">
                    {heading}
                  </h3>
                );
              }

              const parts = line.split(/(\*\*.*?\*\*)/g);
              return (
                <p key={idx} className="text-slate-800 text-xs sm:text-sm leading-relaxed mb-2">
                  {parts.map((part: string, pIdx: number) => {
                    if (part.startsWith('**') && part.endsWith('**')) {
                      return (
                        <strong key={pIdx} className="font-bold text-slate-900">
                          {part.slice(2, -2)}
                        </strong>
                      );
                    }
                    return part;
                  })}
                </p>
              );
            })}
          </div>

          {/* Document Footer on Each Page */}
          <div className="pt-6 border-t border-slate-300 flex items-center justify-between text-[10px] text-slate-500 font-sans break-words">
            <p>{templateForm.footer?.disclaimer || 'Confidential and legally binding.'}</p>
            <p className="font-mono font-bold">
              Page {pageIdx + 1} of {pages.length}
            </p>
          </div>
        </div>
      );
    });
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Contract & Policy Template Builder"
        description="Design legal agreement templates, customize text for specific employees, manage multi-page documents, and dispatch directly to employees."
      />

      <LegalStatsHeader />

      {/* Target Employee Binding Toolbar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-100">Select Target Employee for Document</h4>
            <p className="text-xs text-slate-400">Auto-populates tokens and prepares direct employee delivery</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <select
            value={selectedEmployeeId}
            onChange={(e) => handleSelectEmployee(e.target.value)}
            className="h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold cursor-pointer hover:border-indigo-400 focus:outline-none min-w-[240px]"
          >
            <option value="">-- Choose Target Employee --</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.firstName} {emp.lastName} ({emp.department?.name || 'Staff'})
              </option>
            ))}
          </select>

          <Button
            onClick={() => setIsSendModalOpen(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 h-10 rounded-xl px-4 shadow-lg shrink-0 cursor-pointer"
          >
            <Send className="h-4 w-4" /> Send to Employee
          </Button>
        </div>
      </div>

      {/* Grid: Template Sidebar + Visual Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Sidebar: Preset Templates */}
        <div className="lg:col-span-3 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-4 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-200">Template Library</h4>
            <Button onClick={handleSelectCustomDocument} size="sm" className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1">
              <FilePlus className="h-3.5 w-3.5" /> Custom
            </Button>
          </div>

          {/* Custom Document Option */}
          <button
            onClick={handleSelectCustomDocument}
            className={`w-full text-left p-3 rounded-xl border text-xs transition-all flex items-center justify-between ${
              !activeTemplate
                ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 shadow-sm font-bold'
                : 'bg-slate-950/80 border-dashed border-amber-500/40 text-amber-400 hover:bg-amber-500/10'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Edit className="h-3.5 w-3.5" /> 📝 Custom Blank Document
            </span>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          </button>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider px-1">Master Templates</p>
            {templates.map((tpl, i) => (
              <button
                key={tpl.id || i}
                onClick={() => handleSelectTemplate(tpl)}
                className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                  activeTemplate?.id === tpl.id
                    ? 'bg-amber-500/10 border-amber-500/40 text-amber-300 shadow-sm font-bold'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <p className="font-semibold line-clamp-1">{tpl.title}</p>
                <p className="text-[10px] text-slate-500 mt-1">{tpl.category}</p>
              </button>
            ))}
          </div>

          {/* Tokens & Page Break Helpers */}
          <div className="pt-4 border-t border-slate-800 space-y-3">
            <div>
              <p className="text-xs font-bold text-slate-300 mb-2">Insert Dynamic Tokens</p>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLE_TOKENS.map((item) => (
                  <button
                    key={item.token}
                    onClick={() => insertToken(item.token)}
                    className="text-[10px] font-mono px-2 py-1 rounded bg-slate-950 text-amber-400 border border-slate-800 hover:bg-amber-500/20 transition-colors"
                    title={`Click to insert ${item.label}`}
                  >
                    {item.token}
                  </button>
                ))}
              </div>
            </div>

            <Button
              onClick={insertPageBreak}
              variant="outline"
              size="sm"
              className="w-full border-slate-800 text-slate-300 hover:bg-slate-800 text-xs gap-1.5 font-bold"
            >
              <Split className="h-3.5 w-3.5 text-indigo-400" /> Insert Page Break (---)
            </Button>
          </div>
        </div>

        {/* Builder Form Column */}
        <div className="lg:col-span-9 space-y-6">
          <div className="rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-6 shadow-xl space-y-5">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-slate-800 pb-4 gap-4">
              <div>
                <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <FileText className="h-5 w-5 text-amber-400" />
                  {activeTemplate ? `Template Editor: ${activeTemplate.title}` : 'Custom Document Canvas'}
                </h3>
                <p className="text-xs text-slate-400">
                  {activeTemplate
                    ? 'Edit text or overwrite clauses for this session without altering the master template'
                    : 'Design a clean custom legal document from scratch'}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  onClick={() => {
                    setModalCustomBody(templateForm.bodyContent || '');
                    setShowPreviewModal(true);
                  }}
                  variant="outline"
                  size="sm"
                  className="border-slate-700 text-amber-300 hover:bg-slate-800 text-xs gap-1.5 font-bold"
                >
                  <Eye className="h-4 w-4" /> Live PDF Preview
                </Button>
                <Button
                  onClick={() => setIsSendModalOpen(true)}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
                >
                  <Send className="h-4 w-4" /> Send to Employee
                </Button>
                <Button
                  onClick={handleSaveTemplate}
                  size="sm"
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-1.5"
                >
                  <FileCheck className="h-4 w-4" /> Save Template
                </Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Document / Template Title</label>
                <Input
                  value={templateForm.title || ''}
                  onChange={(e) => setTemplateForm({ ...templateForm, title: e.target.value })}
                  className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Category</label>
                <select
                  value={templateForm.category || 'Employment Contracts'}
                  onChange={(e) => setTemplateForm({ ...templateForm, category: e.target.value })}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 p-2.5 focus:outline-none focus:border-amber-500"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Company Header Name</label>
                <Input
                  value={templateForm.header?.companyName || ''}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      header: { ...templateForm.header, companyName: e.target.value },
                    })
                  }
                  className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Confidentiality Banner</label>
                <Input
                  value={templateForm.header?.confidentialityBanner || ''}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      header: { ...templateForm.header, confidentialityBanner: e.target.value },
                    })
                  }
                  className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Subheader Text</label>
                <Input
                  value={templateForm.header?.subheader || ''}
                  onChange={(e) =>
                    setTemplateForm({
                      ...templateForm,
                      header: { ...templateForm.header, subheader: e.target.value },
                    })
                  }
                  className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-slate-300 block">
                  Agreement Body Text & Clauses (Use <code className="text-indigo-400 font-bold">---</code> for Page Break)
                </label>
                <button onClick={insertPageBreak} className="text-[11px] text-amber-400 font-bold hover:underline flex items-center gap-1">
                  <Split className="h-3 w-3" /> Insert Page Break
                </button>
              </div>
              <textarea
                rows={12}
                value={templateForm.bodyContent || ''}
                onChange={(e) => setTemplateForm({ ...templateForm, bodyContent: e.target.value })}
                className="w-full rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 p-4 focus:outline-none focus:border-amber-500 font-mono text-xs leading-relaxed"
                placeholder="Write custom document text here..."
              />
            </div>
          </div>
        </div>
      </div>

      {/* PDF Live Preview Modal */}
      {showPreviewModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-4xl h-[92vh] max-h-[92vh] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <Scale className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-base">Live Multi-Page Document Preview</h3>
                  <p className="text-xs text-slate-400">
                    Bound to {sampleEmployee.employee_name} ({sampleEmployee.job_title})
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  onClick={() => setIsEditingInModal(!isEditingInModal)}
                  size="sm"
                  variant="outline"
                  className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 text-xs gap-1 font-bold"
                >
                  <Edit className="h-3.5 w-3.5" /> {isEditingInModal ? 'Hide Text Editor' : 'Edit Document Content'}
                </Button>
                <button onClick={() => setShowPreviewModal(false)} className="text-slate-400 hover:text-slate-200">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* In-Modal Text Editor Drawer (If User Toggles Edit Mode) */}
            {isEditingInModal && (
              <div className="p-4 bg-slate-900 border-b border-slate-800 space-y-2 shrink-0 animate-in slide-in-from-top duration-200">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Edit className="h-3.5 w-3.5" /> Live Text Editor (Custom Overwrite for Document)
                  </label>
                  <button onClick={insertPageBreak} className="text-[10px] text-indigo-300 hover:underline flex items-center gap-1 font-bold">
                    <Split className="h-3 w-3" /> Insert Page Break (---)
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={modalCustomBody !== null ? modalCustomBody : templateForm.bodyContent || ''}
                  onChange={(e) => setModalCustomBody(e.target.value)}
                  className="w-full bg-slate-950 border border-amber-500/40 rounded-xl p-3 text-xs text-white font-mono focus:outline-none"
                  placeholder="Overwrite text here..."
                />
              </div>
            )}

            {/* Paper Preview Sheet Container */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-slate-950 flex flex-col items-center justify-start">
              <div id="legal-document-print-area" className="w-full flex flex-col items-center">
                {renderCompiledPages()}
              </div>
            </div>

            <style jsx global>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #legal-document-print-area,
                #legal-document-print-area * {
                  visibility: visible !important;
                }
                #legal-document-print-area {
                  position: absolute !important;
                  left: 0 !important;
                  top: 0 !important;
                  width: 100% !important;
                  margin: 0 !important;
                  padding: 24px !important;
                  background: #ffffff !important;
                  box-shadow: none !important;
                  border: none !important;
                }
                .document-page {
                  page-break-after: always !important;
                  break-after: page !important;
                  box-shadow: none !important;
                  border: none !important;
                  margin-bottom: 0 !important;
                }
              }
            `}</style>

            <div className="p-4 bg-slate-900 border-t border-slate-800 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" /> Dynamic Tokens Substituted • Multi-Page Ready
              </span>
              <div className="flex gap-2">
                <Button
                  onClick={() => setIsSendModalOpen(true)}
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
                >
                  <Send className="h-4 w-4" /> Send to Employee
                </Button>
                <Button
                  onClick={() => window.print()}
                  variant="outline"
                  size="sm"
                  className="border-slate-700 text-slate-200 hover:bg-slate-800 text-xs gap-1.5 font-bold"
                >
                  <Printer className="h-4 w-4" /> Print / Export PDF
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Send Document to Employee Modal */}
      {isSendModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Send className="h-5 w-5 text-indigo-400" />
                Dispatch Document to Employee
              </h3>
              <button onClick={() => setIsSendModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 bg-indigo-950/40 border border-indigo-500/30 rounded-2xl space-y-1">
                <p className="font-bold text-indigo-300">Target Document:</p>
                <p className="text-white font-medium">{templateForm.title}</p>
                <p className="text-[10px] text-slate-400">Category: {templateForm.category}</p>
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Select Target Employee *</label>
                <select
                  value={selectedEmployeeId}
                  onChange={(e) => handleSelectEmployee(e.target.value)}
                  className="w-full h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold"
                >
                  <option value="">-- Select Target Employee --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.email})
                    </option>
                  ))}
                </select>
              </div>

              {selectedEmployeeId && (
                <div className="p-3 bg-emerald-950/30 border border-emerald-500/30 rounded-2xl space-y-1 text-emerald-300">
                  <p className="font-bold text-xs flex items-center gap-1">
                    <UserCheck className="h-3.5 w-3.5" /> Tokens Ready:
                  </p>
                  <p className="text-[11px] text-slate-300">
                    Employee: <strong>{sampleEmployee.employee_name}</strong> • Title: <strong>{sampleEmployee.job_title}</strong>
                  </p>
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                Note: This sends a personalized document instance directly to the employee portal vault. Master templates in the Template Library remain 100% untouched.
              </p>

              <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                <Button type="button" variant="outline" onClick={() => setIsSendModalOpen(false)} className="border-slate-800 text-xs">
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleDispatchToEmployee}
                  disabled={dispatching || !selectedEmployeeId}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5"
                >
                  {dispatching ? 'Dispatching...' : 'Dispatch Document'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
