'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  ChecklistTemplate,
  ChecklistField,
  WorkflowCategory,
  FieldType,
} from '@/types/checklist';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  ListTodo,
  Plus,
  Trash2,
  Edit3,
  CheckSquare,
  FileText,
  Calendar as CalendarIcon,
  UploadCloud,
  ChevronRight,
  Sparkles,
  RefreshCw,
  X,
  Layers,
  Save,
  CheckCircle2,
  Copy,
} from 'lucide-react';

export const DEFAULT_CHECKLIST_TEMPLATES: ChecklistTemplate[] = [
  {
    id: 'tpl-onboarding-std',
    title: 'Standard Employee Onboarding Protocol',
    category: 'ONBOARDING',
    description: 'Required document collection, IT asset provisioning, bank details, and compliance sign-offs for new hires.',
    createdAt: '2026-01-10',
    fields: [
      { id: 'f-1', label: 'Government Identity Card (Passport / SSN / Aadhaar)', type: 'FILE_UPLOAD', required: true, description: 'Upload official government ID document in PDF/PNG format.' },
      { id: 'f-2', label: 'Signed Non-Disclosure Agreement (NDA)', type: 'CHECKBOX', required: true, description: 'Candidate has read and digitally acknowledged company NDA.' },
      { id: 'f-3', label: 'Bank Account & Salary Transfer Information', type: 'TEXT', required: true, description: 'Provide IBAN / Routing Number & Account Title.' },
      { id: 'f-4', label: 'Corporate Laptop Preference', type: 'SELECT', required: true, options: ['Apple MacBook Pro 16"', 'Dell XPS 15 Workstation', 'ThinkPad X1 Carbon'], description: 'Select primary workstation hardware.' },
      { id: 'f-5', label: 'Target First Day Orientation Date', type: 'DATE', required: true, description: 'Set official joining orientation date.' },
    ],
  },
  {
    id: 'tpl-offboarding-std',
    title: 'Staff Exit & Asset Clearance Checklist',
    category: 'OFFBOARDING',
    description: 'Offboarding protocol covering company asset returns, access revocation, and exit interview.',
    createdAt: '2026-01-15',
    fields: [
      { id: 'f-off-1', label: 'Corporate Laptop & Charger Handover', type: 'CHECKBOX', required: true, description: 'Hardware returned to IT desk and inspected for damage.' },
      { id: 'f-off-2', label: 'Keycard & Physical Badge Return', type: 'CHECKBOX', required: true, description: 'Physical access tokens handed to security.' },
      { id: 'f-off-3', label: 'Exit Interview Questionnaire Notes', type: 'TEXT', required: false, description: 'Record exit feedback and departing reasons.' },
      { id: 'f-off-4', label: 'Effective Resignation / Last Working Date', type: 'DATE', required: true, description: 'Official last day on payroll.' },
      { id: 'f-off-5', label: 'Signed Release & Final Settlement Document', type: 'FILE_UPLOAD', required: true, description: 'Upload scanned signed clearance form.' },
    ],
  },
  {
    id: 'tpl-interviewing-std',
    title: 'Candidate Vetting & Technical Evaluation',
    category: 'INTERVIEWING',
    description: 'Recruitment screening workflow including resume review, coding assessment score, and offer letter approval.',
    createdAt: '2026-02-01',
    fields: [
      { id: 'f-int-1', label: 'Candidate Resume PDF', type: 'FILE_UPLOAD', required: true, description: 'Upload updated CV/Resume.' },
      { id: 'f-int-2', label: 'Technical Assessment Score & Feedback', type: 'TEXT', required: true, description: 'Summarize interview evaluation rating.' },
      { id: 'f-int-3', label: 'Reference Check Verification Completed', type: 'CHECKBOX', required: true, description: 'Confirmed previous employer references.' },
      { id: 'f-int-4', label: 'Offer Letter Signed & Accepted', type: 'CHECKBOX', required: true, description: 'Candidate accepted written offer letter.' },
    ],
  },
];

