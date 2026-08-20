'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Department, Designation, Employee } from '@/services/CompanyApiService';
import { Tenant } from '@/services/TenantService';
import {
  OnboardingCandidate,
  ChecklistTemplate,
  WorkflowCategory,
  CandidateChecklistValue,
  FieldType,
  CompletedHistoryRecord,
} from '@/types/checklist';
import { DEFAULT_CHECKLIST_TEMPLATES } from '../checklists/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Target,
  UserPlus,
  Globe,
  Sparkles,
  RefreshCw,
  CheckSquare,
  FileText,
  UploadCloud,
  Calendar as CalendarIcon,
  Layers,
  CheckCircle2,
  X,
  Plus,
  Search,
  ExternalLink,
  ShieldCheck,
  UserCheck,
  UserX,
  Clock,
  ArrowRight,
  ListTodo,
  Lock,
  Eye,
  EyeOff,
} from 'lucide-react';

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' },
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

export const INITIAL_PIPELINE_CANDIDATES: OnboardingCandidate[] = [];

function OnboardingContent() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole.includes('admin') || isSuperAdmin;
  const userTenantId = user?.tenantId || 'tenant-acme';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  const canManagePipeline = isGranted(['employees.create', 'employee.create', 'employee.manage', 'hr.manage']);

  const [tenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(isSuperAdmin ? 'all' : userTenantId);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [designations, setDesignations] = useState<Designation[]>([]);

  // Templates list (loaded from localStorage or defaults)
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

  // Candidates list
  const [candidates, setCandidates] = useState<OnboardingCandidate[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hrms_pipeline_candidates');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return INITIAL_PIPELINE_CANDIDATES;
  });

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | WorkflowCategory | 'HISTORY'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // New Candidate Creation Modal
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [newDepartmentId, setNewDepartmentId] = useState('');
  const [newDesignationId, setNewDesignationId] = useState('');
  const [newCategory, setNewCategory] = useState<WorkflowCategory>('ONBOARDING');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  // History Records State
  const [historyRecords, setHistoryRecords] = useState<CompletedHistoryRecord[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('hrms_pipeline_history');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch {
          // fallback
        }
      }
    }
    return [];
  });

  // Interactive Checklist Modal State
  const [executingCandidate, setExecutingCandidate] = useState<OnboardingCandidate | null>(null);
  const [viewingHistoryRecord, setViewingHistoryRecord] = useState<CompletedHistoryRecord | null>(null);

  const [existingEmployees, setExistingEmployees] = useState<Employee[]>([]);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('');

  useEffect(() => {
    CompanyApiService.getDepartments().then((res) => setDepartments(res || [])).catch(() => []);
    CompanyApiService.getDesignations().then((res) => setDesignations(res || [])).catch(() => []);
    CompanyApiService.getEmployees().then((res) => setExistingEmployees(res || [])).catch(() => []);
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hrms_pipeline_candidates', JSON.stringify(candidates));
    }
  }, [candidates]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hrms_pipeline_history', JSON.stringify(historyRecords));
    }
  }, [historyRecords]);

  const filteredCandidates = candidates
    .filter((c) => {
      if (categoryFilter === 'ALL') return true;
      return c.category === categoryFilter;
    })
    .filter((c) => {
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        c.firstName.toLowerCase().includes(q) ||
        c.lastName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.candidateId.toLowerCase().includes(q) ||
        (c.departmentName || '').toLowerCase().includes(q)
      );
    });

  const handleOpenAddModal = () => {
    setNewFirstName('');
    setNewLastName('');
    setNewEmail('');
    setNewPhone('');
    setNewPassword('');
    setShowPassword(false);
    setNewDepartmentId('');
    setNewDesignationId('');
    setSelectedEmployeeId('');
    setNewCategory('ONBOARDING');
    const defaultForCategory = templates.find((t) => t.category === 'ONBOARDING');
    setSelectedTemplateId(defaultForCategory ? defaultForCategory.id : templates[0]?.id || '');
    setIsAddCandidateOpen(true);
  };

  const handleCategoryChangeInModal = (cat: WorkflowCategory) => {
    setNewCategory(cat);
    setSelectedEmployeeId('');
    const matchingTpl = templates.find((t) => t.category === cat);
    if (matchingTpl) {
      setSelectedTemplateId(matchingTpl.id);
    }
  };

  const handleSelectExitingEmployee = (empId: string) => {
    setSelectedEmployeeId(empId);
    if (!empId) {
      setNewFirstName('');
      setNewLastName('');
      setNewEmail('');
      setNewPhone('');
      setNewPassword('');
      setNewDepartmentId('');
      setNewDesignationId('');
      return;
    }
    const emp = existingEmployees.find((e) => e.id === empId);
    if (emp) {
      setNewFirstName(emp.firstName || '');
      setNewLastName(emp.lastName || '');
      setNewEmail(emp.email || '');
      setNewPhone(emp.phone || '');
      if (emp.departmentId) setNewDepartmentId(emp.departmentId);
      if (emp.designationId) setNewDesignationId(emp.designationId);
    }
  };

  const handleCreateCandidate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFirstName.trim() || !newLastName.trim() || !newEmail.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'First name, last name, and email are required.' });
      return;
    }

    const assignedTpl = templates.find((t) => t.id === selectedTemplateId);
    const selectedDept = departments.find((d) => d.id === newDepartmentId);
    const selectedDesig = designations.find((d) => d.id === newDesignationId);

    const initialValues: CandidateChecklistValue[] = (assignedTpl?.fields || []).map((f) => ({
      fieldId: f.id,
      completed: false,
    }));

    const newCandidate: OnboardingCandidate = {
      id: `cand-${Date.now()}`,
      candidateId: `CAND-${Math.floor(1000 + Math.random() * 9000)}`,
      firstName: newFirstName.trim(),
      lastName: newLastName.trim(),
      email: newEmail.trim(),
      phone: newPhone.trim() || '+1 (555) 000-2233',
      password: newPassword.trim() || undefined,
      departmentId: newDepartmentId || undefined,
      departmentName: selectedDept?.name || 'Software Engineering',
      designationId: newDesignationId || undefined,
      designationTitle: selectedDesig?.title || 'Staff Specialist',
      category: newCategory,
      status: 'PENDING',
      assignedTemplateId: assignedTpl?.id,
      assignedTemplateTitle: assignedTpl?.title || 'Custom Requirements Checklist',
      createdAt: new Date().toISOString().split('T')[0],
      checklistValues: initialValues,
    };

    setCandidates((prev) => [newCandidate, ...prev]);
    setIsAddCandidateOpen(false);

    addToast({
      type: 'success',
      title: 'Candidate Created in Pipeline',
      message: `Profile created for ${newCandidate.firstName} ${newCandidate.lastName}. Note: This candidate will NOT appear in the Employee Directory until onboarding is completed & promoted.`,
    });
  };

  // Checklist Completion Progress Helper
  const getCandidateProgress = (cand: OnboardingCandidate) => {
    const tpl = templates.find((t) => t.id === cand.assignedTemplateId) || DEFAULT_CHECKLIST_TEMPLATES[0];
    if (!tpl || tpl.fields.length === 0) return { percent: 100, completedCount: 0, totalCount: 0, isAllRequiredMet: true };

    const totalCount = tpl.fields.length;
    let completedCount = 0;
    let requiredMetCount = 0;
    let totalRequiredCount = 0;

    tpl.fields.forEach((field) => {
      if (field.required) totalRequiredCount++;
      const val = cand.checklistValues.find((v) => v.fieldId === field.id);
      if (val) {
        if (field.type === 'CHECKBOX' && val.completed) {
          completedCount++;
          if (field.required) requiredMetCount++;
        } else if (field.type !== 'CHECKBOX' && val.value && val.value.trim().length > 0) {
          completedCount++;
          if (field.required) requiredMetCount++;
        } else if (field.type === 'FILE_UPLOAD' && (val.fileName || val.value)) {
          completedCount++;
          if (field.required) requiredMetCount++;
        }
      }
    });

    const percent = Math.round((completedCount / totalCount) * 100);
    const isAllRequiredMet = requiredMetCount >= totalRequiredCount;

    return { percent, completedCount, totalCount, isAllRequiredMet };
  };

  // Toggle Checklist Items in Modal
  const handleToggleChecklistItem = (candId: string, fieldId: string, updates: Partial<CandidateChecklistValue>) => {
    setCandidates((prev) =>
      prev.map((c) => {
        if (c.id !== candId) return c;
        const updatedValues = c.checklistValues.map((val) => {
          if (val.fieldId === fieldId) {
            return { ...val, ...updates, updatedAt: new Date().toISOString() };
          }
          return val;
        });

        // Add if not present
        if (!updatedValues.some((v) => v.fieldId === fieldId)) {
          updatedValues.push({ fieldId, completed: true, ...updates, updatedAt: new Date().toISOString() });
        }

        return { ...c, status: 'IN_PROGRESS', checklistValues: updatedValues };
      })
    );

    if (executingCandidate && executingCandidate.id === candId) {
      setExecutingCandidate((prev) => {
        if (!prev) return null;
        const updatedValues = prev.checklistValues.map((val) => {
          if (val.fieldId === fieldId) {
            return { ...val, ...updates, updatedAt: new Date().toISOString() };
          }
          return val;
        });
        if (!updatedValues.some((v) => v.fieldId === fieldId)) {
          updatedValues.push({ fieldId, completed: true, ...updates, updatedAt: new Date().toISOString() });
        }
        return { ...prev, status: 'IN_PROGRESS', checklistValues: updatedValues };
      });
    }
  };

  // Helper to push history record
  const logHistoryRecord = (cand: OnboardingCandidate, outcome: CompletedHistoryRecord['outcome']) => {
    const record: CompletedHistoryRecord = {
      id: `hist-${Date.now()}`,
      candidateId: cand.candidateId,
      firstName: cand.firstName,
      lastName: cand.lastName,
      email: cand.email,
      phone: cand.phone,
      departmentName: cand.departmentName,
      designationTitle: cand.designationTitle,
      category: cand.category,
      outcome,
      assignedTemplateTitle: cand.assignedTemplateTitle,
      completedAt: new Date().toISOString().replace('T', ' ').substring(0, 16),
      checklistValues: cand.checklistValues,
    };
    setHistoryRecords((prev) => [record, ...prev]);
  };

  // Reject Candidate Handler (Always Available)
  const handleRejectCandidate = (cand: OnboardingCandidate) => {
    logHistoryRecord(cand, 'REJECTED_CANDIDATE');
    setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
    if (executingCandidate?.id === cand.id) {
      setExecutingCandidate(null);
    }
    addToast({
      type: 'info',
      title: 'Candidate Rejected',
      message: `${cand.firstName} ${cand.lastName} (${cand.email}) was rejected and saved to History Log.`,
    });
  };

  // Hire Interview Candidate Handler (Auto-converts from Interviewing to Onboarding Candidate)
  const handleHireInterviewCandidate = (cand: OnboardingCandidate) => {
    const { isAllRequiredMet } = getCandidateProgress(cand);
    if (!isAllRequiredMet) {
      addToast({
        type: 'warning',
        title: 'Interview Checklist Incomplete',
        message: 'All mandatory interview vetting checklist requirements must be completed before hiring.',
      });
      return;
    }

    logHistoryRecord(cand, 'HIRED_TO_ONBOARDING');

    // Find default onboarding template to re-initialize onboarding checklist values
    const onboardingTpl = templates.find((t) => t.category === 'ONBOARDING') || DEFAULT_CHECKLIST_TEMPLATES[0];
    const initialOnboardingValues: CandidateChecklistValue[] = (onboardingTpl?.fields || []).map((f) => ({
      fieldId: f.id,
      completed: false,
    }));

    setCandidates((prev) =>
      prev.map((c) =>
        c.id === cand.id
          ? {
              ...c,
              category: 'ONBOARDING',
              status: 'PENDING',
              assignedTemplateId: onboardingTpl?.id,
              assignedTemplateTitle: onboardingTpl?.title || 'Standard Employee Onboarding Protocol',
              checklistValues: initialOnboardingValues,
            }
          : c
      )
    );
    if (executingCandidate?.id === cand.id) {
      setExecutingCandidate(null);
    }

    addToast({
      type: 'success',
      title: 'Candidate HIRED! 🎉',
      message: `${cand.firstName} ${cand.lastName} passed interview vetting and was HIRED! Automatically converted into an Onboarding Candidate with an onboarding checklist.`,
    });
  };

  // Deactivate Exiting Employee Account Handler
  const handleDeactivateExitingEmployee = async (cand: OnboardingCandidate) => {
    const { isAllRequiredMet } = getCandidateProgress(cand);
    if (!isAllRequiredMet) {
      addToast({
        type: 'warning',
        title: 'Clearance Incomplete',
        message: 'All mandatory exit clearance checklist items must be completed before deactivating employee.',
      });
      return;
    }

    logHistoryRecord(cand, 'DEACTIVATED_STAFF');

    if (cand.email) {
      try {
        const empList = await CompanyApiService.getEmployees().catch(() => []);
        const match = empList.find((e) => e.email.toLowerCase() === cand.email.toLowerCase());
        if (match) {
          await CompanyApiService.updateEmployee(match.id, { status: 'Terminated' });
        }
      } catch {
        // ignore
      }
    }

    setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
    if (executingCandidate?.id === cand.id) {
      setExecutingCandidate(null);
    }

    addToast({
      type: 'warning',
      title: 'Employee Account Deactivated 🚪',
      message: `Account for ${cand.firstName} ${cand.lastName} (${cand.email}) has been DEACTIVATED and saved to History Log.`,
    });
  };

  // Promote Candidate to Active Employee Directory
  const handlePromoteToActiveEmployee = (cand: OnboardingCandidate) => {
    if (!canManagePipeline) {
      addToast({ type: 'error', title: 'Access Denied', message: 'Missing permission to promote employees.' });
      return;
    }

    const { isAllRequiredMet } = getCandidateProgress(cand);
    if (!isAllRequiredMet) {
      addToast({
        type: 'warning',
        title: 'Checklist Incomplete',
        message: 'All mandatory checklist requirements must be completed before promoting to active staff.',
      });
      return;
    }

    logHistoryRecord(cand, 'PROMOTED_STAFF');

    // Call API to create employee or simulate
    CompanyApiService.createEmployee({
      firstName: cand.firstName,
      lastName: cand.lastName,
      email: cand.email,
      phone: cand.phone,
      password: cand.password,
      departmentId: cand.departmentId,
      designationId: cand.designationId,
      status: 'Active',
    }).catch(() => {
      // Ignore API errors in demo mode
    });

    // Remove candidate from pipeline with success state
    setCandidates((prev) => prev.filter((c) => c.id !== cand.id));
    if (executingCandidate?.id === cand.id) {
      setExecutingCandidate(null);
    }

    addToast({
      type: 'success',
      title: 'Candidate Promoted to Active Staff! 🎉',
      message: `${cand.firstName} ${cand.lastName} (${cand.email}) is now an active employee and saved to History Log.`,
    });
  };

  const getCategoryBadge = (cat: WorkflowCategory) => {
    switch (cat) {
      case 'ONBOARDING':
        return <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">🚀 Onboarding</Badge>;
      case 'OFFBOARDING':
        return <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30">🚪 Offboarding Exit</Badge>;
      case 'INTERVIEWING':
        return <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/30">🎯 Candidate Vetting</Badge>;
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
              <span>HR Operations & Candidate Lifecycle Command</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Onboarding & Recruitment Pipeline
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Track candidates in onboarding, candidate interviewing, and staff exit clearance workflows. Candidates stay isolated in this pipeline until checklists are complete and promoted to active staff.
            </p>
          </div>

          <div className="flex items-center gap-3 z-10">
            <Link href="/portal/hr/checklists">
              <Button variant="outline" className="border-indigo-500/40 text-indigo-300 hover:bg-indigo-950/40 text-xs font-bold gap-2 min-h-[42px] rounded-xl">
                <ListTodo className="h-4 w-4" /> Checklist Builder
              </Button>
            </Link>

            {canManagePipeline && (
              <Button
                onClick={handleOpenAddModal}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-5 rounded-xl shadow-lg cursor-pointer"
              >
                <UserPlus className="h-4 w-4" /> Add Candidate / Hire
              </Button>
            )}
          </div>
        </div>

        {/* Pipeline Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Onboarding Hires</span>
            <span className="text-2xl font-extrabold text-indigo-400">
              {candidates.filter((c) => c.category === 'ONBOARDING').length} Pending
            </span>
            <span className="text-[11px] text-slate-500 block">Pending onboarding completion</span>
          </div>

          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Interview Candidates</span>
            <span className="text-2xl font-extrabold text-amber-400">
              {candidates.filter((c) => c.category === 'INTERVIEWING').length} Screening
            </span>
            <span className="text-[11px] text-slate-500 block">Vetting & assessment phase</span>
          </div>

          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Exit Clearances</span>
            <span className="text-2xl font-extrabold text-rose-400">
              {candidates.filter((c) => c.category === 'OFFBOARDING').length} Exiting
            </span>
            <span className="text-[11px] text-slate-500 block">Staff offboarding checklist</span>
          </div>

          <div className="p-5 bg-slate-900 rounded-2xl border border-slate-800 space-y-1">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Isolation Protection</span>
            <span className="text-2xl font-extrabold text-emerald-400">Active</span>
            <span className="text-[11px] text-slate-500 block">Draft hires hidden from Directory</span>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 bg-slate-900 border border-slate-800 p-4 rounded-3xl shadow-lg">
          <div className="flex items-center gap-2 overflow-x-auto">
            <button
              onClick={() => setCategoryFilter('ALL')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                categoryFilter === 'ALL' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              All Pipeline ({candidates.length})
            </button>
            <button
              onClick={() => setCategoryFilter('ONBOARDING')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                categoryFilter === 'ONBOARDING' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              🚀 Onboarding ({candidates.filter((c) => c.category === 'ONBOARDING').length})
            </button>
            <button
              onClick={() => setCategoryFilter('OFFBOARDING')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                categoryFilter === 'OFFBOARDING' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              🚪 Offboarding Exits ({candidates.filter((c) => c.category === 'OFFBOARDING').length})
            </button>
            <button
              onClick={() => setCategoryFilter('INTERVIEWING')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                categoryFilter === 'INTERVIEWING' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              🎯 Interview Vetting ({candidates.filter((c) => c.category === 'INTERVIEWING').length})
            </button>
            <button
              onClick={() => setCategoryFilter('HISTORY')}
              className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all ${
                categoryFilter === 'HISTORY' ? 'bg-purple-600 text-white shadow-md' : 'text-purple-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              📜 Completed History ({historyRecords.length})
            </button>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="absolute left-3.5 top-2.5 h-4 w-4 text-slate-400" />
            <Input
              placeholder="Search candidate by name, email, ID..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-slate-950 border-slate-800 text-xs text-white pl-10 h-9 rounded-xl w-full"
            />
          </div>
        </div>

        {/* Pipeline Candidate Cards Grid / History Log */}
        {categoryFilter === 'HISTORY' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {historyRecords.length === 0 ? (
              <div className="col-span-full p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-400 text-xs font-mono">
                No past candidate lifecycle records in history log yet.
              </div>
            ) : (
              historyRecords.map((record) => (
                <div
                  key={record.id}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-5 space-y-3 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      {getCategoryBadge(record.category)}
                      {record.outcome === 'PROMOTED_STAFF' && (
                        <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/30">
                          🎉 Active Staff
                        </Badge>
                      )}
                      {record.outcome === 'HIRED_TO_ONBOARDING' && (
                        <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
                          ✨ Hired & Onboarding
                        </Badge>
                      )}
                      {record.outcome === 'DEACTIVATED_STAFF' && (
                        <Badge className="bg-rose-500/20 text-rose-300 border-rose-500/30">
                          🚪 Deactivated
                        </Badge>
                      )}
                      {record.outcome === 'REJECTED_CANDIDATE' && (
                        <Badge className="bg-slate-800 text-slate-400 border-slate-700">
                          ❌ Rejected
                        </Badge>
                      )}
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {record.firstName} {record.lastName}
                      </h3>
                      <p className="text-xs text-indigo-300 font-medium">{record.designationTitle || record.departmentName || 'Candidate'}</p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">{record.email}</p>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1 text-[11px]">
                      <div className="flex justify-between text-slate-400">
                        <span>Workflow:</span>
                        <span className="font-bold text-slate-200 truncate max-w-[150px]">{record.assignedTemplateTitle || 'Checklist'}</span>
                      </div>
                      <div className="flex justify-between text-slate-400">
                        <span>Timestamp:</span>
                        <span className="font-mono text-slate-400">{record.completedAt}</span>
                      </div>
                    </div>
                  </div>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setViewingHistoryRecord(record)}
                    className="border-slate-800 text-purple-300 hover:bg-purple-950/30 text-xs font-bold rounded-xl gap-1.5 w-full mt-2"
                  >
                    <ListTodo className="h-3.5 w-3.5" /> View Completed Record
                  </Button>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCandidates.length === 0 ? (
            <div className="col-span-full p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-400 text-xs font-mono">
              No candidates in pipeline matching the selected criteria.
            </div>
          ) : (
            filteredCandidates.map((cand) => {
              const { percent, completedCount, totalCount, isAllRequiredMet } = getCandidateProgress(cand);
              const assignedTpl = templates.find((t) => t.id === cand.assignedTemplateId) || DEFAULT_CHECKLIST_TEMPLATES[0];

              return (
                <div
                  key={cand.id}
                  className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl flex flex-col justify-between hover:border-slate-700 transition-all"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      {getCategoryBadge(cand.category)}
                      <span className="text-[10px] font-mono text-indigo-300 font-bold bg-indigo-500/10 px-2 py-0.5 rounded-full border border-indigo-500/30">
                        {cand.candidateId}
                      </span>
                    </div>

                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {cand.firstName} {cand.lastName}
                      </h3>
                      <p className="text-xs text-indigo-300 font-medium">{cand.designationTitle || 'Candidate Hire'}</p>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">{cand.email}</p>
                    </div>

                    <div className="p-3 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-400 font-semibold truncate max-w-[180px]">
                          {assignedTpl?.title || 'Checklist Workflow'}
                        </span>
                        <span className="font-mono font-bold text-emerald-400">
                          {percent}% ({completedCount}/{totalCount})
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-300 rounded-full ${
                            percent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setExecutingCandidate(cand)}
                      className="border-slate-800 text-indigo-300 hover:bg-slate-800 text-xs font-bold rounded-xl gap-1.5 flex-1"
                    >
                      <CheckSquare className="h-3.5 w-3.5" /> Execute Checklist
                    </Button>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleRejectCandidate(cand)}
                      className="border-rose-900/40 text-rose-400 hover:bg-rose-950/40 text-xs font-bold rounded-xl gap-1 shrink-0"
                    >
                      <UserX className="h-3.5 w-3.5" /> Reject
                    </Button>

                    {cand.category === 'INTERVIEWING' && isAllRequiredMet && (
                      <Button
                        size="sm"
                        onClick={() => handleHireInterviewCandidate(cand)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-1 shrink-0 shadow-lg cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Hire
                      </Button>
                    )}

                    {cand.category === 'ONBOARDING' && isAllRequiredMet && (
                      <Button
                        size="sm"
                        onClick={() => handlePromoteToActiveEmployee(cand)}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl gap-1 shrink-0 shadow-lg cursor-pointer"
                      >
                        <UserCheck className="h-3.5 w-3.5" /> Promote
                      </Button>
                    )}

                    {cand.category === 'OFFBOARDING' && isAllRequiredMet && (
                      <Button
                        size="sm"
                        onClick={() => handleDeactivateExitingEmployee(cand)}
                        className="bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold rounded-xl gap-1 shrink-0 shadow-lg cursor-pointer"
                      >
                        <UserX className="h-3.5 w-3.5" /> Deactivate
                      </Button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
        )}

        {/* Add Candidate Modal */}
        {isAddCandidateOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-lg space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <UserPlus className="h-5 w-5 text-indigo-400" />
                  Add Candidate / Hire to Pipeline
                </h3>
                <button onClick={() => setIsAddCandidateOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateCandidate} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Target Category Workflow</label>
                  <select
                    value={newCategory}
                    onChange={(e) => handleCategoryChangeInModal(e.target.value as WorkflowCategory)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold"
                  >
                    <option value="ONBOARDING">🚀 Onboarding Employee (Will require promotion to Directory)</option>
                    <option value="OFFBOARDING">🚪 Exiting Staff Offboarding</option>
                    <option value="INTERVIEWING">🎯 Candidate Vetting & Interview</option>
                  </select>
                </div>

                {newCategory === 'OFFBOARDING' && (
                  <div className="p-3 bg-rose-950/20 border border-rose-500/30 rounded-2xl space-y-1.5 animate-in fade-in duration-150">
                    <label className="block font-bold text-rose-300 text-xs flex items-center justify-between">
                      <span>Select Exiting Employee</span>
                      <span className="text-[10px] font-normal text-rose-400">Auto-fills employee details</span>
                    </label>
                    <select
                      value={selectedEmployeeId}
                      onChange={(e) => handleSelectExitingEmployee(e.target.value)}
                      className="w-full h-10 rounded-xl bg-slate-950 border border-rose-500/40 text-white text-xs px-3 font-bold cursor-pointer"
                    >
                      <option value="">-- Choose Existing Employee to Offboard --</option>
                      {existingEmployees.map((emp) => (
                        <option key={emp.id} value={emp.id}>
                          {emp.firstName} {emp.lastName} ({emp.email}) - {emp.employeeId || 'Staff'}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">First Name</label>
                    <Input
                      value={newFirstName}
                      onChange={(e) => setNewFirstName(e.target.value)}
                      placeholder="e.g. Jordan"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Last Name</label>
                    <Input
                      value={newLastName}
                      onChange={(e) => setNewLastName(e.target.value)}
                      placeholder="e.g. Vance"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Email Address</label>
                    <Input
                      type="email"
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="candidate@company.com"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                      required
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-300 mb-1">Phone Number</label>
                    <Input
                      value={newPhone}
                      onChange={(e) => setNewPhone(e.target.value)}
                      placeholder="+1 (555) 000-2233"
                      className="bg-slate-950 border-slate-800 text-white text-xs"
                    />
                  </div>
                </div>

                {newCategory !== 'OFFBOARDING' && (
                  <div>
                    <label className="block font-bold text-slate-300 mb-1 flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <Lock className="h-3.5 w-3.5 text-indigo-400" />
                        Account Login Password
                      </span>
                      <span className="text-[10px] text-indigo-400 font-normal">Initial portal password for new hire</span>
                    </label>
                    <div className="relative">
                      <Input
                        type={showPassword ? 'text' : 'password'}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter initial portal password (e.g. Pass@123)"
                        className="bg-slate-950 border-slate-800 text-white text-xs pr-9"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                      >
                        {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </button>
                    </div>
                  </div>
                )}

                {newCategory !== 'OFFBOARDING' && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">Department</label>
                      <select
                        value={newDepartmentId}
                        onChange={(e) => setNewDepartmentId(e.target.value)}
                        className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium"
                      >
                        <option value="">Select Department</option>
                        {departments.map((d) => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-bold text-slate-300 mb-1">Designation Title</label>
                      <select
                        value={newDesignationId}
                        onChange={(e) => setNewDesignationId(e.target.value)}
                        className="w-full h-9 rounded-xl bg-slate-950 border border-slate-800 text-white text-xs px-3 font-medium"
                      >
                        <option value="">Select Designation</option>
                        {designations.map((d) => (
                          <option key={d.id} value={d.id}>{d.title}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Assigned Checklist & Requirements Template</label>
                  <select
                    value={selectedTemplateId}
                    onChange={(e) => setSelectedTemplateId(e.target.value)}
                    className="w-full h-10 rounded-xl bg-slate-950 border border-indigo-500/40 text-white text-xs px-3 font-bold"
                  >
                    {templates
                      .filter((t) => t.category === newCategory)
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.fields.length} Requirements)
                        </option>
                      ))}
                  </select>
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsAddCandidateOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 px-5">
                    <UserPlus className="h-4 w-4" /> Add Candidate
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Interactive Candidate Checklist Execution Modal */}
        {executingCandidate && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 w-full max-w-xl space-y-3.5 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              {(() => {
                const cand = executingCandidate;
                const tpl = templates.find((t) => t.id === cand.assignedTemplateId) || DEFAULT_CHECKLIST_TEMPLATES[0];
                const { percent, completedCount, totalCount, isAllRequiredMet } = getCandidateProgress(cand);

                return (
                  <>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          {getCategoryBadge(cand.category)}
                          <span className="text-[11px] font-mono text-indigo-300 font-bold">{cand.candidateId}</span>
                        </div>
                        <h3 className="text-base font-bold text-white leading-tight">
                          {cand.firstName} {cand.lastName}
                        </h3>
                        <p className="text-[11px] text-slate-400">{tpl?.title || 'Workflow Requirements Checklist'}</p>
                      </div>

                      <button onClick={() => setExecutingCandidate(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Progress Banner */}
                    <div className="p-2.5 bg-slate-950/80 rounded-xl border border-slate-800/80 space-y-1.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-white flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Completion Progress
                        </span>
                        <span className="font-mono font-bold text-emerald-400">
                          {percent}% ({completedCount}/{totalCount} Done)
                        </span>
                      </div>
                      <div className="w-full bg-slate-900 h-1.5 rounded-full overflow-hidden border border-slate-800">
                        <div
                          className={`h-full transition-all duration-300 rounded-full ${
                            percent === 100 ? 'bg-emerald-500' : 'bg-indigo-500'
                          }`}
                          style={{ width: `${percent}%` }}
                        />
                      </div>
                    </div>

                    {/* Compact Interactive Requirements List */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        <span>Checklist Requirements ({tpl?.fields.length || 0})</span>
                      </div>

                      <div className="space-y-2">
                        {tpl?.fields.map((field, idx) => {
                          const existingVal = cand.checklistValues.find((v) => v.fieldId === field.id);
                          const isDone =
                            (field.type === 'CHECKBOX' && existingVal?.completed) ||
                            (field.type !== 'CHECKBOX' && existingVal?.value && existingVal.value.trim().length > 0) ||
                            (field.type === 'FILE_UPLOAD' && (existingVal?.fileName || existingVal?.value));

                          return (
                            <div
                              key={field.id}
                              className={`p-2.5 px-3 rounded-xl border transition-all space-y-1.5 ${
                                isDone
                                  ? 'bg-emerald-950/10 border-emerald-500/30'
                                  : 'bg-slate-950/60 border-slate-800/80'
                              }`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="w-5 h-5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-mono font-bold text-slate-400 flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <span className="text-xs font-bold text-white truncate">{field.label}</span>
                                  {field.required && (
                                    <span className="text-[9px] text-rose-400 font-bold bg-rose-500/10 px-1 py-0.2 rounded border border-rose-500/20 shrink-0">
                                      Req
                                    </span>
                                  )}
                                </div>

                                {isDone ? (
                                  <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-300 bg-emerald-500/20 px-1.5 py-0.5 rounded-full border border-emerald-500/30 shrink-0">
                                    <CheckCircle2 className="h-3 w-3" /> Done
                                  </span>
                                ) : (
                                  <span className="text-[9px] font-bold text-slate-500 bg-slate-800 px-1.5 py-0.5 rounded-full shrink-0">
                                    Pending
                                  </span>
                                )}
                              </div>

                              {field.description && (
                                <p className="text-[10px] text-slate-400 pl-7">{field.description}</p>
                              )}

                              {/* Compact controls */}
                              <div className="pl-7 pt-0.5">
                                {field.type === 'CHECKBOX' && (
                                  <label className="inline-flex items-center gap-2 text-[11px] text-slate-200 cursor-pointer bg-slate-900 px-2.5 py-1 rounded-lg border border-slate-800 hover:border-indigo-500">
                                    <input
                                      type="checkbox"
                                      checked={!!existingVal?.completed}
                                      onChange={(e) =>
                                        handleToggleChecklistItem(cand.id, field.id, { completed: e.target.checked })
                                      }
                                      className="rounded bg-slate-950 border-slate-700 text-emerald-500 focus:ring-0"
                                    />
                                    <span className="font-semibold">Mark completed</span>
                                  </label>
                                )}

                                {field.type === 'TEXT' && (
                                  <Input
                                    placeholder="Type details..."
                                    value={existingVal?.value || ''}
                                    onChange={(e) =>
                                      handleToggleChecklistItem(cand.id, field.id, {
                                        value: e.target.value,
                                        completed: e.target.value.trim().length > 0,
                                      })
                                    }
                                    className="bg-slate-900 border-slate-800 text-xs text-white h-8 rounded-lg max-w-sm"
                                  />
                                )}

                                {field.type === 'FILE_UPLOAD' && (
                                  <div className="flex items-center gap-2">
                                    <label className="bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold px-2.5 py-1 rounded-lg cursor-pointer inline-flex items-center gap-1.5">
                                      <UploadCloud className="h-3 w-3" /> Upload PDF/PNG
                                      <input
                                        type="file"
                                        className="hidden"
                                        onChange={(e) => {
                                          const file = e.target.files?.[0];
                                          if (file) {
                                            handleToggleChecklistItem(cand.id, field.id, {
                                              completed: true,
                                              fileName: file.name,
                                              value: file.name,
                                            });
                                            addToast({ type: 'success', title: 'File Attached', message: `Uploaded "${file.name}".` });
                                          }
                                        }}
                                      />
                                    </label>
                                    {existingVal?.fileName && (
                                      <span className="text-[11px] text-emerald-400 font-mono flex items-center gap-1 truncate max-w-[200px]">
                                        <FileText className="h-3 w-3 shrink-0" /> {existingVal.fileName}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {field.type === 'DATE' && (
                                  <Input
                                    type="date"
                                    value={existingVal?.value || ''}
                                    onChange={(e) =>
                                      handleToggleChecklistItem(cand.id, field.id, {
                                        value: e.target.value,
                                        completed: Boolean(e.target.value),
                                      })
                                    }
                                    className="bg-slate-900 border-slate-800 text-xs text-white h-8 rounded-lg max-w-xs font-mono"
                                  />
                                )}

                                {field.type === 'SELECT' && (
                                  <select
                                    value={existingVal?.value || ''}
                                    onChange={(e) =>
                                      handleToggleChecklistItem(cand.id, field.id, {
                                        value: e.target.value,
                                        completed: Boolean(e.target.value),
                                      })
                                    }
                                    className="bg-slate-900 border border-slate-800 text-xs text-white rounded-lg px-2.5 py-1 max-w-xs font-medium h-8"
                                  >
                                    <option value="">Select option...</option>
                                    {field.options?.map((opt, i) => (
                                      <option key={i} value={opt}>{opt}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="pt-3 flex flex-wrap justify-between items-center gap-2 border-t border-slate-800">
                      <Button variant="outline" onClick={() => setExecutingCandidate(null)} className="border-slate-800 text-xs h-8">
                        Close
                      </Button>

                      <div className="flex flex-wrap items-center gap-2">
                        {/* Reject button always visible */}
                        <Button
                          variant="outline"
                          onClick={() => handleRejectCandidate(cand)}
                          className="border-rose-900/60 text-rose-400 hover:bg-rose-950/40 text-xs font-bold rounded-lg gap-1.5 h-8 cursor-pointer"
                        >
                          <UserX className="h-3.5 w-3.5" /> Reject
                        </Button>

                        {/* INTERVIEWING workflow: Hire button when completed */}
                        {cand.category === 'INTERVIEWING' && (
                          <Button
                            disabled={!isAllRequiredMet}
                            onClick={() => handleHireInterviewCandidate(cand)}
                            className={`text-xs font-bold gap-1.5 px-4 h-8 rounded-lg ${
                              isAllRequiredMet
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-950/40 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <UserCheck className="h-3.5 w-3.5" /> Hire Candidate
                          </Button>
                        )}

                        {/* ONBOARDING workflow: Promote button when completed */}
                        {cand.category === 'ONBOARDING' && (
                          <Button
                            disabled={!isAllRequiredMet}
                            onClick={() => handlePromoteToActiveEmployee(cand)}
                            className={`text-xs font-bold gap-1.5 px-4 h-8 rounded-lg ${
                              isAllRequiredMet
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-950/40 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <UserCheck className="h-3.5 w-3.5" /> Promote to Staff Directory
                          </Button>
                        )}

                        {/* OFFBOARDING workflow: Deactivate button when completed */}
                        {cand.category === 'OFFBOARDING' && (
                          <Button
                            disabled={!isAllRequiredMet}
                            onClick={() => handleDeactivateExitingEmployee(cand)}
                            className={`text-xs font-bold gap-1.5 px-4 h-8 rounded-lg ${
                              isAllRequiredMet
                                ? 'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-950/40 cursor-pointer'
                                : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            <UserX className="h-3.5 w-3.5" /> Deactivate Account
                          </Button>
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Read-Only History Record Modal */}
        {viewingHistoryRecord && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 sm:p-5 w-full max-w-xl space-y-3.5 shadow-2xl animate-in zoom-in-95 duration-150 max-h-[92vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2.5">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    {getCategoryBadge(viewingHistoryRecord.category)}
                    <span className="text-[11px] font-mono text-purple-300 font-bold">HISTORICAL LOG RECORD</span>
                  </div>
                  <h3 className="text-base font-bold text-white">
                    {viewingHistoryRecord.firstName} {viewingHistoryRecord.lastName}
                  </h3>
                  <p className="text-[11px] text-slate-400">{viewingHistoryRecord.email} • {viewingHistoryRecord.completedAt}</p>
                </div>

                <button onClick={() => setViewingHistoryRecord(null)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Archived Requirement Checklist Items</h4>
                <div className="space-y-1.5">
                  {viewingHistoryRecord.checklistValues.map((val, idx) => (
                    <div key={idx} className="p-2.5 px-3 rounded-xl bg-slate-950/80 border border-slate-800 text-xs flex items-center justify-between">
                      <span className="text-slate-300 font-medium">Item #{idx + 1} {val.fileName ? `(${val.fileName})` : val.value ? `: ${val.value}` : ''}</span>
                      {val.completed ? (
                        <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Verified
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-500">Unfilled</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end">
                <Button variant="outline" onClick={() => setViewingHistoryRecord(null)} className="border-slate-800 text-xs h-8">
                  Close History View
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
          <p>Loading Onboarding & Recruitment Pipeline...</p>
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
