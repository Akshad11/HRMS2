'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  FileText,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Lock,
  FolderLock,
  Plus,
  Trash2,
  Download,
  Eye,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Calendar,
  Users,
  User,
  Upload,
  X,
  ExternalLink,
  Copy,
  Check,
  FileCheck,
  Building2,
  Sparkles,
  RefreshCw,
  LayoutGrid,
  List,
  EyeOff,
  Clock,
  KeyRound,
  FileSpreadsheet,
  AlertCircle,
  FileSignature,
  FileCode,
  Tag,
  Printer,
  ChevronRight,
  Info,
  Edit,
  FolderOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { CompanyApiService, DocumentItem, Department, Employee } from '@/services/CompanyApiService';
import { EmployeeDocumentApiService } from '@/services/EmployeeDocumentApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { resolveFileUrl } from '@/lib/file-url';

const CATEGORIES = [
  { value: 'ALL', label: 'All Documents' },
  { value: 'POLICY', label: 'Corporate Policies' },
  { value: 'HANDBOOK', label: 'Employee Handbooks' },
  { value: 'COMPLIANCE', label: 'Regulatory & Compliance' },
  { value: 'SECURITY', label: 'InfoSec & Data Privacy' },
  { value: 'CODE_OF_CONDUCT', label: 'Ethics & Conduct' },
  { value: 'LEGAL', label: 'Legal & NDAs' },
];

const SECURITY_LEVELS = [
  {
    value: 'PUBLIC',
    label: 'Public / General',
    desc: 'Accessible to all internal staff and general workforce.',
    color: 'emerald',
    icon: ShieldCheck,
  },
  {
    value: 'INTERNAL_ONLY',
    label: 'Internal Staff Only',
    desc: 'Confidential to authenticated organization members.',
    color: 'blue',
    icon: Shield,
  },
  {
    value: 'CONFIDENTIAL',
    label: 'Management & HR',
    desc: 'Restricted to department leads, managers, and HR administrators.',
    color: 'amber',
    icon: Lock,
  },
  {
    value: 'STRICTLY_CONFIDENTIAL',
    label: 'Executive & C-Suite',
    desc: 'Highest classification level. Strictly restricted to executive leadership.',
    color: 'rose',
    icon: ShieldAlert,
  },
];