function ChecklistsBuilderContent() {
  const { hasAnyPermission } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);
  const user = useUserStore((state) => state.user);

  const [templates, setTemplates] = useState<ChecklistTemplate[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hrms_checklist_templates');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return DEFAULT_CHECKLIST_TEMPLATES;
  });

  const [activeCategoryFilter, setActiveCategoryFilter] = useState<'ALL' | WorkflowCategory>('ALL');
  const [selectedTemplate, setSelectedTemplate] = useState<ChecklistTemplate | null>(null);

  // Editor Modal States
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingTemplateId, setEditingTemplateId] = useState<string | null>(null);
  const [editorTitle, setEditorTitle] = useState('');
  const [editorCategory, setEditorCategory] = useState<WorkflowCategory>('ONBOARDING');
  const [editorDescription, setEditorDescription] = useState('');
  const [editorFields, setEditorFields] = useState<ChecklistField[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hrms_checklist_templates', JSON.stringify(templates));
    }
  }, [templates]);

  useEffect(() => {
    if (!selectedTemplate && templates.length > 0) {
      setSelectedTemplate(templates[0]);
    }
  }, [templates, selectedTemplate]);

  const filteredTemplates = templates.filter((t) => {
    if (activeCategoryFilter === 'ALL') return true;
    return t.category === activeCategoryFilter;
  });

  const handleOpenCreateModal = () => {
    setEditingTemplateId(null);
    setEditorTitle('');
    setEditorCategory('ONBOARDING');
    setEditorDescription('');
    setEditorFields([
      {
        id: `f-${Date.now()}-1`,
        label: 'Signed Agreement Document',
        type: 'CHECKBOX',
        required: true,
        description: 'Check to confirm agreement.',
      },
    ]);
    setIsEditorOpen(true);
  };

  const handleOpenEditModal = (tpl: ChecklistTemplate) => {
    setEditingTemplateId(tpl.id);
    setEditorTitle(tpl.title);
    setEditorCategory(tpl.category);
    setEditorDescription(tpl.description || '');
    setEditorFields(JSON.parse(JSON.stringify(tpl.fields)));
    setIsEditorOpen(true);
  };

  const handleAddField = () => {
    const newField: ChecklistField = {
      id: `f-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      label: 'New Requirement Item',
      type: 'CHECKBOX',
      required: true,
      description: 'Requirement details or guidance text for HR/Candidate.',
    };
    setEditorFields((prev) => [...prev, newField]);
  };

  const handleRemoveField = (fieldId: string) => {
    if (editorFields.length <= 1) {
      addToast({ type: 'warning', title: 'Minimum Required', message: 'Template must contain at least 1 checklist field.' });
      return;
    }
    setEditorFields((prev) => prev.filter((f) => f.id !== fieldId));
  };

  const handleUpdateField = (fieldId: string, updates: Partial<ChecklistField>) => {
    setEditorFields((prev) =>
      prev.map((f) => (f.id === fieldId ? { ...f, ...updates } : f))
    );
  };

  const handleSaveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editorTitle.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please enter a template title.' });
      return;
    }

    if (editingTemplateId) {
      // Update existing
      setTemplates((prev) =>
        prev.map((t) =>
          t.id === editingTemplateId
            ? {
                ...t,
                title: editorTitle.trim(),
                category: editorCategory,
                description: editorDescription.trim(),
                fields: editorFields,
              }
            : t
        )
      );
      addToast({ type: 'success', title: 'Template Updated', message: `Updated "${editorTitle}".` });
    } else {
      // Create new
      const newTpl: ChecklistTemplate = {
        id: `tpl-custom-${Date.now()}`,
        title: editorTitle.trim(),
        category: editorCategory,
        description: editorDescription.trim(),
        fields: editorFields,
        createdAt: new Date().toISOString().split('T')[0],
      };
      setTemplates((prev) => [newTpl, ...prev]);
      setSelectedTemplate(newTpl);
      addToast({ type: 'success', title: 'Template Created', message: `Created "${editorTitle}".` });
    }

    setIsEditorOpen(false);
  };

  const handleDeleteTemplate = (tplId: string) => {
    if (templates.length <= 1) {
      addToast({ type: 'warning', title: 'Cannot Delete', message: 'At least one template must remain in the system.' });
      return;
    }
    setTemplates((prev) => prev.filter((t) => t.id !== tplId));
    if (selectedTemplate?.id === tplId) {
      setSelectedTemplate(templates.find((t) => t.id !== tplId) || null);
    }
    addToast({ type: 'info', title: 'Template Removed', message: 'Template was deleted successfully.' });
  };

  const getCategoryBadge = (cat: WorkflowCategory) => {
    switch (cat) {
      case 'ONBOARDING':
        return <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">🚀 Onboarding Employee</Badge>;
      case 'OFFBOARDING':
        return <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30">🚪 Exiting / Offboarding</Badge>;
      case 'INTERVIEWING':
        return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">🎯 Candidate Vetting</Badge>;
    }
  };

  const getFieldIcon = (type: FieldType) => {
    switch (type) {
      case 'CHECKBOX':
        return <CheckSquare className="h-4 w-4 text-emerald-400" />;
      case 'TEXT':
        return <FileText className="h-4 w-4 text-indigo-400" />;
      case 'FILE_UPLOAD':
        return <UploadCloud className="h-4 w-4 text-purple-400" />;
      case 'DATE':
        return <CalendarIcon className="h-4 w-4 text-blue-400" />;
      case 'SELECT':
        return <Layers className="h-4 w-4 text-amber-400" />;
    }
  };

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Workflow & Requirements Builder</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Checklists & Requirements Builder
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Design dynamic checklist templates for onboarding hires, exiting staff, and interviewing candidates with custom file uploads, checkboxes, and input fields.
            </p>
          </div>

          <Button
            onClick={handleOpenCreateModal}
            className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-5 rounded-xl shadow-lg shrink-0 cursor-pointer z-10"
          >
            <Plus className="h-4 w-4" />
            Create Checklist Template
          </Button>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 p-2 bg-slate-900/80 rounded-2xl border border-slate-800 overflow-x-auto">
          <button
            onClick={() => setActiveCategoryFilter('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeCategoryFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All Templates ({templates.length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('ONBOARDING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeCategoryFilter === 'ONBOARDING'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🚀 Onboarding ({templates.filter((t) => t.category === 'ONBOARDING').length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('OFFBOARDING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeCategoryFilter === 'OFFBOARDING'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🚪 Offboarding ({templates.filter((t) => t.category === 'OFFBOARDING').length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('INTERVIEWING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeCategoryFilter === 'INTERVIEWING'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🎯 Interviewing ({templates.filter((t) => t.category === 'INTERVIEWING').length})
          </button>
        </div>

        {/* Templates Grid & Preview Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Template Cards List */}
          <div className="lg:col-span-1 space-y-3">
            <div className="text-xs font-bold text-slate-400 uppercase tracking-wider px-1">
              Select Template ({filteredTemplates.length})
            </div>

            {filteredTemplates.map((tpl) => {
              const isSelected = selectedTemplate?.id === tpl.id;
              return (
                <div
                  key={tpl.id}
                  onClick={() => setSelectedTemplate(tpl)}
                  className={`p-4 rounded-3xl border transition-all cursor-pointer space-y-3 ${
                    isSelected
                      ? 'bg-indigo-950/40 border-indigo-500/80 shadow-lg shadow-indigo-950/30'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      {getCategoryBadge(tpl.category)}
                      <h3 className="text-sm font-bold text-white truncate">{tpl.title}</h3>
                    </div>
                    <span className="text-[10px] font-mono text-slate-500 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 shrink-0">
                      {tpl.fields.length} Items
                    </span>
                  </div>

                  <p className="text-xs text-slate-400 line-clamp-2">{tpl.description}</p>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800/60 text-[11px]">
                    <span className="text-slate-500 font-mono">Created: {tpl.createdAt}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleOpenEditModal(tpl);
                      }}
                      className="text-indigo-400 hover:text-indigo-300 font-bold flex items-center gap-1"
                    >
                      <Edit3 className="h-3 w-3" /> Edit Fields
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Column: Template Inspector & Dynamic Form Preview */}
          <div className="lg:col-span-2 space-y-6">
            {selectedTemplate ? (
              <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xl">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {getCategoryBadge(selectedTemplate.category)}
                      <span className="text-xs font-mono text-slate-500">ID: {selectedTemplate.id}</span>
                    </div>
                    <h2 className="text-xl font-extrabold text-white">{selectedTemplate.title}</h2>
                    <p className="text-xs text-slate-400">{selectedTemplate.description}</p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      onClick={() => handleOpenEditModal(selectedTemplate)}
                      className="border-slate-800 text-xs font-bold text-indigo-400 hover:bg-slate-800 gap-1.5"
                    >
                      <Edit3 className="h-3.5 w-3.5" /> Edit Template
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => handleDeleteTemplate(selectedTemplate.id)}
                      className="border-slate-800 text-xs font-bold text-rose-400 hover:bg-rose-950/30 gap-1.5"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </Button>
                  </div>
                </div>

                {/* Form Fields Preview List */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                    <span>Configured Form Fields ({selectedTemplate.fields.length})</span>
                    <span className="text-slate-500 font-mono text-[11px]">Interactive Preview</span>
                  </div>

                  <div className="space-y-3">
                    {selectedTemplate.fields.map((field, idx) => (
                      <div
                        key={field.id}
                        className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono font-bold text-slate-400 flex items-center justify-center">
                              {idx + 1}
                            </span>
                            <div className="flex items-center gap-1.5">
                              {getFieldIcon(field.type)}
                              <span className="text-xs font-bold text-white">{field.label}</span>
                              {field.required && (
                                <span className="text-[10px] text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/20">
                                  Required
                                </span>
                              )}
                            </div>
                          </div>

                          <span className="text-[10px] font-mono uppercase font-bold text-indigo-400 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                            {field.type}
                          </span>
                        </div>

                        {field.description && (
                          <p className="text-[11px] text-slate-400 pl-8">{field.description}</p>
                        )}

                        {/* Interactive UI Mock Sample */}
                        <div className="pl-8 pt-1">
                          {field.type === 'CHECKBOX' && (
                            <label className="inline-flex items-center gap-2 text-xs text-slate-300 bg-slate-900 px-3 py-2 rounded-xl border border-slate-800 cursor-pointer">
                              <input type="checkbox" className="rounded bg-slate-950 border-slate-700 text-indigo-600 focus:ring-0" disabled />
                              <span>Confirm / Check off required requirement</span>
                            </label>
                          )}

                          {field.type === 'TEXT' && (
                            <Input
                              placeholder="Sample candidate text answer..."
                              disabled
                              className="bg-slate-900 border-slate-800 text-xs text-slate-400 h-9 rounded-xl max-w-md"
                            />
                          )}

                          {field.type === 'FILE_UPLOAD' && (
                            <div className="p-3 rounded-xl border border-dashed border-slate-800 bg-slate-900/60 flex items-center justify-between text-xs text-slate-400 max-w-md">
                              <span className="flex items-center gap-2">
                                <UploadCloud className="h-4 w-4 text-purple-400" /> Upload Document File (PDF/PNG)
                              </span>
                              <Button size="sm" variant="outline" disabled className="h-7 text-[10px] border-slate-800">
                                Browse File
                              </Button>
                            </div>
                          )}

                          {field.type === 'DATE' && (
                            <Input
                              type="date"
                              disabled
                              className="bg-slate-900 border-slate-800 text-xs text-slate-400 h-9 rounded-xl max-w-xs font-mono"
                            />
                          )}

                          {field.type === 'SELECT' && (
                            <select
                              disabled
                              className="bg-slate-900 border border-slate-800 text-xs text-slate-400 rounded-xl px-3 py-2 max-w-xs font-medium"
                            >
                              <option value="">Select option...</option>
                              {field.options?.map((opt, i) => (
                                <option key={i} value={opt}>{opt}</option>
                              ))}
                            </select>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-400 text-xs">
                Select a template from the left list to view or edit details.
              </div>
            )}
          </div>
        </div>

        {/* Create / Edit Template Modal Builder */}
        {isEditorOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-3xl space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <ListTodo className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-base font-bold text-white">
                    {editingTemplateId ? 'Edit Checklist Template' : 'Create New Checklist Template'}
                  </h3>
                </div>
                <button onClick={() => setIsEditorOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleSaveTemplate} className="space-y-6 text-xs">
                {/* Template Metadata */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-slate-300 mb-1">Template Title</label>
                    <Input
                      placeholder="e.g. Executive Staff Onboarding Protocol"
                      value={editorTitle}
                      onChange={(e) => setEditorTitle(e.target.value)}
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Target Lifecycle Category</label>
                    <select
                      value={editorCategory}
                      onChange={(e) => setEditorCategory(e.target.value as WorkflowCategory)}
                      className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="ONBOARDING">🚀 Onboarding Employee</option>
                      <option value="OFFBOARDING">🚪 Exiting / Offboarding</option>
                      <option value="INTERVIEWING">🎯 Candidate Vetting</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Description / Instructions</label>
                  <Input
                    placeholder="Provide guidance on when this checklist workflow should be assigned..."
                    value={editorDescription}
                    onChange={(e) => setEditorDescription(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-white text-xs"
                  />
                </div>

                {/* Field Builder Canvas */}
                <div className="space-y-4 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-400" /> Form Field Requirements Builder ({editorFields.length})
                    </span>
                    <Button
                      type="button"
                      onClick={handleAddField}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 h-8 px-3 rounded-xl"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Requirement Field
                    </Button>
                  </div>

                  <div className="space-y-4">
                    {editorFields.map((field, idx) => (
                      <div key={field.id} className="p-4 bg-slate-950 rounded-2xl border border-slate-800 space-y-3">
                        <div className="flex items-center justify-between gap-3">
                          <span className="text-xs font-mono font-bold text-indigo-400"># {idx + 1} Field Config</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveField(field.id)}
                            className="text-slate-500 hover:text-rose-400 p-1 rounded transition-colors"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                          <div className="sm:col-span-2">
                            <label className="block font-semibold text-slate-400 mb-1 text-[11px]">Field Label</label>
                            <Input
                              value={field.label}
                              onChange={(e) => handleUpdateField(field.id, { label: e.target.value })}
                              placeholder="e.g. Upload Identity Verification Document"
                              className="bg-slate-900 border-slate-800 text-white text-xs"
                              required
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-400 mb-1 text-[11px]">Input Control Type</label>
                            <select
                              value={field.type}
                              onChange={(e) => handleUpdateField(field.id, { type: e.target.value as FieldType })}
                              className="w-full h-9 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs px-3 font-medium"
                            >
                              <option value="CHECKBOX">☑️ Checkbox / Consent</option>
                              <option value="FILE_UPLOAD">📄 File Upload (PDF/PNG)</option>
                              <option value="TEXT">📝 Text Input / Answer</option>
                              <option value="DATE">📅 Date Picker</option>
                              <option value="SELECT">🔘 Choice Dropdown</option>
                            </select>
                          </div>
                        </div>

                        {field.type === 'SELECT' && (
                          <div>
                            <label className="block font-semibold text-slate-400 mb-1 text-[11px]">Dropdown Choices (comma-separated)</label>
                            <Input
                              value={field.options ? field.options.join(', ') : ''}
                              onChange={(e) =>
                                handleUpdateField(field.id, {
                                  options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                                })
                              }
                              placeholder="e.g. Mac, Dell, Lenovo"
                              className="bg-slate-900 border-slate-800 text-white text-xs font-mono"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-center">
                          <div className="sm:col-span-2">
                            <label className="block font-semibold text-slate-400 mb-1 text-[11px]">Guidance Description</label>
                            <Input
                              value={field.description || ''}
                              onChange={(e) => handleUpdateField(field.id, { description: e.target.value })}
                              placeholder="Brief instruction for candidate or HR officer..."
                              className="bg-slate-900 border-slate-800 text-white text-xs"
                            />
                          </div>
                          <div className="pt-4 flex items-center gap-2">
                            <label className="inline-flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={field.required}
                                onChange={(e) => handleUpdateField(field.id, { required: e.target.checked })}
                                className="rounded bg-slate-900 border-slate-700 text-indigo-600 focus:ring-0"
                              />
                              <span className="font-bold text-rose-300">Mandatory Field</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsEditorOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 px-5">
                    <Save className="h-4 w-4" /> Save Checklist Template
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}

export default function ChecklistsBuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
          <p>Loading Checklists & Requirements Builder...</p>
        </div>
      }
    >
      <ChecklistsBuilderContent />
    </Suspense>
  );
}
