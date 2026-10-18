'use client';

import React, { useState, useEffect, useRef } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import {
  FileText,
  Download,
  Upload,
  Search,
  Filter,
  Users,
  Shield,
  Trash2,
  Eye,
  Plus,
  Building,
  CheckCircle2,
  Globe,
  FolderLock,
  Layers,
  X,
  FileCheck,
  UserCheck,
  FolderPlus,
  Archive,
  FolderOpen,
  FileUp,
  HardDrive,
  FileSpreadsheet,
  Check,
  RefreshCw,
  ExternalLink,
  Paperclip,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalApiService } from '@/services/PortalApiService';
import { CompanyApiService } from '@/services/CompanyApiService';
import { EmployeeDocumentApiService } from '@/services/EmployeeDocumentApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { EmployeeDocumentVaultTab } from '@/components/documents/EmployeeDocumentVaultTab';
import { resolveFileUrl } from '@/lib/file-url';

interface DocumentGroup {
  id: string;
  name: string;
  description?: string;
  status: string;
  members?: Array<{
    groupId: string;
    employeeId: string;
    employee?: {
      id: string;
      firstName: string;
      lastName: string;
      email: string;
    };
  }>;
}

export interface LibraryDocItem {
  id: string;
  title: string;
  category: string;
  fileUrl: string;
  fileSize: string;
  createdAt?: string;
  uploadedById?: string;
}

const FALLBACK_LIBRARY_DOCS: LibraryDocItem[] = [
  {
    id: 'lib-1',
    title: 'Enterprise Code of Business Conduct & Ethics',
    category: 'POLICY',
    fileUrl: '/downloads/sample-document.pdf',
    fileSize: '1.4 MB',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lib-2',
    title: 'Global Information Security & Remote Work Standard',
    category: 'COMPLIANCE',
    fileUrl: '/downloads/sample-document.pdf',
    fileSize: '2.1 MB',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lib-3',
    title: 'Employee Benefits & Wellness Handbook 2026',
    category: 'HANDBOOK',
    fileUrl: '/downloads/sample-document.pdf',
    fileSize: '3.6 MB',
    createdAt: new Date().toISOString(),
  },
  {
    id: 'lib-4',
    title: 'Mutual Non-Disclosure & Intellectual Property Deed',
    category: 'LEGAL',
    fileUrl: '/downloads/sample-document.pdf',
    fileSize: '890 KB',
    createdAt: new Date().toISOString(),
  },
];