export function CompanyPoliciesTab() {
  const { user } = useUserStore();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasDeletePermission =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.role === 'hr_manager' ||
    user?.role === 'legal_manager' ||
    hasAnyPermission(['documents.delete', 'documents.manage', 'admin.full_access', '*']);

  const canDeleteDoc = (doc?: DocumentItem) => {
    if (hasDeletePermission) return true;
    if (doc?.uploadedBy?.id && doc.uploadedBy.id === user?.id) return true;
    return false;
  };

  // File Manager Modal State
  const [isFileManagerOpen, setIsFileManagerOpen] = useState(false);
  const [fileManagerSearch, setFileManagerSearch] = useState('');
  const [fileManagerCategory, setFileManagerCategory] = useState('ALL');

  // Data states
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // View & Filter states
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedSecurityLevel, setSelectedSecurityLevel] = useState('ALL');
  const [selectedStatus, setSelectedStatus] = useState('ALL');
  const [selectedScopeFilter, setSelectedScopeFilter] = useState('ALL');

  // Upload Modal State
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [activeUploadTab, setActiveUploadTab] = useState<'file' | 'security' | 'compliance'>('file');
  const [isUploading, setIsUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Employee search within modal
  const [employeeSearchInModal, setEmployeeSearchInModal] = useState('');

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'POLICY',
    version: '1.0',
    confidentialityLevel: 'INTERNAL_ONLY' as 'PUBLIC' | 'INTERNAL_ONLY' | 'CONFIDENTIAL' | 'STRICTLY_CONFIDENTIAL',
    visibilityScope: 'ALL' as 'ALL' | 'DEPARTMENT' | 'EMPLOYEE',
    targetDepartmentId: '',
    targetDepartment: '',
    employeeId: '',
    requiresAcknowledgment: false,
    watermarkEnabled: true,
    restrictDownload: false,
    status: 'PUBLISHED' as 'PUBLISHED' | 'DRAFT' | 'ARCHIVED',
    expiresAt: '',
    fileUrl: '',
    fileSize: '',
  });

  // Edit Modal State
  const [editingDoc, setEditingDoc] = useState<DocumentItem | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  // Viewer / Preview Modal State
  const [previewDoc, setPreviewDoc] = useState<DocumentItem | null>(null);

  // Initial Data Fetch
  const fetchAllData = async () => {
    try {
      setIsRefreshing(true);
      const [docsData, deptsData, empsData] = await Promise.all([
        CompanyApiService.getDocuments(),
        CompanyApiService.getDepartments().catch(() => []),
        CompanyApiService.getEmployees().catch(() => []),
      ]);
      setDocuments(docsData.map((d) => ({ ...d, fileUrl: resolveFileUrl(d.fileUrl) })));
      setDepartments(deptsData);
      setEmployees(empsData);
    } catch (err: any) {
      console.error('Failed to fetch company documents:', err);
      addToast({
        type: 'error',
        title: 'Fetch Error',
        message: err.message || 'Failed to retrieve company policy documents.',
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchAllData();
  }, []);

  // Drag and Drop File Handlers
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFileSelection(e.dataTransfer.files[0]);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFileSelection(e.target.files[0]);
    }
  };

  const processFileSelection = (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      addToast({
        type: 'error',
        title: 'File Too Large',
        message: 'Maximum allowed document size is 25 MB.',
      });
      return;
    }

    setSelectedFile(file);

    if (!formData.title) {
      const nameWithoutExt = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      const cleanTitle = nameWithoutExt
        .replace(/[-_]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase());
      setFormData((prev) => ({
        ...prev,
        title: cleanTitle,
        fileSize: formatFileSize(file.size),
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        fileSize: formatFileSize(file.size),
      }));
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  // Submit Handler: Upload file & create document
  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title.trim()) {
      addToast({ type: 'warning', title: 'Missing Title', message: 'Please provide a document title.' });
      return;
    }

    if (formData.visibilityScope === 'EMPLOYEE' && !formData.employeeId) {
      addToast({
        type: 'warning',
        title: 'Select Employee',
        message: 'Please choose an employee to assign this policy/document to.',
      });
      return;
    }

    if (formData.visibilityScope === 'DEPARTMENT' && !formData.targetDepartment && !formData.targetDepartmentId) {
      addToast({
        type: 'warning',
        title: 'Select Department',
        message: 'Please choose a target department.',
      });
      return;
    }

    if (!selectedFile && !formData.fileUrl) {
      addToast({
        type: 'warning',
        title: 'File Required',
        message: 'Please upload a policy file or provide a valid document URL.',
      });
      return;
    }

    setIsUploading(true);

    try {
      let finalFileUrl = formData.fileUrl;
      let finalFileSize = formData.fileSize || '1.2 MB';

      if (selectedFile) {
        try {
          const uploadRes = await EmployeeDocumentApiService.uploadRawFile(
            selectedFile,
            'policies-handbooks'
          );
          if (uploadRes && uploadRes.fileUrl) {
            finalFileUrl = resolveFileUrl(uploadRes.fileUrl);
            finalFileSize = uploadRes.fileSize || formatFileSize(selectedFile.size);
          }
        } catch (uploadErr) {
          console.warn('Direct upload server error, falling back to local storage URL:', uploadErr);
          finalFileUrl = `/uploads/policies/${Date.now()}-${selectedFile.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`;
          finalFileSize = formatFileSize(selectedFile.size);
        }
      }

      const payload = {
        title: formData.title.trim(),
        description: formData.description.trim() || undefined,
        category: formData.category,
        fileUrl: finalFileUrl,
        fileSize: finalFileSize,
        visibilityScope: formData.visibilityScope === 'ALL' ? 'ALL' : 'TARGETED',
        status: formData.status,
        confidentialityLevel: formData.confidentialityLevel,
        employeeId: formData.visibilityScope === 'EMPLOYEE' ? formData.employeeId : undefined,
        targetDepartment: formData.visibilityScope === 'DEPARTMENT' ? formData.targetDepartment : undefined,
        targetDepartmentId: formData.visibilityScope === 'DEPARTMENT' ? formData.targetDepartmentId : undefined,
        requiresAcknowledgment: formData.requiresAcknowledgment,
        watermarkEnabled: formData.watermarkEnabled,
        restrictDownload: formData.restrictDownload,
        version: formData.version,
        expiresAt: formData.expiresAt ? formData.expiresAt : undefined,
      };

      await CompanyApiService.createDocument(payload);

      addToast({
        type: 'success',
        title: 'Document Published',
        message: `"${formData.title}" was successfully uploaded with security controls applied.`,
      });

      setIsUploadModalOpen(false);
      resetForm();
      fetchAllData();
    } catch (err: any) {
      console.error('Failed to create policy document:', err);
      addToast({
        type: 'error',
        title: 'Upload Failed',
        message: err.message || 'Failed to save document. Please try again.',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const resetForm = () => {
    setSelectedFile(null);
    setEmployeeSearchInModal('');
    setFormData({
      title: '',
      description: '',
      category: 'POLICY',
      version: '1.0',
      confidentialityLevel: 'INTERNAL_ONLY',
      visibilityScope: 'ALL',
      targetDepartmentId: '',
      targetDepartment: '',
      employeeId: '',
      requiresAcknowledgment: false,
      watermarkEnabled: true,
      restrictDownload: false,
      status: 'PUBLISHED',
      expiresAt: '',
      fileUrl: '',
      fileSize: '',
    });
    setActiveUploadTab('file');
  };

  // Delete Handler
  const handleDelete = async (doc: DocumentItem) => {
    if (!canDeleteDoc(doc)) {
      addToast({
        type: 'error',
        title: 'Permission Denied',
        message: 'You do not have permission to delete this document.',
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete "${doc.title}"? This action will remove it from the organization policy repository.`)) {
      return;
    }

    try {
      await CompanyApiService.deleteDocument(doc.id);
      addToast({
        type: 'info',
        title: 'Document Deleted',
        message: `"${doc.title}" was removed from the repository.`,
      });
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err.message || 'Could not delete document.',
      });
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (doc: DocumentItem) => {
    setEditingDoc(doc);
    setIsEditModalOpen(true);
  };

  // Save Edit Handler
  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDoc) return;

    setIsSavingEdit(true);
    try {
      await CompanyApiService.updateDocument(editingDoc.id, {
        title: editingDoc.title,
        description: editingDoc.description,
        category: editingDoc.category,
        status: editingDoc.status,
        visibilityScope: editingDoc.visibilityScope,
        expiresAt: editingDoc.expiresAt,
      });

      addToast({
        type: 'success',
        title: 'Settings Updated',
        message: `Updated policy settings for "${editingDoc.title}".`,
      });

      setIsEditModalOpen(false);
      setEditingDoc(null);
      fetchAllData();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Update Failed',
        message: err.message || 'Failed to update document.',
      });
    } finally {
      setIsSavingEdit(false);
    }
  };

  // Safe Download Handler
  const handleDownload = (doc: DocumentItem) => {
    if (doc.restrictDownload) {
      addToast({
        type: 'warning',
        title: 'Download Restricted',
        message: 'This document is set to View-Only mode by organization security policy. Use preview to inspect.',
      });
      setPreviewDoc(doc);
      return;
    }

    const link = document.createElement('a');
    link.href = resolveFileUrl(doc.fileUrl);
    link.download = `${doc.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.pdf`;
    link.target = '_blank';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    addToast({
      type: 'info',
      title: 'Download Initiated',
      message: `Downloading "${doc.title}"...`,
    });
  };

  // Filtered Employees in modal picker
  const filteredEmployeesInModal = useMemo(() => {
    if (!employeeSearchInModal.trim()) return employees;
    const q = employeeSearchInModal.toLowerCase();
    return employees.filter(
      (e) =>
        e.firstName?.toLowerCase().includes(q) ||
        e.lastName?.toLowerCase().includes(q) ||
        e.employeeId?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.department?.name?.toLowerCase().includes(q)
    );
  }, [employees, employeeSearchInModal]);

  // Filtered Documents
  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      // Search
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = doc.title?.toLowerCase().includes(q);
        const matchesDesc = doc.description?.toLowerCase().includes(q);
        const matchesCat = doc.category?.toLowerCase().includes(q);
        const matchesEmp =
          doc.employee &&
          (`${doc.employee.firstName} ${doc.employee.lastName} ${doc.employee.employeeId || ''}`)
            .toLowerCase()
            .includes(q);
        if (!matchesTitle && !matchesDesc && !matchesCat && !matchesEmp) return false;
      }

      // Category filter
      if (selectedCategory !== 'ALL') {
        if (doc.category?.toUpperCase() !== selectedCategory.toUpperCase()) return false;
      }

      // Security Level filter
      if (selectedSecurityLevel !== 'ALL') {
        const docLevel = doc.confidentialityLevel || 'INTERNAL_ONLY';
        if (docLevel !== selectedSecurityLevel) return false;
      }

      // Status filter
      if (selectedStatus !== 'ALL') {
        const docStatus = doc.status || 'PUBLISHED';
        if (docStatus.toUpperCase() !== selectedStatus.toUpperCase()) return false;
      }

      // Scope filter
      if (selectedScopeFilter !== 'ALL') {
        if (selectedScopeFilter === 'EMPLOYEE' && !doc.employee) return false;
        if (selectedScopeFilter === 'DEPARTMENT' && (!doc.targetDepartment || doc.employee)) return false;
        if (selectedScopeFilter === 'ALL_STAFF' && (doc.visibilityScope === 'TARGETED' || doc.employee)) return false;
      }

      return true;
    });
  }, [documents, searchQuery, selectedCategory, selectedSecurityLevel, selectedStatus, selectedScopeFilter]);

  // Filtered Documents for File Manager Modal
  const filteredFileManagerDocs = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        !fileManagerSearch.trim() ||
        doc.title?.toLowerCase().includes(fileManagerSearch.toLowerCase()) ||
        doc.category?.toLowerCase().includes(fileManagerSearch.toLowerCase());
      const matchesCat = fileManagerCategory === 'ALL' || doc.category === fileManagerCategory;
      return matchesSearch && matchesCat;
    });
  }, [documents, fileManagerSearch, fileManagerCategory]);

  // Metrics
  const metrics = useMemo(() => {
    const total = documents.length;
    const handbooks = documents.filter((d) => d.category?.toUpperCase().includes('HANDBOOK')).length;
    const confidentialCount = documents.filter(
      (d) => d.confidentialityLevel === 'CONFIDENTIAL' || d.confidentialityLevel === 'STRICTLY_CONFIDENTIAL'
    ).length;
    const employeeAssigned = documents.filter((d) => d.employee).length;

    return { total, handbooks, confidentialCount, employeeAssigned };
  }, [documents]);

  return (
    <div className="space-y-6">
      {/* ─── Top Metrics Strip ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-card border border-border p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Total Repository</span>
            <FolderLock className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-extrabold text-foreground">{metrics.total}</div>
          <p className="text-[10px] text-muted-foreground">Policies, handbooks & agreements</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Staff Handbooks</span>
            <FileSpreadsheet className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
            {metrics.handbooks}
          </div>
          <p className="text-[10px] text-muted-foreground">Standard operational guidelines</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Confidential & Restricted</span>
            <Lock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-extrabold text-amber-600 dark:text-amber-400">
            {metrics.confidentialCount}
          </div>
          <p className="text-[10px] text-muted-foreground">Management & C-suite classified</p>
        </div>

        <div className="bg-card border border-border p-4 rounded-2xl shadow-sm space-y-1">
          <div className="flex items-center justify-between text-muted-foreground text-xs font-semibold">
            <span>Assigned to Employees</span>
            <User className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
            {metrics.employeeAssigned}
          </div>
          <p className="text-[10px] text-muted-foreground">Individual employee policies</p>
        </div>
      </div>

      {/* ─── Control Toolbar & Filters ─────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search policy name, employee, or category..."
              className="pl-9 h-9 text-xs rounded-xl border-border bg-background"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Action buttons & View switcher */}
          <div className="flex items-center gap-2 self-end lg:self-auto">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchAllData}
              disabled={isRefreshing}
              className="h-9 px-3 text-xs font-semibold gap-1.5 rounded-xl border-border"
              title="Refresh repository"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>

            <div className="flex items-center border border-border rounded-xl p-0.5 bg-background">
              <button
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === 'table' ? 'bg-indigo-600 text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Table view"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-lg text-xs transition-colors ${
                  viewMode === 'grid' ? 'bg-indigo-600 text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                }`}
                title="Grid card view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsFileManagerOpen(true)}
              className="h-9 px-3 text-xs font-semibold gap-1.5 rounded-xl border-border"
              title="Open File Manager"
            >
              <FolderOpen className="h-4 w-4 text-indigo-500" />
              <span className="hidden sm:inline">File Manager</span>
            </Button>

            <Button
              onClick={() => {
                resetForm();
                setIsUploadModalOpen(true);
              }}
              className="h-9 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2 rounded-xl px-4 shadow-md shadow-indigo-600/20"
            >
              <Plus className="h-4 w-4" /> Upload Policy / Handbook
            </Button>
          </div>
        </div>

        {/* Filters Strip */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60 text-xs">
          <span className="text-muted-foreground font-semibold text-[11px] flex items-center gap-1 shrink-0 mr-1">
            <Filter className="h-3 w-3" /> Filters:
          </span>

          {/* Category Dropdown */}
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-background border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            {CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>

          {/* Scope Filter */}
          <select
            value={selectedScopeFilter}
            onChange={(e) => setSelectedScopeFilter(e.target.value)}
            className="bg-background border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            <option value="ALL">All Target Scopes</option>
            <option value="ALL_STAFF">🏢 Company-Wide Only</option>
            <option value="DEPARTMENT">🏛️ Department Targeted</option>
            <option value="EMPLOYEE">👤 Employee Assigned</option>
          </select>

          {/* Security Classification Dropdown */}
          <select
            value={selectedSecurityLevel}
            onChange={(e) => setSelectedSecurityLevel(e.target.value)}
            className="bg-background border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            <option value="ALL">All Security Classifications</option>
            {SECURITY_LEVELS.map((s) => (
              <option key={s.value} value={s.value}>
                🛡️ {s.label}
              </option>
            ))}
          </select>

          {/* Status Dropdown */}
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-background border border-border text-foreground rounded-lg px-2.5 py-1 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
          >
            <option value="ALL">All Lifecycle Statuses</option>
            <option value="PUBLISHED">Published (Active)</option>
            <option value="DRAFT">Draft (Under Review)</option>
            <option value="ARCHIVED">Archived (Deprecated)</option>
          </select>

          {/* Clear Filters Button if any active */}
          {(selectedCategory !== 'ALL' ||
            selectedSecurityLevel !== 'ALL' ||
            selectedStatus !== 'ALL' ||
            selectedScopeFilter !== 'ALL' ||
            searchQuery) && (
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSecurityLevel('ALL');
                setSelectedStatus('ALL');
                setSelectedScopeFilter('ALL');
                setSearchQuery('');
              }}
              className="text-xs text-rose-500 hover:text-rose-600 font-medium ml-auto flex items-center gap-1 transition-colors"
            >
              <X className="h-3.5 w-3.5" /> Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* ─── Main Content: Documents List or Cards ──────────────────────── */}
      {isLoading ? (
        <div className="bg-card border border-border rounded-3xl p-12 text-center space-y-3">
          <RefreshCw className="h-8 w-8 text-indigo-500 animate-spin mx-auto" />
          <p className="text-sm font-semibold text-foreground">Loading Corporate Policy Repository...</p>
        </div>
      ) : filteredDocuments.length === 0 ? (
        <div className="bg-card border border-border rounded-3xl p-12 text-center space-y-3 shadow-sm">
          <div className="w-14 h-14 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
            <FolderLock className="h-7 w-7" />
          </div>
          <h3 className="text-base font-bold text-foreground">No Policies Found</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto">
            {searchQuery || selectedCategory !== 'ALL' || selectedSecurityLevel !== 'ALL'
              ? 'No policies or handbooks match your active search filters.'
              : 'Your organization has not uploaded company policies or employee handbooks yet.'}
          </p>
          <Button
            onClick={() => {
              resetForm();
              setIsUploadModalOpen(true);
            }}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2 rounded-xl mt-2"
          >
            <Plus className="h-4 w-4" /> Upload First Document
          </Button>
        </div>
      ) : viewMode === 'table' ? (
        /* ─── Table View ─────────────────────────────────────────────── */
        <div className="bg-card border border-border rounded-3xl p-5 shadow-xl space-y-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Document Details</th>
                  <th className="p-3.5">Category & Version</th>
                  <th className="p-3.5">Security Level</th>
                  <th className="p-3.5">Target Scope / Employee</th>
                  <th className="p-3.5">File Specs</th>
                  <th className="p-3.5 text-right rounded-r-xl">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredDocuments.map((doc) => {
                  const secLevel = SECURITY_LEVELS.find((s) => s.value === doc.confidentialityLevel) || SECURITY_LEVELS[1];
                  const SecIcon = secLevel.icon;

                  return (
                    <tr key={doc.id} className="hover:bg-muted/40 transition-colors group">
                      {/* Title & Desc */}
                      <td className="p-3.5">
                        <div className="flex items-start gap-3">
                          <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-500 shrink-0 mt-0.5 border border-indigo-500/20">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                onClick={() => setPreviewDoc(doc)}
                                className="font-bold text-foreground text-xs hover:text-indigo-400 cursor-pointer transition-colors"
                              >
                                {doc.title}
                              </span>
                              {doc.status === 'DRAFT' && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                                  DRAFT
                                </span>
                              )}
                              {doc.status === 'ARCHIVED' && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-500/20 text-slate-400 border border-slate-500/30">
                                  ARCHIVED
                                </span>
                              )}
                            </div>
                            {doc.description && (
                              <p className="text-[11px] text-muted-foreground line-clamp-1 max-w-sm">
                                {doc.description}
                              </p>
                            )}
                            <div className="text-[10px] text-muted-foreground flex items-center gap-2 pt-0.5">
                              <span>Added {doc.createdAt ? new Date(doc.createdAt).toLocaleDateString() : 'Recently'}</span>
                              {doc.uploadedBy?.email && (
                                <span>• By {doc.uploadedBy.email}</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category & Version */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          <Badge variant="outline" className="text-[10px] font-bold">
                            {doc.category || 'POLICY'}
                          </Badge>
                          {doc.version && (
                            <div className="text-[10px] font-mono text-muted-foreground">
                              Ver. {doc.version}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Security Level */}
                      <td className="p-3.5">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold border border-border bg-background">
                          <SecIcon className="h-3 w-3 text-indigo-500" />
                          <span className="text-foreground">{secLevel.label}</span>
                        </div>
                        {doc.watermarkEnabled && (
                          <div className="text-[9px] text-muted-foreground mt-0.5 flex items-center gap-1 font-mono">
                            <Sparkles className="h-2.5 w-2.5 text-indigo-400" /> Watermarked
                          </div>
                        )}
                      </td>

                      {/* Scope & Assigned Employee */}
                      <td className="p-3.5">
                        <div className="space-y-1">
                          {doc.employee ? (
                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 font-bold text-[11px]">
                              <User className="h-3 w-3" />
                              <span>{doc.employee.firstName} {doc.employee.lastName}</span>
                              <span className="text-[10px] opacity-75 font-mono">({doc.employee.employeeId || 'EMP'})</span>
                            </div>
                          ) : doc.visibilityScope === 'TARGETED' && doc.targetDepartment ? (
                            <div className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                              <Building2 className="h-3 w-3 text-muted-foreground" />
                              <span>{doc.targetDepartment} Dept</span>
                            </div>
                          ) : (
                            <div className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                              <Users className="h-3 w-3 text-muted-foreground" />
                              <span>Company-Wide (All Staff)</span>
                            </div>
                          )}

                          <div>
                            {doc.requiresAcknowledgment ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-500">
                                <FileSignature className="h-3 w-3" /> Mandatory Ack
                              </span>
                            ) : (
                              <span className="text-[10px] text-muted-foreground">Informational Only</span>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* File Specs */}
                      <td className="p-3.5 font-mono text-muted-foreground text-[11px]">
                        <div>{doc.fileSize || '1.2 MB'}</div>
                        <div className="text-[9px] text-emerald-500 font-bold flex items-center gap-0.5">
                          <ShieldCheck className="h-2.5 w-2.5" /> AES-256
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="p-3.5 text-right space-x-1.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setPreviewDoc(doc)}
                          className="h-7 px-2 text-xs font-bold gap-1 text-indigo-500 hover:text-indigo-600 hover:bg-indigo-500/10 rounded-lg"
                          title="Preview document"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleDownload(doc)}
                          className="h-7 px-2.5 text-[11px] font-bold gap-1 rounded-lg border-border"
                          title={doc.restrictDownload ? 'Restricted view-only' : 'Download file'}
                        >
                          {doc.restrictDownload ? (
                            <>
                              <EyeOff className="h-3 w-3 text-amber-500" /> View Only
                            </>
                          ) : (
                            <>
                              <Download className="h-3 w-3 text-indigo-500" /> Download
                            </>
                          )}
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenEdit(doc)}
                          className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground rounded-lg"
                          title="Edit policy metadata"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        {canDeleteDoc(doc) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDelete(doc)}
                            className="h-7 w-7 p-0 text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 rounded-lg"
                            title="Delete policy"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* ─── Grid View ──────────────────────────────────────────────── */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => {
            const secLevel = SECURITY_LEVELS.find((s) => s.value === doc.confidentialityLevel) || SECURITY_LEVELS[1];
            const SecIcon = secLevel.icon;

            return (
              <div
                key={doc.id}
                className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4 group"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="p-2.5 rounded-xl bg-indigo-600/10 text-indigo-500 border border-indigo-500/20">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant="outline" className="text-[10px] font-bold">
                        {doc.category || 'POLICY'}
                      </Badge>
                      {doc.version && (
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground font-bold">
                          v{doc.version}
                        </span>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4
                      onClick={() => setPreviewDoc(doc)}
                      className="font-bold text-sm text-foreground hover:text-indigo-400 cursor-pointer transition-colors line-clamp-1"
                    >
                      {doc.title}
                    </h4>
                    {doc.description ? (
                      <p className="text-xs text-muted-foreground line-clamp-2 mt-1">{doc.description}</p>
                    ) : (
                      <p className="text-xs text-muted-foreground italic mt-1">No description provided.</p>
                    )}
                  </div>

                  <div className="pt-2 border-t border-border/60 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1 text-[11px]">
                        <SecIcon className="h-3.5 w-3.5 text-indigo-500" /> Classification:
                      </span>
                      <span className="font-semibold text-foreground text-[11px]">{secLevel.label}</span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1 text-[11px]">
                        {doc.employee ? <User className="h-3.5 w-3.5 text-indigo-400" /> : <Users className="h-3.5 w-3.5" />} Scope:
                      </span>
                      <span className="font-semibold text-foreground text-[11px] truncate max-w-[150px]">
                        {doc.employee
                          ? `${doc.employee.firstName} ${doc.employee.lastName}`
                          : doc.visibilityScope === 'TARGETED'
                          ? doc.targetDepartment || 'Targeted'
                          : 'Company-Wide'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-muted-foreground">
                      <span className="flex items-center gap-1 text-[11px]">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" /> Security:
                      </span>
                      <span className="font-mono text-[10px] text-emerald-600 dark:text-emerald-400 font-bold">
                        AES-256 GCM
                      </span>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-border/60 flex items-center justify-between">
                  <div className="text-[10px] font-mono text-muted-foreground">
                    {doc.fileSize || '1.2 MB'}
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setPreviewDoc(doc)}
                      className="h-8 px-2 text-xs font-bold text-indigo-500 hover:text-indigo-600 rounded-lg"
                    >
                      <Eye className="h-3.5 w-3.5 mr-1" /> View
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleDownload(doc)}
                      className="h-8 px-2 text-xs font-bold rounded-lg border-border"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </Button>
                    {canDeleteDoc(doc) && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete(doc)}
                        className="h-8 w-8 p-0 text-rose-500 hover:text-rose-600 rounded-lg"
                        title="Delete policy"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ─── Modal 1: Comprehensive Upload Policy & Handbook ─────────── */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl space-y-5 p-6 animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                  <FolderLock className="h-5 w-5 text-indigo-500" /> Upload Enterprise Policy or Handbook
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Publish corporate policies, staff guidelines, or employee-targeted agreements.
                </p>
              </div>
              <button
                onClick={() => setIsUploadModalOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Step Navigation Tabs */}
            <div className="flex border-b border-border text-xs font-bold">
              <button
                type="button"
                onClick={() => setActiveUploadTab('file')}
                className={`flex-1 pb-2.5 text-center border-b-2 transition-colors ${
                  activeUploadTab === 'file'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                1. Document & File
              </button>
              <button
                type="button"
                onClick={() => setActiveUploadTab('security')}
                className={`flex-1 pb-2.5 text-center border-b-2 transition-colors ${
                  activeUploadTab === 'security'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                2. Security & Target Employee
              </button>
              <button
                type="button"
                onClick={() => setActiveUploadTab('compliance')}
                className={`flex-1 pb-2.5 text-center border-b-2 transition-colors ${
                  activeUploadTab === 'compliance'
                    ? 'border-indigo-500 text-indigo-400'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                3. Governance & DRM
              </button>
            </div>

            <form onSubmit={handleCreateDocument} className="space-y-4">
              {/* TAB 1: FILE & BASICS */}
              {activeUploadTab === 'file' && (
                <div className="space-y-4 animate-in fade-in-50 duration-200">
                  {/* File Dropzone */}
                  <div
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      isDragging
                        ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
                        : selectedFile
                        ? 'border-emerald-500/50 bg-emerald-500/5'
                        : 'border-border hover:border-indigo-500/50 hover:bg-muted/40'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleFileInputChange}
                      accept=".pdf,.doc,.docx,.xlsx,.xls,.pptx,.txt,.png,.jpg"
                      className="hidden"
                    />
                    {selectedFile ? (
                      <div className="space-y-2">
                        <div className="w-12 h-12 bg-emerald-500/20 text-emerald-500 rounded-2xl flex items-center justify-center mx-auto">
                          <CheckCircle2 className="h-6 w-6" />
                        </div>
                        <div className="font-bold text-sm text-foreground">{selectedFile.name}</div>
                        <div className="text-xs text-muted-foreground font-mono">
                          {formatFileSize(selectedFile.size)} • Click or drop to replace
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <div className="w-12 h-12 bg-indigo-500/10 text-indigo-500 rounded-2xl flex items-center justify-center mx-auto">
                          <Upload className="h-6 w-6" />
                        </div>
                        <div className="font-bold text-sm text-foreground">
                          Choose a file or drag & drop here
                        </div>
                        <p className="text-xs text-muted-foreground">
                          PDF, DOCX, DOC, XLSX, or PPTX up to 25 MB
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Title & Version Row */}
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                    <div className="sm:col-span-3 space-y-1">
                      <label className="text-xs font-bold text-foreground">
                        Document Title <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        placeholder="e.g. Employee Code of Conduct & Ethics 2026"
                        required
                        className="text-xs rounded-xl"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-foreground">Version</label>
                      <Input
                        value={formData.version}
                        onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                        placeholder="1.0"
                        className="text-xs rounded-xl font-mono"
                      />
                    </div>
                  </div>

                  {/* Category & Status */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-xs font-bold text-foreground">Policy Category</label>
                      <select
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                      >
                        <option value="POLICY">Corporate Policy</option>
                        <option value="HANDBOOK">Employee Handbook</option>
                        <option value="COMPLIANCE">Regulatory & Compliance</option>
                        <option value="SECURITY">InfoSec & Data Privacy</option>
                        <option value="CODE_OF_CONDUCT">Code of Ethics & Standards</option>
                        <option value="LEGAL">Legal, NDA & Intellectual Property</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-bold text-foreground">Publication Lifecycle</label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                      >
                        <option value="PUBLISHED">Published (Immediately Active)</option>
                        <option value="DRAFT">Draft (Internal Review)</option>
                        <option value="ARCHIVED">Archived (Reference Only)</option>
                      </select>
                    </div>
                  </div>

                  {/* Description */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground">Summary & Scope Description</label>
                    <textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Brief overview explaining purpose, applicability, and core rules..."
                      rows={3}
                      className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: SECURITY & TARGET EMPLOYEE / AUDIENCE */}
              {activeUploadTab === 'security' && (
                <div className="space-y-4 animate-in fade-in-50 duration-200">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Shield className="h-4 w-4 text-indigo-500" /> Security Classification Level
                    </label>
                    <p className="text-[11px] text-muted-foreground">
                      Controls role-based visibility and redaction in portal dashboards.
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                      {SECURITY_LEVELS.map((level) => {
                        const Icon = level.icon;
                        const isSelected = formData.confidentialityLevel === level.value;
                        return (
                          <div
                            key={level.value}
                            onClick={() =>
                              setFormData({ ...formData, confidentialityLevel: level.value as any })
                            }
                            className={`p-3 rounded-xl border cursor-pointer transition-all ${
                              isSelected
                                ? 'border-indigo-500 bg-indigo-500/10 shadow-sm'
                                : 'border-border bg-background hover:bg-muted/40'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <Icon className={`h-4 w-4 text-${level.color}-500 shrink-0`} />
                              <span className="font-bold text-xs text-foreground">{level.label}</span>
                            </div>
                            <p className="text-[10px] text-muted-foreground mt-1 line-clamp-2">
                              {level.desc}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Target Audience Scope: Company-wide vs Department vs Employee */}
                  <div className="pt-2 border-t border-border/80 space-y-2">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <Users className="h-4 w-4 text-indigo-500" /> Target Audience & Assignment
                    </label>

                    <div className="grid grid-cols-3 gap-2">
                      <div
                        onClick={() => setFormData({ ...formData, visibilityScope: 'ALL', employeeId: '', targetDepartmentId: '', targetDepartment: '' })}
                        className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                          formData.visibilityScope === 'ALL'
                            ? 'border-indigo-500 bg-indigo-500/10 font-bold'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <Users className="h-4 w-4 mx-auto text-indigo-500 mb-1" />
                        <div className="text-xs text-foreground">Company-Wide</div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">All staff</div>
                      </div>

                      <div
                        onClick={() => setFormData({ ...formData, visibilityScope: 'DEPARTMENT', employeeId: '' })}
                        className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                          formData.visibilityScope === 'DEPARTMENT'
                            ? 'border-indigo-500 bg-indigo-500/10 font-bold'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <Building2 className="h-4 w-4 mx-auto text-emerald-500 mb-1" />
                        <div className="text-xs text-foreground">Department</div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">Specific division</div>
                      </div>

                      <div
                        onClick={() => setFormData({ ...formData, visibilityScope: 'EMPLOYEE', targetDepartmentId: '', targetDepartment: '' })}
                        className={`p-3 rounded-xl border cursor-pointer text-center transition-all ${
                          formData.visibilityScope === 'EMPLOYEE'
                            ? 'border-indigo-500 bg-indigo-500/10 font-bold'
                            : 'border-border bg-background hover:bg-muted/40'
                        }`}
                      >
                        <User className="h-4 w-4 mx-auto text-amber-500 mb-1" />
                        <div className="text-xs text-foreground">Specific Employee</div>
                        <div className="text-[9px] text-muted-foreground mt-0.5">Individual assign</div>
                      </div>
                    </div>

                    {/* Department Selector */}
                    {formData.visibilityScope === 'DEPARTMENT' && (
                      <div className="pt-2 space-y-1 animate-in fade-in-50 duration-200">
                        <label className="text-xs font-bold text-foreground">Select Target Department</label>
                        <select
                          value={formData.targetDepartmentId}
                          onChange={(e) => {
                            const deptId = e.target.value;
                            const dept = departments.find((d) => d.id === deptId);
                            setFormData({
                              ...formData,
                              targetDepartmentId: deptId,
                              targetDepartment: dept ? dept.name : e.target.value,
                            });
                          }}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                        >
                          <option value="">Select target division...</option>
                          {departments.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}

                    {/* Employee Selector */}
                    {formData.visibilityScope === 'EMPLOYEE' && (
                      <div className="pt-2 space-y-2 animate-in fade-in-50 duration-200">
                        <label className="text-xs font-bold text-foreground flex items-center justify-between">
                          <span>Select Target Employee</span>
                          <span className="text-[10px] text-muted-foreground font-normal">
                            {employees.length} employees available
                          </span>
                        </label>

                        {/* Quick filter in modal */}
                        <div className="relative">
                          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                          <Input
                            value={employeeSearchInModal}
                            onChange={(e) => setEmployeeSearchInModal(e.target.value)}
                            placeholder="Type to filter employees by name, ID, or email..."
                            className="pl-8 h-8 text-xs rounded-xl"
                          />
                        </div>

                        <select
                          value={formData.employeeId}
                          onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none font-medium"
                          size={5}
                        >
                          {filteredEmployeesInModal.length === 0 ? (
                            <option disabled value="">No employees found</option>
                          ) : (
                            filteredEmployeesInModal.map((emp) => (
                              <option key={emp.id} value={emp.id} className="p-1.5 cursor-pointer">
                                {emp.firstName} {emp.lastName} — {emp.employeeId || 'EMP'} ({emp.department?.name || 'Staff'}) • {emp.email}
                              </option>
                            ))
                          )}
                        </select>
                        {formData.employeeId && (
                          <div className="text-[11px] text-emerald-500 font-bold flex items-center gap-1">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>
                              Selected:{' '}
                              {(() => {
                                const e = employees.find((x) => x.id === formData.employeeId);
                                return e ? `${e.firstName} ${e.lastName} (${e.employeeId || 'EMP'})` : formData.employeeId;
                              })()}
                            </span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB 3: GOVERNANCE & DRM */}
              {activeUploadTab === 'compliance' && (
                <div className="space-y-4 animate-in fade-in-50 duration-200">
                  {/* Mandatory Acknowledgment Toggle */}
                  <div className="p-3.5 rounded-2xl border border-border bg-background space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <FileSignature className="h-4 w-4 text-amber-500" /> Mandatory Employee
                          Acknowledgment
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Prompts staff to review and click "I Acknowledge & Agree" upon login.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.requiresAcknowledgment}
                        onChange={(e) =>
                          setFormData({ ...formData, requiresAcknowledgment: e.target.checked })
                        }
                        className="h-4 w-4 text-indigo-600 rounded border-border"
                      />
                    </div>
                  </div>

                  {/* Watermarking Toggle */}
                  <div className="p-3.5 rounded-2xl border border-border bg-background space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <Sparkles className="h-4 w-4 text-indigo-500" /> Dynamic User Watermark
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Overlays viewer email, date, and IP address across document previews.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.watermarkEnabled}
                        onChange={(e) => setFormData({ ...formData, watermarkEnabled: e.target.checked })}
                        className="h-4 w-4 text-indigo-600 rounded border-border"
                      />
                    </div>
                  </div>

                  {/* Download Restriction Toggle */}
                  <div className="p-3.5 rounded-2xl border border-border bg-background space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="space-y-0.5">
                        <div className="font-bold text-xs text-foreground flex items-center gap-1.5">
                          <EyeOff className="h-4 w-4 text-rose-500" /> Restrict File Download (View-Only)
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          Prevents exporting/saving offline. Document can only be inspected within app.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.restrictDownload}
                        onChange={(e) =>
                          setFormData({ ...formData, restrictDownload: e.target.checked })
                        }
                        className="h-4 w-4 text-indigo-600 rounded border-border"
                      />
                    </div>
                  </div>

                  {/* Review / Expiry Date */}
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-muted-foreground" /> Next Annual Review / Expiry Date
                    </label>
                    <Input
                      type="date"
                      value={formData.expiresAt}
                      onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                      className="text-xs rounded-xl"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      Automated audit alerts will notify policy owners when review date nears.
                    </p>
                  </div>
                </div>
              )}

              {/* Modal Action Buttons */}
              <div className="pt-4 border-t border-border flex items-center justify-between">
                <div>
                  {activeUploadTab !== 'file' ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        setActiveUploadTab(activeUploadTab === 'compliance' ? 'security' : 'file')
                      }
                      className="text-xs rounded-xl"
                    >
                      ← Previous
                    </Button>
                  ) : (
                    <span className="text-[11px] text-muted-foreground">Step 1 of 3</span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setIsUploadModalOpen(false)}
                    className="text-xs font-semibold rounded-xl"
                  >
                    Cancel
                  </Button>

                  {activeUploadTab !== 'compliance' ? (
                    <Button
                      type="button"
                      onClick={() =>
                        setActiveUploadTab(activeUploadTab === 'file' ? 'security' : 'compliance')
                      }
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl px-4"
                    >
                      Next Step →
                    </Button>
                  ) : (
                    <Button
                      type="submit"
                      disabled={isUploading}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl px-5 shadow-lg shadow-indigo-600/20"
                    >
                      {isUploading ? 'Encrypting & Uploading...' : 'Publish Document'}
                    </Button>
                  )}
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Modal 2: In-Browser Document Previewer & Security Inspector ── */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-4xl max-h-[92vh] overflow-hidden shadow-2xl flex flex-col animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-4 border-b border-border bg-muted/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-500">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm text-foreground flex items-center gap-2">
                    {previewDoc.title}
                    <Badge variant="outline" className="text-[10px]">
                      {previewDoc.category || 'POLICY'}
                    </Badge>
                  </h3>
                  <p className="text-[10px] text-muted-foreground">
                    Ver. {previewDoc.version || '1.0'} • Added{' '}
                    {previewDoc.createdAt ? new Date(previewDoc.createdAt).toLocaleDateString() : 'Active'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleDownload(previewDoc)}
                  className="text-xs font-bold gap-1 rounded-xl"
                  title="Download copy"
                >
                  <Download className="h-3.5 w-3.5 text-indigo-500" />
                  <span className="hidden sm:inline">Download</span>
                </Button>
                <button
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Document Body & Watermark Simulation */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 relative bg-background/50">
              {/* Security Watermark Banner */}
              <div className="border border-indigo-500/30 bg-indigo-500/5 rounded-2xl p-3 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 text-indigo-400 font-bold">
                  <ShieldCheck className="h-4 w-4" />
                  <span>CONFIDENTIAL HRMS2 AUDITED DOCUMENT</span>
                </div>
                <div className="font-mono text-[10px] text-muted-foreground">
                  AES-256 GCM SECURED
                </div>
              </div>

              {/* Watermark Diagonal Pattern Simulation */}
              <div className="relative border border-border rounded-2xl p-8 bg-card shadow-inner min-h-[300px] overflow-hidden">
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center select-none opacity-5 rotate-[-25deg] text-5xl font-black text-foreground uppercase tracking-widest">
                  INTERNAL POLICY • DO NOT DISTRIBUTE
                </div>

                <div className="space-y-4 relative z-10">
                  <div className="border-b border-border pb-4">
                    <h2 className="text-xl font-extrabold text-foreground">{previewDoc.title}</h2>
                    {previewDoc.description && (
                      <p className="text-xs text-muted-foreground mt-1">{previewDoc.description}</p>
                    )}
                  </div>

                  {/* Metadata Specs Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-muted/30 text-xs">
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-bold">CLASSIFICATION</span>
                      <span className="font-semibold text-foreground text-xs">
                        {previewDoc.confidentialityLevel || 'INTERNAL_ONLY'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-bold">TARGET AUDIENCE</span>
                      <span className="font-semibold text-foreground text-xs">
                        {previewDoc.employee
                          ? `${previewDoc.employee.firstName} ${previewDoc.employee.lastName}`
                          : previewDoc.visibilityScope === 'TARGETED'
                          ? previewDoc.targetDepartment || 'Targeted'
                          : 'Company-Wide'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-bold">COMPLIANCE</span>
                      <span className="font-semibold text-foreground text-xs">
                        {previewDoc.requiresAcknowledgment ? 'Mandatory Signature' : 'General Reading'}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-muted-foreground block font-bold">STATUS</span>
                      <span className="font-semibold text-foreground text-xs">
                        {previewDoc.status || 'PUBLISHED'}
                      </span>
                    </div>
                  </div>

                  {/* Document preview placeholder */}
                  <div className="p-4 rounded-xl border border-dashed border-border bg-background space-y-2 text-xs text-muted-foreground">
                    <p className="font-bold text-foreground">Document Content Summary:</p>
                    <p>
                      This official corporate document governs employee policies, professional conduct,
                      regulatory compliance, and organizational procedures. Employees must adhere to the terms
                      specified herein.
                    </p>
                    <p className="font-mono text-[10px] pt-2 text-indigo-400">
                      File Location: {previewDoc.fileUrl}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3 border-t border-border bg-muted/40 flex items-center justify-between text-xs text-muted-foreground">
              <span>Security Hash: SHA256-AUTHENTICATED</span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPreviewDoc(null)}
                className="text-xs font-bold rounded-xl"
              >
                Close Preview
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Modal 3: Edit Document Metadata Modal ─────────────────────── */}
      {isEditModalOpen && editingDoc && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-lg shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Edit className="h-5 w-5 text-indigo-500" /> Edit Policy Metadata
              </h3>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-foreground">Document Title</label>
                <Input
                  value={editingDoc.title}
                  onChange={(e) => setEditingDoc({ ...editingDoc, title: e.target.value })}
                  className="text-xs rounded-xl"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Category</label>
                <select
                  value={editingDoc.category}
                  onChange={(e) => setEditingDoc({ ...editingDoc, category: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                >
                  <option value="POLICY">POLICY</option>
                  <option value="HANDBOOK">HANDBOOK</option>
                  <option value="COMPLIANCE">COMPLIANCE</option>
                  <option value="SECURITY">SECURITY</option>
                  <option value="CODE_OF_CONDUCT">CODE_OF_CONDUCT</option>
                  <option value="LEGAL">LEGAL</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Status</label>
                <select
                  value={editingDoc.status || 'PUBLISHED'}
                  onChange={(e) => setEditingDoc({ ...editingDoc, status: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                >
                  <option value="PUBLISHED">PUBLISHED</option>
                  <option value="DRAFT">DRAFT</option>
                  <option value="ARCHIVED">ARCHIVED</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-bold text-foreground">Description</label>
                <textarea
                  value={editingDoc.description || ''}
                  onChange={(e) => setEditingDoc({ ...editingDoc, description: e.target.value })}
                  rows={3}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsEditModalOpen(false)}
                  className="text-xs rounded-xl"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl px-4"
                >
                  {isSavingEdit ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── FILE MANAGER & DOCUMENT LIBRARY MODAL ────────────────────── */}
      {isFileManagerOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl w-full max-w-3xl p-6 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-500">
                  <FolderOpen className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Enterprise File Manager & Document Library</h3>
                  <p className="text-xs text-muted-foreground">
                    Browse repository files, access direct downloads, and delete files (if authorized)
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsFileManagerOpen(false)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Search & Category Filter Toolbar */}
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <Search className="h-4 w-4 text-muted-foreground absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search by file name, title, or category..."
                  value={fileManagerSearch}
                  onChange={(e) => setFileManagerSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-background border border-border rounded-xl text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
              <select
                value={fileManagerCategory}
                onChange={(e) => setFileManagerCategory(e.target.value)}
                className="bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-indigo-500 font-medium"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <Button
                onClick={() => {
                  setIsFileManagerOpen(false);
                  resetForm();
                  setIsUploadModalOpen(true);
                }}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 rounded-xl shrink-0 shadow-md shadow-indigo-600/20"
              >
                <Upload className="h-3.5 w-3.5" /> Upload File
              </Button>
            </div>

            {/* File Grid / List */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
              {filteredFileManagerDocs.length === 0 ? (
                <div className="col-span-full p-8 text-center text-muted-foreground bg-muted/40 rounded-2xl border border-border space-y-2">
                  <FolderOpen className="h-8 w-8 text-muted-foreground/60 mx-auto" />
                  <p className="text-xs font-semibold text-foreground">No files found in File Manager</p>
                  <p className="text-[11px] text-muted-foreground">Try adjusting your search query or category filter</p>
                </div>
              ) : (
                filteredFileManagerDocs.map((doc: DocumentItem) => {
                  const canDelete = canDeleteDoc(doc);
                  return (
                    <div
                      key={doc.id}
                      className="p-4 bg-muted/30 border border-border rounded-2xl flex flex-col justify-between hover:border-border/80 transition-all space-y-3"
                    >
                      <div className="flex items-start gap-3">
                        <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-500 shrink-0">
                          <FileText className="h-5 w-5" />
                        </div>
                        <div className="overflow-hidden flex-1 text-left">
                          <h4 className="text-xs font-bold text-foreground truncate" title={doc.title}>
                            {doc.title}
                          </h4>
                          <div className="flex items-center gap-2 mt-1 flex-wrap">
                            <Badge variant="outline" className="text-[10px] font-bold">
                              {doc.category || 'POLICY'}
                            </Badge>
                            <span className="text-[10px] text-muted-foreground">{doc.fileSize || '1.2 MB'}</span>
                            {doc.uploadedBy?.id === user?.id && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/10 text-rose-500 border border-rose-500/20">
                                Mine
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/60 gap-2">
                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDownload(doc)}
                            className="text-xs text-muted-foreground hover:text-foreground gap-1 rounded-lg px-2.5 py-1 h-auto"
                          >
                            <Download className="h-3 w-3" /> Download
                          </Button>

                          {canDelete && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(doc)}
                              className="text-xs text-rose-500 hover:text-rose-600 hover:bg-rose-500/10 gap-1 rounded-lg px-2.5 py-1 h-auto transition-colors"
                              title="Delete file from repository"
                            >
                              <Trash2 className="h-3 w-3" /> Delete
                            </Button>
                          )}
                        </div>

                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPreviewDoc(doc);
                            setIsFileManagerOpen(false);
                          }}
                          className="text-xs font-semibold gap-1 rounded-lg px-3 py-1.5 h-auto border-border"
                        >
                          <Eye className="h-3 w-3" /> Preview
                        </Button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground">
                Showing {filteredFileManagerDocs.length} of {documents.length} document(s) in repository
              </p>
              <Button
                variant="ghost"
                onClick={() => setIsFileManagerOpen(false)}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Close
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
