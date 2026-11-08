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

// ─── Questionnaire Presets & Auto-Form Generator ────────────────────────────
export interface QuestionnairePreset {
  id: string;
  name: string;
  category: WorkflowCategory;
  badge: string;
  description: string;
  count: number;
  rawText: string;
}

export const PRESET_QUESTIONNAIRES: QuestionnairePreset[] = [
  {
    id: 'preset-onboarding-20',
    name: '20-Point Comprehensive Employee Onboarding Protocol',
    category: 'ONBOARDING',
    badge: '20 Questions • Complete Protocol',
    description: 'Mandatory identity verification, statutory tax forms, IT asset provisioning, bank accounts, and compliance manuals for new hires.',
    count: 20,
    rawText: `1. Government-Issued Photo Identity Card (Passport / Aadhaar / National ID) (File Upload)
2. Signed Formal Employment Offer Letter & Appointment Contract (File Upload)
3. Non-Disclosure & Corporate Confidentiality Agreement (NDA) (Checkbox)
4. Permanent Residential Address Proof (Utility Bill / Lease Agreement) (File Upload)
5. Personal Mobile Number & Emergency Contact Person with Phone (Text)
6. Bank Account Title, Account Number & Branch Routing / IFSC Code (Text)
7. Statutory Tax Identification Number (PAN / SSN / Tax ID) (Text)
8. Highest Academic Degree Certificate or Graduation Transcript (File Upload)
9. Previous Employer Relieving Letter & Experience Certificate (File Upload)
10. Preferred Primary Workstation Laptop [Apple MacBook Pro 16", Dell XPS 15 Workstation, Lenovo ThinkPad X1 Carbon] (Select)
11. Company Welcome Swag Pack T-Shirt Size [Small (S), Medium (M), Large (L), Extra Large (XL), 2XL] (Select)
12. Dietary Restrictions, Allergies, or Special Medical Accommodations (Text)
13. Target First Day Orientation & Physical Office Reporting Date (Date)
14. Background Verification (BGV) Authorization & Consent Form Signed (Checkbox)
15. Read & Acknowledged Corporate Employee Handbook & Ethics Guidelines (Checkbox)
16. Read & Acknowledged IT Information Security & Data Protection Policy (Checkbox)
17. Group Medical & Life Insurance Nominee Details (Full Name & Relationship) (Text)
18. Health Insurance Dependent Declaration Form (Spouse / Children) (File Upload)
19. Direct Reporting Manager 1-on-1 Introduction Meeting Scheduled (Date)
20. Final HR Joining Formalities & Document Verification Sign-off (Checkbox)`,
  },
  {
    id: 'preset-compliance-15',
    name: '15-Point Annual Compliance, Ethics & InfoSec Audit',
    category: 'ONBOARDING',
    badge: '15 Questions • Annual Review',
    description: 'Corporate governance checklist covering anti-bribery, conflict of interest, NDA renewals, 2FA validation, and security training.',
    count: 15,
    rawText: `1. Re-affirmed & Acknowledged Corporate Code of Business Conduct & Ethics (Checkbox)
2. Completed Annual Anti-Bribery, Anti-Corruption & FCPA Certification (Checkbox)
3. Disclose Any Outside Directorships, Secondary Employment, or Conflicts of Interest (Text)
4. Conflict of Interest Annual Declaration & Attestation Form (File Upload)
5. Confirmed Dual-Factor Authentication (2FA / MFA) Enabled on All Company Accounts (Checkbox)
6. Incident Reporting: Did you observe or report any data breach or phishing attempt this year? (Text)
7. Clean Desk & Cryptographic Screen Locking Policy Adherence Confirmed (Checkbox)
8. Signed Annual Intellectual Property Assignment & Inventions Agreement (Checkbox)
9. Current Residential Address for Hybrid / Remote Work Records (Text)
10. Remote Home Office Security & Ergonomic Working Environment Status [Fully Compliant & Certified, Satisfactory Standard, Needs Ergonomic IT Support] (Select)
11. Diversity, Inclusion & Prevention of Workplace Harassment (POSH) Course Completion Date (Date)
12. POSH & Compliance Training Completion Certificate PDF (File Upload)
13. Strict Non-Disclosure of Proprietary Algorithms, Source Code & Customer Data Re-affirmed (Checkbox)
14. Emergency Contact Information Re-verified in Profile (Checkbox)
15. Official Compliance Officer Review & Audit Clearance Sign-off (Checkbox)`,
  },
  {
    id: 'preset-exit-15',
    name: '15-Point Staff Exit, Handover & Asset Clearance Form',
    category: 'OFFBOARDING',
    badge: '15 Questions • Clearance Protocol',
    description: 'Comprehensive exit checklist covering equipment returns, access decommissioning, knowledge transfer, and full & final settlement.',
    count: 15,
    rawText: `1. Formal Resignation Acceptance & Notice Period Waiver Approval (File Upload)
2. Confirmed Last Working Day (LWD) on Payroll (Date)
3. Detailed Knowledge Transfer (KT) & Project Documentation Dossier (File Upload)
4. Designated Colleague / Manager Receiving Handover Responsibilities (Text)
5. Corporate Laptop, Charger, and IT Accessories Returned to IT Support (Checkbox)
6. External Monitors, Headsets, Security Tokens & YubiKeys Handed Over (Checkbox)
7. Physical Office Building Access Card & Keys Returned to Security (Checkbox)
8. Corporate Credit Card / Fuel Card Surrendered to Finance Desk (Checkbox)
9. Forwarding Personal Email Address & Postal Address for Year-End Tax Slips (Text)
10. Primary Reason for Separation [Career Growth & Better Opportunity, Higher Compensation, Higher Studies, Relocation / Personal, Health Reasons, Other] (Select)
11. Candid Feedback, Management Observations & Improvement Suggestions (Text)
12. Outstanding Business Expenses & Reimbursement Claims Status (Text)
13. Completed Confidential Exit Interview Meeting with HR Department (Checkbox)
14. Signed Post-Employment Non-Solicitation & Release Agreement (File Upload)
15. Full & Final Settlement (FnF) Clearance Authorized by HR & Finance (Checkbox)`,
  },
];