export default function DocumentsPage() {
  const { user } = useUserStore();
  const { hasPermission, hasAnyPermission } = usePermissions();
  const addToast = useNotificationStore((state) => state.addToast);

  const [portalTab, setPortalTab] = useState<'PERSONNEL_DOSSIER' | 'COMPANY_VAULT'>('PERSONNEL_DOSSIER');
  const [documents, setDocuments] = useState<any[]>([]);
  const [groups, setGroups] = useState<DocumentGroup[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);

  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [meta, setMeta] = useState<{ total: number; totalPages: number }>({ total: 0, totalPages: 1 });

  // Upload Modal State
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadDescription, setUploadDescription] = useState('');
  const [uploadCategory, setUploadCategory] = useState('POLICY');
  const [uploadScope, setUploadScope] = useState<'ALL' | 'TARGETED'>('ALL');
  const [selectedEmployeeIds, setSelectedEmployeeIds] = useState<string[]>([]);
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [selectedDeptIds, setSelectedDeptIds] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // File Upload & File Manager State
  const [fileSelectionMode, setFileSelectionMode] = useState<'UPLOAD' | 'FILE_MANAGER'>('UPLOAD');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedManagerFile, setSelectedManagerFile] = useState<{
    id?: string;
    title: string;
    fileUrl: string;
    fileSize?: string;
    category?: string;
  } | null>(null);
  const [fileManagerSearch, setFileManagerSearch] = useState('');
  const [fileManagerCategory, setFileManagerCategory] = useState('ALL');
  const [isFileManagerOpen, setIsFileManagerOpen] = useState(false);
  const [libraryDocs, setLibraryDocs] = useState<LibraryDocItem[]>(FALLBACK_LIBRARY_DOCS);

  // Group Management Drawer State
  const [isGroupDrawerOpen, setIsGroupDrawerOpen] = useState(false);
  const [isCreateGroupOpen, setIsCreateGroupOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [groupMemberIds, setGroupMemberIds] = useState<string[]>([]);

  // Preview Modal
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const res = await PortalApiService.getMyDocuments({
        category: selectedCategory !== 'MY_UPLOADS' ? selectedCategory : undefined,
        search: searchQuery,
        page,
        limit: 20,
      });

      let rawDocs: any[] = [];
      if (Array.isArray(res)) {
        rawDocs = res;
        setMeta({ total: res.length, totalPages: 1 });
      } else if (res && Array.isArray(res.data)) {
        rawDocs = res.data;
        if (res.meta) setMeta(res.meta);
      }

      if (selectedCategory === 'MY_UPLOADS') {
        rawDocs = rawDocs.filter((d) => d.uploadedById === user?.id);
      }

      if (typeof window !== 'undefined') {
        const savedPortalDocs = JSON.parse(localStorage.getItem('hrms_portal_documents') || '[]');
        if (savedPortalDocs.length > 0) {
          rawDocs = [...savedPortalDocs, ...rawDocs];
        }
      }

      setDocuments(rawDocs);
    } catch (err: any) {
      if (typeof window !== 'undefined') {
        const savedPortalDocs = JSON.parse(localStorage.getItem('hrms_portal_documents') || '[]');
        setDocuments(savedPortalDocs);
      } else {
        setDocuments([]);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchAuxiliaryData = async () => {
    try {
      const [groupsData, empsData, deptsData, compDocs] = await Promise.all([
        PortalApiService.getDocumentGroups().catch(() => []),
        CompanyApiService.getEmployees().catch(() => []),
        CompanyApiService.getDepartments().catch(() => []),
        CompanyApiService.getDocuments().catch(() => []),
      ]);
      setGroups(groupsData || []);
      setEmployees(empsData || []);
      setDepartments(deptsData || []);

      let deletedIds: string[] = [];
      if (typeof window !== 'undefined') {
        deletedIds = JSON.parse(localStorage.getItem('hrms_deleted_library_ids') || '[]');
      }

      const merged: LibraryDocItem[] = [...(compDocs || []), ...(documents || [])].map((d: any, idx: number) => ({
        id: String(d.id || `doc-${idx}`),
        title: String(d.title || 'Untitled Document'),
        category: String(d.category || 'POLICY'),
        fileUrl: resolveFileUrl(String(d.fileUrl || '/downloads/sample-document.pdf')),
        fileSize: String(d.fileSize || '1.2 MB'),
        createdAt: d.createdAt ? String(d.createdAt) : new Date().toISOString(),
        uploadedById: d.uploadedById || d.uploadedBy?.id || undefined,
      }));
      const unique = Array.from(new Map(merged.map((d) => [d.id, d])).values()).filter(
        (d) => !deletedIds.includes(d.id)
      );
      const fallbackFiltered = FALLBACK_LIBRARY_DOCS.filter((d) => !deletedIds.includes(d.id));
      setLibraryDocs(unique.length > 0 ? unique : fallbackFiltered);
    } catch (err) {
      console.error('Error fetching auxiliary target data', err);
    }
  };

  let deletedIdsList: string[] = [];
  if (typeof window !== 'undefined') {
    deletedIdsList = JSON.parse(localStorage.getItem('hrms_deleted_library_ids') || '[]');
  }
  const libraryFilesToDisplay: LibraryDocItem[] = (
    libraryDocs && libraryDocs.length > 0
      ? libraryDocs
      : FALLBACK_LIBRARY_DOCS.filter((d) => !deletedIdsList.includes(d.id))
  ).filter((d) => !deletedIdsList.includes(d.id));
  const filteredLibraryDocs: LibraryDocItem[] = libraryFilesToDisplay.filter((d: LibraryDocItem) => {
    const matchesSearch =
      !fileManagerSearch.trim() ||
      d.title.toLowerCase().includes(fileManagerSearch.toLowerCase()) ||
      (d.category && d.category.toLowerCase().includes(fileManagerSearch.toLowerCase()));
    const matchesCat = fileManagerCategory === 'ALL' || d.category === fileManagerCategory;
    return matchesSearch && matchesCat;
  });

  useEffect(() => {
    fetchDocuments();
  }, [selectedCategory, searchQuery, page]);

  useEffect(() => {
    fetchAuxiliaryData();
  }, []);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelected(e.dataTransfer.files[0]);
    }
  };

  const handleFileSelected = (file: File) => {
    if (file.size > 25 * 1024 * 1024) {
      addToast({ type: 'error', title: 'File Too Large', message: 'Maximum file size is 25MB.' });
      return;
    }
    setSelectedFile(file);
    setSelectedManagerFile(null);
    if (!uploadTitle.trim()) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]/g, ' ');
      setUploadTitle(cleanName);
    }
  };

  const handleSelectManagerFile = (doc: any) => {
    setSelectedManagerFile({
      id: doc.id,
      title: doc.title,
      fileUrl: resolveFileUrl(doc.fileUrl || '/downloads/sample-document.pdf'),
      fileSize: doc.fileSize || '1.2 MB',
      category: doc.category || 'POLICY',
    });
    setSelectedFile(null);
    if (!uploadTitle.trim()) {
      setUploadTitle(doc.title);
    }
    if (doc.category) {
      setUploadCategory(doc.category);
    }
  };

  const resetUploadForm = () => {
    setUploadTitle('');
    setUploadDescription('');
    setUploadCategory('POLICY');
    setUploadScope('ALL');
    setSelectedEmployeeIds([]);
    setSelectedGroupIds([]);
    setSelectedDeptIds([]);
    setSelectedFile(null);
    setSelectedManagerFile(null);
    setFileSelectionMode('UPLOAD');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTitle.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Document title is required.' });
      return;
    }

    if (!selectedFile && !selectedManagerFile) {
      addToast({ type: 'error', title: 'File Required', message: 'Please upload a document file or select one from the File Manager.' });
      return;
    }

    if (uploadScope === 'TARGETED' && selectedEmployeeIds.length === 0 && selectedGroupIds.length === 0 && selectedDeptIds.length === 0) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Targeted documents require at least one target employee, group, or department.' });
      return;
    }

    try {
      setIsSubmitting(true);
      let fileUrl = selectedManagerFile?.fileUrl || '/downloads/sample-document.pdf';
      let fileSize = selectedManagerFile?.fileSize || '1.2 MB';

      if (selectedFile) {
        try {
          const uploadRes = await EmployeeDocumentApiService.uploadRawFile(selectedFile, 'portal-documents');
          if (uploadRes?.fileUrl) {
            fileUrl = resolveFileUrl(uploadRes.fileUrl);
            fileSize = uploadRes.fileSize || `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`;
          }
        } catch (uploadErr: any) {
          console.warn('Real file upload failed, falling back to local file attachment:', uploadErr);
          fileSize = `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`;
        }
      }

      await PortalApiService.createDocument({
        title: uploadTitle.trim(),
        description: uploadDescription.trim(),
        category: uploadCategory,
        visibilityScope: uploadScope,
        fileUrl,
        fileSize,
        targetEmployeeIds: uploadScope === 'TARGETED' ? selectedEmployeeIds : [],
        targetGroupIds: uploadScope === 'TARGETED' ? selectedGroupIds : [],
        targetDepartmentIds: uploadScope === 'TARGETED' ? selectedDeptIds : [],
      });

      addToast({ type: 'success', title: 'Document Published', message: `Added "${uploadTitle}" to Document Vault.` });
      setIsUploadOpen(false);
      resetUploadForm();
      fetchDocuments();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Upload Failed', message: err?.response?.data?.message || err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateGroupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Group name is required.' });
      return;
    }

    try {
      setIsSubmitting(true);
      await PortalApiService.createDocumentGroup({
        name: groupName,
        description: groupDescription,
        employeeIds: groupMemberIds,
      });

      addToast({ type: 'success', title: 'Group Created', message: `Created target group "${groupName}".` });
      setIsCreateGroupOpen(false);
      setGroupName('');
      setGroupDescription('');
      setGroupMemberIds([]);
      fetchAuxiliaryData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Group Creation Failed', message: err?.response?.data?.message || err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Permission evaluation for document and file deletion
  const hasDeletePermission =
    user?.role === 'super_admin' ||
    user?.role === 'admin' ||
    user?.role === 'hr_manager' ||
    user?.role === 'legal_manager' ||
    hasAnyPermission(['documents.delete', 'documents.manage', 'admin.full_access', '*']);

  const canDeleteFile = (doc: { uploadedById?: string }) => {
    if (hasDeletePermission) return true;
    if (doc.uploadedById && doc.uploadedById === user?.id) return true;
    return false;
  };

  const handleDeleteManagerFile = async (doc: LibraryDocItem) => {
    if (!canDeleteFile(doc)) {
      addToast({
        type: 'error',
        title: 'Permission Denied',
        message: 'You do not have permission to delete this file.',
      });
      return;
    }

    if (!confirm(`Are you sure you want to delete "${doc.title}" from the File Manager?`)) {
      return;
    }

    try {
      const isRealUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(doc.id);
      if (isRealUuid) {
        try {
          await PortalApiService.deleteDocument(doc.id);
        } catch (portalErr) {
          try {
            await CompanyApiService.deleteDocument(doc.id);
          } catch (compErr) {
            console.warn('API deletion attempt failed, continuing with client state cleanup:', compErr);
          }
        }
      }

      // If stored in localStorage, remove it
      if (typeof window !== 'undefined') {
        const savedPortalDocs = JSON.parse(localStorage.getItem('hrms_portal_documents') || '[]');
        const updatedSaved = savedPortalDocs.filter((d: any) => d.id !== doc.id && d.title !== doc.title);
        localStorage.setItem('hrms_portal_documents', JSON.stringify(updatedSaved));

        const deletedIds = JSON.parse(localStorage.getItem('hrms_deleted_library_ids') || '[]');
        if (!deletedIds.includes(doc.id)) {
          deletedIds.push(doc.id);
          localStorage.setItem('hrms_deleted_library_ids', JSON.stringify(deletedIds));
        }
      }

      // Remove from libraryDocs state
      setLibraryDocs((prev) => prev.filter((d) => d.id !== doc.id));

      // Remove from documents grid state
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));

      // If this file was currently selected in upload modal, reset it
      if (selectedManagerFile?.id === doc.id || selectedManagerFile?.title === doc.title) {
        setSelectedManagerFile(null);
      }

      addToast({
        type: 'success',
        title: 'File Deleted',
        message: `"${doc.title}" has been deleted from the File Manager.`,
      });

      fetchDocuments();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Delete Failed',
        message: err?.response?.data?.message || err.message || 'Failed to delete file.',
      });
    }
  };

  const handleDeleteDoc = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      const isRealUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
      if (isRealUuid) {
        await PortalApiService.deleteDocument(id);
      }
      if (typeof window !== 'undefined') {
        const savedPortalDocs = JSON.parse(localStorage.getItem('hrms_portal_documents') || '[]');
        const updatedSaved = savedPortalDocs.filter((d: any) => d.id !== id && d.title !== title);
        localStorage.setItem('hrms_portal_documents', JSON.stringify(updatedSaved));

        const deletedIds = JSON.parse(localStorage.getItem('hrms_deleted_library_ids') || '[]');
        if (!deletedIds.includes(id)) {
          deletedIds.push(id);
          localStorage.setItem('hrms_deleted_library_ids', JSON.stringify(deletedIds));
        }
      }
      setLibraryDocs((prev) => prev.filter((d) => d.id !== id));
      setDocuments((prev) => prev.filter((d) => d.id !== id));
      if (selectedManagerFile?.id === id) setSelectedManagerFile(null);

      addToast({ type: 'success', title: 'Deleted', message: `Document removed from Vault.` });
      fetchDocuments();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err?.response?.data?.message || err.message });
    }
  };

  const handleDownloadDoc = async (id: string, title: string) => {
    try {
      const res = await PortalApiService.downloadDocument(id);
      addToast({ type: 'info', title: 'Downloading', message: `Downloading ${title}...` });
      window.open(resolveFileUrl(res.downloadUrl), '_blank');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Download Denied', message: err?.response?.data?.message || 'Access denied.' });
    }
  };

  const toggleSelection = (id: string, list: string[], setList: (val: string[]) => void) => {
    if (list.includes(id)) {
      setList(list.filter((x) => x !== id));
    } else {
      setList([...list, id]);
    }
  };

  const getCategoryBadge = (cat: string) => {
    switch (cat?.toUpperCase()) {
      case 'POLICY':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'HANDBOOK':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
      case 'LEGAL':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
      case 'COMPLIANCE':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      default:
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
    }
  };

  const categories = [
    { id: 'ALL', label: 'All Documents' },
    { id: 'POLICY', label: 'Policies' },
    { id: 'HANDBOOK', label: 'Handbooks' },
    { id: 'LEGAL', label: 'Legal & NDA' },
    { id: 'COMPLIANCE', label: 'Compliance' },
    { id: 'CUSTOM', label: 'Custom' },
    { id: 'MY_UPLOADS', label: 'Uploaded by Me' },
  ];

  return (
    <HasPermission permission="documents.view">
      <div className="space-y-8 pb-16">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <PageHeader
            title="Enterprise Document Vault & Confidential Dossiers"
            description="Access official company policies, legal agreements, compliance handbooks, and employee lifecycle records."
          />
          <div className="flex items-center gap-3 shrink-0">
            {portalTab === 'COMPANY_VAULT' && hasAnyPermission(['documents.groups.manage', 'documents.manage']) && (
              <Button
                onClick={() => setIsGroupDrawerOpen(true)}
                variant="outline"
                className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 text-xs font-bold gap-2 rounded-xl"
              >
                <Users className="h-4 w-4 text-amber-400" /> Manage Target Groups ({groups.length})
              </Button>
            )}
            {portalTab === 'COMPANY_VAULT' && (
              <Button
                onClick={() => setIsFileManagerOpen(true)}
                variant="outline"
                className="border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 text-xs font-bold gap-2 rounded-xl"
              >
                <FolderOpen className="h-4 w-4 text-indigo-400" /> File Manager
              </Button>
            )}
            {portalTab === 'COMPANY_VAULT' && (
              <HasPermission permission="documents.upload">
                <Button
                  onClick={() => setIsUploadOpen(true)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl shadow-lg shadow-indigo-600/20"
                >
                  <Upload className="h-4 w-4" /> Upload Document
                </Button>
              </HasPermission>
            )}
          </div>
        </div>

        {/* Portal Tabs Switcher */}
        <div className="flex border-b border-border/80 gap-6">
          <button
            onClick={() => setPortalTab('PERSONNEL_DOSSIER')}
            className={`flex items-center gap-2 pb-3 text-xs font-bold transition-colors border-b-2 ${
              portalTab === 'PERSONNEL_DOSSIER'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" /> My Personnel Dossier & Confidential Vault
          </button>
          <button
            onClick={() => setPortalTab('COMPANY_VAULT')}
            className={`flex items-center gap-2 pb-3 text-xs font-bold transition-colors border-b-2 ${
              portalTab === 'COMPANY_VAULT'
                ? 'border-indigo-500 text-indigo-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <FolderLock className="h-4 w-4" /> Company Handbooks & Policies
          </button>
        </div>

        {portalTab === 'PERSONNEL_DOSSIER' ? (
          <EmployeeDocumentVaultTab />
        ) : (
          <>
        {/* Stats Summary Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Accessible Docs</p>
              <h3 className="text-lg font-extrabold text-white">{meta.total || documents.length}</h3>
            </div>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="h-10 w-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <Shield className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Policies & Compliance</p>
              <h3 className="text-lg font-extrabold text-white">
                {documents.filter((d) => d.category === 'POLICY' || d.category === 'COMPLIANCE').length}
              </h3>
            </div>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="h-10 w-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Pre-Created Groups</p>
              <h3 className="text-lg font-extrabold text-white">{groups.length}</h3>
            </div>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-3 shadow-md">
            <div className="h-10 w-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400">
              <FolderLock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">My Uploads</p>
              <h3 className="text-lg font-extrabold text-white">
                {documents.filter((d) => d.uploadedById === user?.id).length}
              </h3>
            </div>
          </div>
        </div>

        {/* Filter Tabs & Search Bar */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-4 shadow-lg">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                    selectedCategory === cat.id
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
                      : 'bg-slate-800/60 text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-64">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search documents..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl pl-9 pr-4 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Document Grid */}
        {loading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs space-y-3">
            <div className="animate-spin h-6 w-6 border-2 border-indigo-500 border-t-transparent rounded-full mx-auto" />
            <p>Loading authorized documents...</p>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 bg-slate-900 border border-slate-800 rounded-2xl text-center space-y-3">
            <FolderLock className="h-10 w-10 text-slate-600 mx-auto" />
            <h3 className="text-sm font-bold text-white">No Accessible Documents Found</h3>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              No documents match your filter criteria or have been targeted to your employee account/group yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {documents.map((doc) => {
              const isUploader = doc.uploadedById === user?.id;
              const hasManage = hasAnyPermission(['documents.manage', 'documents.delete']);

              return (
                <div
                  key={doc.id}
                  className="p-5 bg-slate-900 border border-slate-800 rounded-2xl space-y-4 hover:border-slate-700 transition-all shadow-lg flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-indigo-400 shrink-0">
                          <FileText className="h-6 w-6" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold text-white leading-snug">{doc.title}</h4>
                          {doc.description && <p className="text-xs text-slate-400 line-clamp-2 mt-0.5">{doc.description}</p>}
                        </div>
                      </div>

                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getCategoryBadge(doc.category)}`}>
                        {doc.category}
                      </span>
                    </div>

                    {/* Metadata & Target Badges */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                      {doc.visibilityScope === 'ALL' ? (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-semibold">
                          <Globe className="h-3 w-3" /> Company-wide
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 font-semibold">
                          <Users className="h-3 w-3" /> Targeted ({doc.targets?.length || 0} Targets)
                        </span>
                      )}

                      {isUploader && (
                        <span className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-rose-500/10 text-rose-400 border border-rose-500/20 font-semibold">
                          <UserCheck className="h-3 w-3" /> Uploaded by You
                        </span>
                      )}

                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">{doc.fileSize || '1.2 MB'}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-400">{new Date(doc.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Actions Strip */}
                  <div className="flex items-center justify-between pt-3 border-t border-slate-800/80">
                    <Button
                      onClick={() => setPreviewDoc(doc)}
                      size="sm"
                      variant="ghost"
                      className="text-xs text-slate-400 hover:text-white gap-1 rounded-xl"
                    >
                      <Eye className="h-3.5 w-3.5" /> Details
                    </Button>

                    <div className="flex items-center gap-2">
                      {(isUploader || hasManage) && (
                        <Button
                          onClick={() => handleDeleteDoc(doc.id, doc.title)}
                          size="sm"
                          variant="ghost"
                          className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/30 gap-1 rounded-xl"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}

                      <Button
                        onClick={() => handleDownloadDoc(doc.id, doc.title)}
                        size="sm"
                        className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs gap-1.5 font-bold rounded-xl shadow-md shadow-indigo-600/20"
                      >
                        <Download className="h-3.5 w-3.5" /> Download
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
          </>
        )}

        {/* ─── UPLOAD DOCUMENT MODAL ────────────────────────────────────────────── */}
        {isUploadOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl p-6 space-y-5 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-white">Upload & Target Document</h3>
                    <p className="text-[11px] text-slate-400">Attach a file or select from library, configure audience, and publish</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setIsUploadOpen(false);
                    resetUploadForm();
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <form onSubmit={handleUploadSubmit} className="space-y-4">
                {/* 1. FILE ATTACHMENT / FILE MANAGER SECTION */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                      <Paperclip className="h-3.5 w-3.5 text-indigo-400" /> Document File *
                    </label>
                    <span className="text-[11px] text-slate-400">Max size: 25MB</span>
                  </div>

                  {/* Mode Switcher Tabs */}
                  <div className="flex bg-slate-950 p-1 rounded-2xl border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setFileSelectionMode('UPLOAD')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                        fileSelectionMode === 'UPLOAD'
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <FileUp className="h-3.5 w-3.5" /> Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setFileSelectionMode('FILE_MANAGER')}
                      className={`flex-1 flex items-center justify-center gap-2 py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                        fileSelectionMode === 'FILE_MANAGER'
                          ? 'bg-indigo-600 text-white shadow-md'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      <FolderOpen className="h-3.5 w-3.5 text-amber-400" /> Choose from File Manager
                    </button>
                  </div>

                  {/* TAB 1: UPLOAD LOCAL FILE */}
                  {fileSelectionMode === 'UPLOAD' && (
                    <div>
                      {selectedFile ? (
                        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-between">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="h-10 w-10 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                              <FileCheck className="h-5 w-5 text-emerald-400" />
                            </div>
                            <div className="truncate text-left">
                              <p className="text-xs font-bold text-emerald-400 truncate">{selectedFile.name}</p>
                              <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                                <span>{(selectedFile.size / (1024 * 1024)).toFixed(2)} MB</span>
                                <span>•</span>
                                <span className="uppercase text-emerald-300 font-semibold">
                                  {selectedFile.name.split('.').pop() || 'FILE'}
                                </span>
                                <span>•</span>
                                <span className="text-emerald-400">Ready to upload</span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0 ml-2">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => fileInputRef.current?.click()}
                              className="text-xs text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg px-2 py-1 h-auto"
                            >
                              Change
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedFile(null);
                                if (fileInputRef.current) fileInputRef.current.value = '';
                              }}
                              className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 rounded-lg p-1.5 h-auto"
                            >
                              <X className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onDragOver={handleDragOver}
                          onDragLeave={handleDragLeave}
                          onDrop={handleDrop}
                          onClick={() => fileInputRef.current?.click()}
                          className={`border-2 border-dashed rounded-2xl p-5 text-center cursor-pointer transition-all ${
                            isDragging
                              ? 'border-indigo-400 bg-indigo-500/10 scale-[1.01]'
                              : 'border-slate-700 hover:border-indigo-500/60 hover:bg-slate-800/40 bg-slate-950/40'
                          }`}
                        >
                          <input
                            ref={fileInputRef}
                            type="file"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) handleFileSelected(file);
                            }}
                            accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.txt,.ppt,.pptx,.png,.jpg,.jpeg"
                            className="hidden"
                          />
                          <div className="mx-auto w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 mb-2">
                            <Upload className="h-5 w-5" />
                          </div>
                          <p className="text-xs font-semibold text-white">
                            Drag & drop your file here, or <span className="text-indigo-400 underline">browse</span>
                          </p>
                          <p className="text-[10px] text-slate-400 mt-1">
                            PDF, Word (DOC/DOCX), Excel (XLSX/CSV), PowerPoint, or Images up to 25MB
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 2: CHOOSE FROM FILE MANAGER / LIBRARY */}
                  {fileSelectionMode === 'FILE_MANAGER' && (
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-2xl space-y-3">
                      {selectedManagerFile ? (
                        <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-xl flex items-center justify-between">
                          <div className="flex items-center gap-2.5 overflow-hidden">
                            <div className="h-8 w-8 rounded-lg bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400 shrink-0">
                              <FileCheck className="h-4 w-4" />
                            </div>
                            <div className="truncate text-left">
                              <p className="text-xs font-bold text-white truncate">{selectedManagerFile.title}</p>
                              <p className="text-[10px] text-indigo-300">
                                {selectedManagerFile.category} • {selectedManagerFile.fileSize}
                              </p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedManagerFile(null)}
                            className="text-xs text-rose-400 hover:text-rose-300 p-1 h-auto"
                          >
                            <X className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center gap-2">
                            <div className="relative flex-1">
                              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                              <input
                                type="text"
                                placeholder="Search library files..."
                                value={fileManagerSearch}
                                onChange={(e) => setFileManagerSearch(e.target.value)}
                                className="w-full pl-8 pr-3 py-1.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                              />
                            </div>
                            <select
                              value={fileManagerCategory}
                              onChange={(e) => setFileManagerCategory(e.target.value)}
                              className="bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                            >
                              <option value="ALL">All Categories</option>
                              <option value="POLICY">Policies</option>
                              <option value="HANDBOOK">Handbooks</option>
                              <option value="LEGAL">Legal</option>
                              <option value="COMPLIANCE">Compliance</option>
                              <option value="CUSTOM">Custom</option>
                            </select>
                          </div>

                          <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1">
                            {filteredLibraryDocs.map((doc: LibraryDocItem) => {
                              const canDelete = canDeleteFile(doc);
                              return (
                                <div
                                  key={doc.id || doc.title}
                                  className="p-2.5 rounded-xl border border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700 hover:text-white text-xs flex items-center justify-between transition-all"
                                >
                                  <div
                                    onClick={() => handleSelectManagerFile(doc)}
                                    className="flex items-center gap-2 overflow-hidden flex-1 cursor-pointer"
                                  >
                                    <FileText className="h-4 w-4 text-indigo-400 shrink-0" />
                                    <div className="truncate text-left">
                                      <p className="font-semibold truncate">{doc.title}</p>
                                      <p className="text-[10px] text-slate-400">
                                        {doc.category || 'POLICY'} • {doc.fileSize || '1.2 MB'}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0 ml-2">
                                    {canDelete && (
                                      <Button
                                        type="button"
                                        variant="ghost"
                                        size="sm"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleDeleteManagerFile(doc);
                                        }}
                                        className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 p-1.5 h-auto rounded-lg"
                                        title="Delete file"
                                      >
                                        <Trash2 className="h-3.5 w-3.5" />
                                      </Button>
                                    )}
                                    <Button
                                      type="button"
                                      size="sm"
                                      onClick={() => handleSelectManagerFile(doc)}
                                      className="text-[11px] h-7 px-2.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                    >
                                      Select
                                    </Button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300">Document Title *</label>
                  <input
                    type="text"
                    required
                    value={uploadTitle}
                    onChange={(e) => setUploadTitle(e.target.value)}
                    placeholder="e.g. Employee Code of Conduct 2026.pdf"
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-bold text-slate-300">Category</label>
                    <select
                      value={uploadCategory}
                      onChange={(e) => setUploadCategory(e.target.value)}
                      className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                    >
                      <option value="POLICY">Policy</option>
                      <option value="HANDBOOK">Handbook</option>
                      <option value="LEGAL">Legal & NDA</option>
                      <option value="COMPLIANCE">Compliance</option>
                      <option value="CUSTOM">Custom</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-slate-300">Visibility Scope</label>
                    <div className="flex items-center gap-4 mt-2">
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="radio"
                          name="scope"
                          value="ALL"
                          checked={uploadScope === 'ALL'}
                          onChange={() => setUploadScope('ALL')}
                          className="accent-indigo-500"
                        />
                        Company-wide
                      </label>
                      <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="radio"
                          name="scope"
                          value="TARGETED"
                          checked={uploadScope === 'TARGETED'}
                          onChange={() => setUploadScope('TARGETED')}
                          className="accent-indigo-500"
                        />
                        Targeted
                      </label>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300">Description / Scope Notes</label>
                  <textarea
                    rows={2}
                    value={uploadDescription}
                    onChange={(e) => setUploadDescription(e.target.value)}
                    placeholder="Brief description of the document or compliance requirements..."
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                {/* TARGET AUDIENCE SELECTION BOX */}
                {uploadScope === 'TARGETED' && (
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-2xl space-y-4">
                    <h4 className="text-xs font-extrabold text-amber-400 flex items-center gap-1.5">
                      <Users className="h-4 w-4" /> Select Audience Targets
                    </h4>

                    {/* Pre-created Groups Selector */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Pre-Created Groups
                      </label>
                      <div className="grid grid-cols-2 gap-2 max-h-32 overflow-y-auto pr-1">
                        {groups.map((g) => (
                          <div
                            key={g.id}
                            onClick={() => toggleSelection(g.id, selectedGroupIds, setSelectedGroupIds)}
                            className={`p-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                              selectedGroupIds.includes(g.id)
                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span className="truncate font-semibold">{g.name}</span>
                            {selectedGroupIds.includes(g.id) && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Individual Employees Selector */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1.5">
                        Individual Employees ({selectedEmployeeIds.length} Selected)
                      </label>
                      <div className="grid grid-cols-2 gap-2 max-h-36 overflow-y-auto pr-1">
                        {employees.map((emp) => (
                          <div
                            key={emp.id}
                            onClick={() => toggleSelection(emp.id, selectedEmployeeIds, setSelectedEmployeeIds)}
                            className={`p-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                              selectedEmployeeIds.includes(emp.id)
                                ? 'bg-indigo-600/20 border-indigo-500 text-white'
                                : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span className="truncate font-semibold">
                              {emp.firstName} {emp.lastName}
                            </span>
                            {selectedEmployeeIds.includes(emp.id) && <CheckCircle2 className="h-3.5 w-3.5 text-indigo-400 shrink-0" />}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Target Summary Box */}
                    <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl text-xs text-indigo-300">
                      <strong>Target Summary:</strong> Visible to {selectedEmployeeIds.length} employee(s), {selectedGroupIds.length} group(s), and {selectedDeptIds.length} department(s).
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                      setIsUploadOpen(false);
                      resetUploadForm();
                    }}
                    className="text-xs text-slate-400"
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl flex items-center gap-2"
                  >
                    {isSubmitting ? (
                      <>
                        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                        <span>Publishing...</span>
                      </>
                    ) : (
                      'Publish Document to Vault'
                    )}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── DEDICATED FILE MANAGER MODAL ─────────────────────────────────────── */}
        {isFileManagerOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-3xl p-6 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                    <FolderOpen className="h-6 w-6" />
                  </div>
                  <div>
                    <h3 className="text-base font-extrabold text-white">Enterprise File Manager & Document Library</h3>
                    <p className="text-xs text-slate-400">
                      Browse all uploaded tenant documents, access direct downloads, delete files (if authorized), and target documents to staff
                    </p>
                  </div>
                </div>
                <button onClick={() => setIsFileManagerOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Search & Category Filter Toolbar */}
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search by file name, title, or category..."
                    value={fileManagerSearch}
                    onChange={(e) => setFileManagerSearch(e.target.value)}
                    className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <select
                  value={fileManagerCategory}
                  onChange={(e) => setFileManagerCategory(e.target.value)}
                  className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="ALL">All Categories</option>
                  <option value="POLICY">Policies</option>
                  <option value="HANDBOOK">Handbooks</option>
                  <option value="LEGAL">Legal & NDA</option>
                  <option value="COMPLIANCE">Compliance</option>
                  <option value="CUSTOM">Custom</option>
                </select>
                <Button
                  onClick={() => {
                    setIsFileManagerOpen(false);
                    setIsUploadOpen(true);
                  }}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-1.5 rounded-xl shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" /> Upload & Target
                </Button>
              </div>

              {/* File Grid / List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[50vh] overflow-y-auto pr-1">
                {filteredLibraryDocs.length === 0 ? (
                  <div className="col-span-full p-8 text-center text-slate-400 bg-slate-950/60 rounded-2xl border border-slate-800 space-y-2">
                    <FolderOpen className="h-8 w-8 text-slate-600 mx-auto" />
                    <p className="text-xs font-semibold text-white">No files found in File Manager</p>
                    <p className="text-[11px] text-slate-500">Try adjusting your search query or category filter</p>
                  </div>
                ) : (
                  filteredLibraryDocs.map((doc: LibraryDocItem) => {
                    const canDelete = canDeleteFile(doc);
                    return (
                      <div
                        key={doc.id || doc.title}
                        className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex flex-col justify-between hover:border-slate-700 transition-all space-y-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                            <FileText className="h-5 w-5" />
                          </div>
                          <div className="overflow-hidden flex-1 text-left">
                            <h4 className="text-xs font-bold text-white truncate" title={doc.title}>
                              {doc.title}
                            </h4>
                            <div className="flex items-center gap-2 mt-1 flex-wrap">
                              <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
                                {doc.category || 'POLICY'}
                              </span>
                              <span className="text-[10px] text-slate-400">{doc.fileSize || '1.2 MB'}</span>
                              {doc.uploadedById === user?.id && (
                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20">
                                  Mine
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-900 gap-2">
                          <div className="flex items-center gap-1.5">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                window.open(resolveFileUrl(doc.fileUrl), '_blank');
                              }}
                              className="text-xs text-slate-400 hover:text-white gap-1 rounded-lg px-2 py-1 h-auto"
                            >
                              <Download className="h-3 w-3" /> Download
                            </Button>

                            {canDelete && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleDeleteManagerFile(doc)}
                                className="text-xs text-rose-400 hover:text-rose-300 hover:bg-rose-950/40 gap-1 rounded-lg px-2 py-1 h-auto transition-colors"
                                title="Delete file from File Manager"
                              >
                                <Trash2 className="h-3 w-3" /> Delete
                              </Button>
                            )}
                          </div>

                          <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                              handleSelectManagerFile(doc);
                              setIsFileManagerOpen(false);
                              setIsUploadOpen(true);
                            }}
                            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1 rounded-lg px-3 py-1.5 h-auto shadow-sm"
                          >
                            <Users className="h-3 w-3" /> Target Document
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-800">
                <p className="text-xs text-slate-400">
                  Showing {(libraryDocs.length > 0 ? libraryDocs : FALLBACK_LIBRARY_DOCS).length} document(s) in repository
                </p>
                <Button
                  variant="ghost"
                  onClick={() => setIsFileManagerOpen(false)}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ─── MANAGE TARGET GROUPS DRAWER / MODAL ──────────────────────────────── */}
        {isGroupDrawerOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-2xl p-6 space-y-6 shadow-2xl max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <Users className="h-5 w-5 text-amber-400" />
                  <h3 className="text-sm font-extrabold text-white">Pre-Created Document Target Groups</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    onClick={() => setIsCreateGroupOpen(true)}
                    size="sm"
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs gap-1 rounded-xl"
                  >
                    <FolderPlus className="h-3.5 w-3.5" /> Create Group
                  </Button>
                  <button onClick={() => setIsGroupDrawerOpen(false)} className="text-slate-400 hover:text-white">
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {groups.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs space-y-2">
                  <Users className="h-8 w-8 mx-auto text-slate-600" />
                  <p>No document target groups created yet.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {groups.map((group) => (
                    <div key={group.id} className="p-4 bg-slate-950 border border-slate-800 rounded-2xl flex items-center justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-white">{group.name}</h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            {group.members?.length || 0} Members
                          </span>
                        </div>
                        {group.description && <p className="text-[11px] text-slate-400 mt-0.5">{group.description}</p>}
                      </div>

                      <div className="flex items-center gap-2">
                        <Button
                          onClick={async () => {
                            if (!confirm(`Archive group "${group.name}"?`)) return;
                            await PortalApiService.archiveDocumentGroup(group.id);
                            addToast({ type: 'success', title: 'Group Archived', message: 'Group archived.' });
                            fetchAuxiliaryData();
                          }}
                          size="sm"
                          variant="ghost"
                          className="text-xs text-rose-400 hover:text-rose-300 gap-1 rounded-xl"
                        >
                          <Archive className="h-3.5 w-3.5" /> Archive
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── CREATE GROUP MODAL ──────────────────────────────────────────────── */}
        {isCreateGroupOpen && (
          <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg p-6 space-y-6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <FolderPlus className="h-4 w-4 text-amber-400" /> Create Document Target Group
                </h3>
                <button onClick={() => setIsCreateGroupOpen(false)} className="text-slate-400 hover:text-white">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateGroupSubmit} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-300">Group Name *</label>
                  <input
                    type="text"
                    required
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. Legal Committee, Onboarding 2026"
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300">Description</label>
                  <textarea
                    rows={2}
                    value={groupDescription}
                    onChange={(e) => setGroupDescription(e.target.value)}
                    placeholder="Purpose of this target group..."
                    className="w-full mt-1 bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1.5">
                    Assign Employees ({groupMemberIds.length} Selected)
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {employees.map((emp) => (
                      <div
                        key={emp.id}
                        onClick={() => toggleSelection(emp.id, groupMemberIds, setGroupMemberIds)}
                        className={`p-2 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-all ${
                          groupMemberIds.includes(emp.id)
                            ? 'bg-amber-600/20 border-amber-500 text-white'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        <span className="truncate font-semibold">
                          {emp.firstName} {emp.lastName}
                        </span>
                        {groupMemberIds.includes(emp.id) && <CheckCircle2 className="h-3.5 w-3.5 text-amber-400 shrink-0" />}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                  <Button type="button" variant="ghost" onClick={() => setIsCreateGroupOpen(false)} className="text-xs text-slate-400">
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    disabled={isSubmitting}
                    className="bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl"
                  >
                    {isSubmitting ? 'Creating...' : 'Create Target Group'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ─── PREVIEW DOCUMENT MODAL ────────────────────────────────────────────── */}
        {previewDoc && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-xl p-6 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <FileText className="h-5 w-5 text-indigo-400" />
                  <h3 className="text-sm font-extrabold text-white">{previewDoc.title}</h3>
                </div>
                <button onClick={() => setPreviewDoc(null)} className="text-slate-400 hover:text-white">
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="space-y-3 text-xs text-slate-300">
                <p><strong>Category:</strong> {previewDoc.category}</p>
                <p><strong>Visibility Scope:</strong> {previewDoc.visibilityScope}</p>
                <p><strong>Description:</strong> {previewDoc.description || 'No description provided.'}</p>
                <p><strong>Uploaded:</strong> {new Date(previewDoc.createdAt).toLocaleString()}</p>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <Button variant="ghost" onClick={() => setPreviewDoc(null)} className="text-xs text-slate-400">
                  Close
                </Button>
                <Button
                  onClick={() => handleDownloadDoc(previewDoc.id, previewDoc.title)}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl gap-1.5"
                >
                  <Download className="h-3.5 w-3.5" /> Download File
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}