export function parseQuestionnaireText(rawText: string): ChecklistField[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const fields: ChecklistField[] = [];

  lines.forEach((line, index) => {
    let cleanLine = line.replace(/^(\d+[\.\)]\s*|Q\d+[:\.]\s*|[\*\-]\s*)/i, '').trim();
    if (!cleanLine) return;

    let detectedType: FieldType = 'TEXT';
    let options: string[] | undefined = undefined;
    let description: string | undefined = undefined;

    // Check for explicit type tags e.g. "(File Upload)", "[Select: A, B, C]", "(Checkbox)"
    const typeTagMatch = cleanLine.match(/[\(\[]\s*(file(?:\s*upload)?|checkbox|date|select|text)(?::\s*([^\)\]]+))?\s*[\)\]]$/i);
    if (typeTagMatch) {
      const tag = typeTagMatch[1].toLowerCase();
      const explicitOptions = typeTagMatch[2];
      cleanLine = cleanLine.replace(typeTagMatch[0], '').trim();

      if (tag.includes('file')) detectedType = 'FILE_UPLOAD';
      else if (tag.includes('check')) detectedType = 'CHECKBOX';
      else if (tag.includes('date')) detectedType = 'DATE';
      else if (tag.includes('select')) {
        detectedType = 'SELECT';
        if (explicitOptions) {
          options = explicitOptions.split(',').map((o) => o.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
        }
      } else if (tag.includes('text')) detectedType = 'TEXT';
    }

    // Check for bracketed options like [Option A, Option B]
    const bracketOptionsMatch = cleanLine.match(/\[([^\]]+)\]/);
    if (bracketOptionsMatch && detectedType !== 'SELECT') {
      const rawOpts = bracketOptionsMatch[1];
      const optList = rawOpts.split(',').map((o) => o.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
      if (optList.length >= 2) {
        detectedType = 'SELECT';
        options = optList;
        cleanLine = cleanLine.replace(bracketOptionsMatch[0], '').trim();
      }
    }

    // Smart heuristic if type remains TEXT
    if (detectedType === 'TEXT') {
      const lower = cleanLine.toLowerCase();
      if (
        lower.includes('upload') ||
        lower.includes('attach') ||
        lower.includes('passport') ||
        lower.includes('id card') ||
        lower.includes('identity card') ||
        lower.includes('certificate') ||
        lower.includes('transcript') ||
        lower.includes('document') ||
        lower.includes('photo') ||
        lower.includes('dossier') ||
        lower.includes('scanned') ||
        lower.includes('.pdf')
      ) {
        detectedType = 'FILE_UPLOAD';
        description = 'Upload official supporting document in PDF or PNG format.';
      } else if (
        lower.includes('agree') ||
        lower.includes('consent') ||
        lower.includes('re-affirmed') ||
        lower.includes('re-affirm') ||
        lower.includes('affirm') ||
        lower.includes('acknowledge') ||
        lower.includes('confirmed') ||
        lower.includes('confirm') ||
        lower.includes('have you') ||
        lower.includes('did you') ||
        lower.includes('verify') ||
        lower.includes('returned') ||
        lower.includes('handover completed') ||
        lower.includes('surrendered') ||
        lower.includes('sign-off') ||
        lower.includes('authorized') ||
        lower.includes('signed')
      ) {
        detectedType = 'CHECKBOX';
        description = 'Acknowledge and check box to confirm completion.';
      } else if (
        lower.includes('date') ||
        lower.includes('when') ||
        lower.includes('dob') ||
        lower.includes('deadline') ||
        lower.includes('timeline') ||
        lower.includes('joining date') ||
        lower.includes('effective date') ||
        lower.includes('last working day')
      ) {
        detectedType = 'DATE';
        description = 'Select the applicable date.';
      } else if (lower.includes('choose') || lower.includes('select') || lower.includes('preference')) {
        detectedType = 'SELECT';
        options = options || ['Option 1', 'Option 2', 'Option 3'];
        description = 'Select an option from the dropdown.';
      } else {
        detectedType = 'TEXT';
        description = 'Provide the requested details or text response.';
      }
    }

    fields.push({
      id: `qf-${Date.now()}-${index + 1}-${Math.floor(Math.random() * 1000)}`,
      label: cleanLine,
      type: detectedType,
      required: true,
      options: options && options.length > 0 ? options : (detectedType === 'SELECT' ? ['Option A', 'Option B'] : undefined),
      description: description || 'Mandatory checklist item.',
    });
  });

  return fields;
}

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

  // ─── Questionnaire Importer Modal States ──────────────────────────────────
  const [isQuestionnaireModalOpen, setIsQuestionnaireModalOpen] = useState(false);
  const [isAppendingToEditor, setIsAppendingToEditor] = useState(false);
  const [questionnaireMode, setQuestionnaireMode] = useState<'paste' | 'file' | 'presets'>('presets');
  const [questionnaireRawText, setQuestionnaireRawText] = useState('');
  const [parsedQuestions, setParsedQuestions] = useState<ChecklistField[]>([]);
  const [importTitle, setImportTitle] = useState('New Comprehensive Questionnaire Form');
  const [importCategory, setImportCategory] = useState<WorkflowCategory>('ONBOARDING');
  const [importDescription, setImportDescription] = useState('Standard question requirements and document submission checklist.');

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

  // ─── Questionnaire Importer Handlers ──────────────────────────────────────
  const handleOpenQuestionnaireModal = (appendToEditor: boolean = false) => {
    setIsAppendingToEditor(appendToEditor);
    const defaultPreset = PRESET_QUESTIONNAIRES[0];
    setQuestionnaireRawText(defaultPreset.rawText);
    setImportTitle(defaultPreset.name);
    setImportCategory(defaultPreset.category);
    setImportDescription(defaultPreset.description);
    const parsed = parseQuestionnaireText(defaultPreset.rawText);
    setParsedQuestions(parsed);
    setQuestionnaireMode('presets');
    setIsQuestionnaireModalOpen(true);
  };

  const handleSelectPreset = (preset: QuestionnairePreset) => {
    setQuestionnaireRawText(preset.rawText);
    setImportTitle(preset.name);
    setImportCategory(preset.category);
    setImportDescription(preset.description);
    const parsed = parseQuestionnaireText(preset.rawText);
    setParsedQuestions(parsed);
  };

  const handleRawTextChange = (text: string) => {
    setQuestionnaireRawText(text);
    const parsed = parseQuestionnaireText(text);
    setParsedQuestions(parsed);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (!content) return;

      if (file.name.endsWith('.json')) {
        try {
          const json = JSON.parse(content);
          if (Array.isArray(json)) {
            const formatted = json.map((item: any, i: number) => {
              if (typeof item === 'string') return `${i + 1}. ${item}`;
              return `${i + 1}. ${item.label || item.question || item.title || 'Question'} (${item.type || 'Text'})`;
            }).join('\n');
            setQuestionnaireRawText(formatted);
            setParsedQuestions(parseQuestionnaireText(formatted));
            setImportTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
            addToast({ type: 'success', title: 'JSON Loaded', message: `Imported ${json.length} questions from ${file.name}.` });
            return;
          }
        } catch {
          addToast({ type: 'error', title: 'Invalid JSON', message: 'Could not parse JSON file.' });
        }
      }

      setQuestionnaireRawText(content);
      const parsed = parseQuestionnaireText(content);
      setParsedQuestions(parsed);
      setImportTitle(file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' '));
      addToast({
        type: 'success',
        title: 'File Parsed',
        message: `Extracted ${parsed.length} questions from ${file.name}.`,
      });
    };
    reader.readAsText(file);
  };

  const handleApplyQuestionnaire = () => {
    if (parsedQuestions.length === 0) {
      addToast({
        type: 'warning',
        title: 'No Questions',
        message: 'Please paste questions or choose a preset before generating.',
      });
      return;
    }

    if (isAppendingToEditor) {
      const newItems = parsedQuestions.map((q) => ({
        ...q,
        id: `f-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      }));
      setEditorFields((prev) => [...prev, ...newItems]);
      setIsQuestionnaireModalOpen(false);
      addToast({
        type: 'success',
        title: 'Questions Appended',
        message: `Appended ${newItems.length} questions to the current template editor!`,
      });
    } else {
      const newTpl: ChecklistTemplate = {
        id: `tpl-questionnaire-${Date.now()}`,
        title: importTitle.trim() || 'Imported Questionnaire Checklist',
        category: importCategory,
        description: importDescription.trim(),
        fields: parsedQuestions,
        createdAt: new Date().toISOString().split('T')[0],
      };

      setTemplates((prev) => [newTpl, ...prev]);
      setSelectedTemplate(newTpl);
      setIsQuestionnaireModalOpen(false);
      addToast({
        type: 'success',
        title: '🎉 Full Checklist Auto-Created!',
        message: `Successfully created "${newTpl.title}" with ${newTpl.fields.length} questions!`,
      });
    }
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
        <div className="p-4 sm:p-6 md:p-8 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Workflow & Requirements Builder</span>
            </div>
            <h1 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight">
              Checklists & Requirements Builder
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Design dynamic checklist templates for onboarding hires, exiting staff, and interviewing candidates with custom file uploads, checkboxes, and input fields.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 z-10 w-full md:w-auto">
            <Button
              onClick={() => handleOpenQuestionnaireModal(false)}
              className="bg-gradient-to-r from-emerald-600 via-teal-600 to-indigo-600 hover:from-emerald-700 hover:to-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-5 rounded-2xl shadow-xl shadow-emerald-950/40 w-full sm:w-auto justify-center cursor-pointer transition-all transform hover:scale-[1.02]"
            >
              <Sparkles className="h-4 w-4 text-emerald-200" />
              Upload Questionnaire (15-20 Questions)
            </Button>

            <Button
              onClick={handleOpenCreateModal}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-5 rounded-2xl shadow-lg w-full sm:w-auto justify-center cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Checklist Template
            </Button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 p-2 bg-slate-900/80 rounded-2xl border border-slate-800 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveCategoryFilter('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
              activeCategoryFilter === 'ALL'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            All Templates ({templates.length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('ONBOARDING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
              activeCategoryFilter === 'ONBOARDING'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🚀 Onboarding ({templates.filter((t) => t.category === 'ONBOARDING').length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('OFFBOARDING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
              activeCategoryFilter === 'OFFBOARDING'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-slate-800'
            }`}
          >
            🚪 Offboarding ({templates.filter((t) => t.category === 'OFFBOARDING').length})
          </button>
          <button
            onClick={() => setActiveCategoryFilter('INTERVIEWING')}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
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
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-3xl space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[90vh] overflow-y-auto">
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
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                      <Sparkles className="h-4 w-4 text-indigo-400" /> Form Field Requirements Builder ({editorFields.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-start sm:justify-end">
                      <Button
                        type="button"
                        onClick={() => handleOpenQuestionnaireModal(true)}
                        className="bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/30 font-bold text-xs gap-1.5 h-8 px-3 rounded-xl cursor-pointer"
                      >
                        <UploadCloud className="h-3.5 w-3.5" /> Import Questionnaire
                      </Button>
                      <Button
                        type="button"
                        onClick={handleAddField}
                        className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 h-8 px-3 rounded-xl"
                      >
                        <Plus className="h-3.5 w-3.5" /> Add Field
                      </Button>
                    </div>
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

        {/* ─── MODAL 2: Questionnaire Upload & Auto-Form Generator Modal ────── */}
        {isQuestionnaireModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
            <div className="bg-slate-900 border border-indigo-900/60 rounded-3xl p-4 sm:p-6 md:p-8 w-full max-w-4xl space-y-6 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              {/* Modal Header */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 text-emerald-400 shrink-0">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-white flex flex-wrap items-center gap-2">
                        Questionnaire Importer & Form Generator
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                          Auto-generate 15 to 20 Questions
                        </Badge>
                      </h3>
                      <p className="text-xs text-slate-400">
                        Paste a questionnaire or upload a document/CSV/JSON. The engine auto-detects question types (Upload, Checkbox, Date, Select, Text) and creates the full checklist form instantly.
                      </p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => setIsQuestionnaireModalOpen(false)}
                  className="text-slate-400 hover:text-white p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 transition-colors shrink-0"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mode Selection Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-1.5 bg-slate-950 border border-slate-800 rounded-2xl">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    onClick={() => setQuestionnaireMode('presets')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      questionnaireMode === 'presets'
                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <Sparkles className="h-3.5 w-3.5" /> 15-20 Question Presets
                  </button>
                  <button
                    onClick={() => setQuestionnaireMode('paste')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      questionnaireMode === 'paste'
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" /> Paste Questions Text
                  </button>
                  <button
                    onClick={() => setQuestionnaireMode('file')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                      questionnaireMode === 'file'
                        ? 'bg-purple-600 text-white shadow'
                        : 'text-slate-400 hover:text-white hover:bg-slate-900'
                    }`}
                  >
                    <UploadCloud className="h-3.5 w-3.5" /> Upload File (.json / .csv / .txt)
                  </button>
                </div>

                <div className="text-[11px] font-mono text-emerald-400 font-bold px-3">
                  {parsedQuestions.length} Questions Detected
                </div>
              </div>

              {/* Mode 1: Presets Quick Cards */}
              {questionnaireMode === 'presets' && (
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    Choose a Pre-Built 15-20 Question Questionnaire:
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {PRESET_QUESTIONNAIRES.map((preset) => {
                      const isSelected = importTitle === preset.name;
                      return (
                        <div
                          key={preset.id}
                          onClick={() => handleSelectPreset(preset)}
                          className={`p-4 rounded-2xl border cursor-pointer transition-all space-y-2.5 ${
                            isSelected
                              ? 'bg-emerald-950/40 border-emerald-500 shadow-xl ring-1 ring-emerald-500/50'
                              : 'bg-slate-950 border-slate-800 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30 text-[10px]">
                              {preset.badge}
                            </Badge>
                            {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                          </div>
                          <h4 className="font-bold text-white text-xs leading-snug">{preset.name}</h4>
                          <p className="text-[11px] text-slate-400 line-clamp-2">{preset.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Mode 2: Paste Raw Questionnaire */}
              {questionnaireMode === 'paste' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider">
                      Paste Raw Questions / Questionnaire (1 question per line):
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">
                      Tip: Supports auto-detection or tags like (File Upload), (Checkbox), (Date), [Choice 1, Choice 2]
                    </span>
                  </div>
                  <textarea
                    rows={8}
                    value={questionnaireRawText}
                    onChange={(e) => handleRawTextChange(e.target.value)}
                    placeholder={`1. Upload Government Identity Document (File Upload)\n2. Have you read and accepted the NDA? (Checkbox)\n3. Primary Bank Account & Routing Code (Text)\n4. Choose Workstation Model [MacBook Pro, XPS 15, ThinkPad] (Select)\n5. Target Joining Orientation Date (Date)...`}
                    className="w-full rounded-2xl bg-slate-950 border border-slate-800 p-4 text-xs font-mono text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/50"
                  />
                </div>
              )}

              {/* Mode 3: File Upload */}
              {questionnaireMode === 'file' && (
                <div className="space-y-3">
                  <label className="text-[11px] font-bold text-slate-300 uppercase tracking-wider block">
                    Upload Questionnaire File:
                  </label>
                  <label className="flex flex-col items-center justify-center p-8 rounded-2xl border-2 border-dashed border-slate-800 hover:border-emerald-500/60 bg-slate-950/70 hover:bg-slate-950 cursor-pointer transition-all group">
                    <UploadCloud className="h-10 w-10 text-emerald-400 mb-2 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-bold text-white">Click or drag & drop questions file</span>
                    <span className="text-[11px] text-slate-400 mt-1 font-mono">
                      Accepts .json, .csv, .txt, or .md documents
                    </span>
                    <input
                      type="file"
                      accept=".json,.csv,.txt,.md"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}

              {/* Form Metadata Settings */}
              {!isAppendingToEditor && (
                <div className="p-4 rounded-2xl bg-slate-950/80 border border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2 space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Generated Checklist Form Title</label>
                    <Input
                      value={importTitle}
                      onChange={(e) => setImportTitle(e.target.value)}
                      placeholder="e.g. 20-Point New Hire Onboarding Form"
                      className="bg-slate-900 border-slate-800 text-white text-xs h-9"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-300">Target Category</label>
                    <select
                      value={importCategory}
                      onChange={(e) => setImportCategory(e.target.value as WorkflowCategory)}
                      className="w-full h-9 rounded-xl bg-slate-900 border border-slate-800 text-white text-xs px-3 font-medium"
                    >
                      <option value="ONBOARDING">🚀 Onboarding Employee</option>
                      <option value="OFFBOARDING">🚪 Exiting / Offboarding</option>
                      <option value="INTERVIEWING">🎯 Candidate Vetting</option>
                    </select>
                  </div>
                </div>
              )}

              {/* Live Questions Preview Canvas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                    <Layers className="h-4 w-4 text-emerald-400" />
                    Parsed Questions Preview ({parsedQuestions.length} Items Detected)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    onClick={() => {
                      const newQ: ChecklistField = {
                        id: `qf-${Date.now()}-${parsedQuestions.length + 1}`,
                        label: 'New Additional Question',
                        type: 'TEXT',
                        required: true,
                        description: 'Please answer the question.',
                      };
                      setParsedQuestions((prev) => [...prev, newQ]);
                    }}
                    className="h-7 text-[11px] bg-slate-800 hover:bg-slate-700 text-slate-200 gap-1 rounded-lg"
                  >
                    <Plus className="h-3 w-3" /> Add Question
                  </Button>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {parsedQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-3 rounded-xl bg-slate-950 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-start sm:items-center gap-2.5 flex-1 min-w-0">
                        <span className="flex items-center justify-center h-5 w-5 rounded-full bg-slate-800 text-[10px] font-mono font-bold text-emerald-300 shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          type="text"
                          value={q.label}
                          onChange={(e) => {
                            const val = e.target.value;
                            setParsedQuestions((prev) =>
                              prev.map((item) => (item.id === q.id ? { ...item, label: val } : item))
                            );
                          }}
                          className="bg-transparent border-b border-transparent hover:border-slate-700 focus:border-indigo-500 text-white font-medium text-xs w-full focus:outline-none"
                        />
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <select
                          value={q.type}
                          onChange={(e) => {
                            const newType = e.target.value as FieldType;
                            setParsedQuestions((prev) =>
                              prev.map((item) =>
                                item.id === q.id
                                  ? {
                                      ...item,
                                      type: newType,
                                      options: newType === 'SELECT' ? (item.options || ['Option 1', 'Option 2']) : undefined,
                                    }
                                  : item
                              )
                            );
                          }}
                          className="h-8 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-300 px-2 font-medium"
                        >
                          <option value="CHECKBOX">☑️ Checkbox</option>
                          <option value="FILE_UPLOAD">📄 File Upload</option>
                          <option value="TEXT">📝 Text Input</option>
                          <option value="DATE">📅 Date</option>
                          <option value="SELECT">🔘 Dropdown</option>
                        </select>

                        <button
                          type="button"
                          onClick={() => {
                            setParsedQuestions((prev) => prev.filter((item) => item.id !== q.id));
                          }}
                          className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-900 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}

                  {parsedQuestions.length === 0 && (
                    <div className="p-8 text-center bg-slate-950/60 rounded-2xl border border-slate-800 text-slate-500 text-xs font-mono">
                      No questions detected yet. Paste questionnaire text or choose a preset above.
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-slate-800">
                <span className="text-[11px] text-slate-400 text-center sm:text-left">
                  Ready to generate <strong className="text-emerald-300">{parsedQuestions.length}</strong> checklist requirement items.
                </span>

                <div className="flex flex-col-reverse sm:flex-row items-center gap-2 w-full sm:w-auto justify-end">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsQuestionnaireModalOpen(false)}
                    className="border-slate-800 text-xs w-full sm:w-auto"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    onClick={handleApplyQuestionnaire}
                    className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-bold text-xs gap-2 px-6 shadow-xl shadow-emerald-950/50 cursor-pointer w-full sm:w-auto justify-center"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isAppendingToEditor
                      ? `Append ${parsedQuestions.length} Questions to Form`
                      : `Auto-Create Full Checklist Form (${parsedQuestions.length} Questions)`}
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
