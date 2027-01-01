'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  EmployeeDocumentApiService,
  EmployeeDocumentItem,
  EmployeeDocumentStats,
} from '@/services/EmployeeDocumentApiService';
import { CompanyApiService, Employee } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { usePermissions } from '@/hooks/usePermissions';
import {
  FileText,
  Search,
  Filter,
  Plus,
  Trash2,
  Download,
  Eye,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  ShieldCheck,
  ShieldAlert,
  Calendar,
  Clock,
  User,
  Building,
  Upload,
  RefreshCw,
  FileCheck,
  FileX,
  X,
  History,
  FileSpreadsheet,
  BadgeAlert,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { resolveFileUrl } from '@/lib/file-url';

const CATEGORY_MAP: Record<string, { label: string; subCategories: string[] }> = {
  ONBOARDING: {
    label: 'Employment & Onboarding',
    subCategories: [
      'Offer Letter',
      'Appointment Letter',
      'Employment Agreement',
      'Non-Disclosure Agreement (NDA)',
      'IP Assignment Agreement',
      'Relocation Agreement',
    ],
  },
  KYC_IDENTITY: {
    label: 'Identity & KYC Credentials',
    subCategories: [
      'National ID / Passport',
      'Work Visa / Permit',
      'Driving License',
      'Address Proof',
      'Tax Documents (PAN/W-4)',
    ],
  },
  ACADEMIC_VERIFICATION: {
    label: 'Academic & Professional Verification',
    subCategories: [
      'Degree Certificate',
      'Academic Transcript',
      'Professional Certification',
      'Previous Relieving Letter',
      'Experience Letter',
      'Background Verification (BGV) Report',
    ],
  },
  BGV_VERIFICATION: {
    label: 'BGV Candidate Verification Docs',
    subCategories: [
      'PAN Card Scan (PDF/Image)',
      'Aadhaar Card Masked Copy (PDF/Image)',
      'Highest Education Degree / Marksheet',
      'Previous Relieving / Experience Letter',
      'Cancelled Cheque / Bank Passbook',
      'Custom BGV Document',
    ],
  },
  COMPENSATION_PROGRESSION: {
    label: 'Compensation & Progression',
    subCategories: [
      'Annual Increment Letter',
      'Promotion Letter',
      'Bonus & Incentive Letter',
      'Equity / ESOP Grant Letter',
    ],
  },
  EXIT_OFFBOARDING: {
    label: 'Exit & Offboarding',
    subCategories: [
      'Formal Resignation Letter',
      'Exit Clearance Checklist',
      'Exit Interview Questionnaire & Notes',
      'Relieving & Service Certificate',
      'Full & Final (FnF) Statement',
      'Non-Compete Acknowledgment',
    ],
  },
  PERFORMANCE_COMPLIANCE: {
    label: 'Performance & Compliance',
    subCategories: [
      'Performance Improvement Plan (PIP)',
      'Formal Warning Notice',
      'Commendation / Award Letter',
      'Medical Fitness Clearance',
    ],
  },
  LEGAL: {
    label: 'Legal & Compliance',
    subCategories: ['Statutory Declaration', 'Dispute Resolution Record', 'Code of Conduct Acknowledgment'],
  },
  POLICY: {
    label: 'Company Policies & Acknowledged Handbooks',
    subCategories: [
      'Signed Company Policy Acknowledgment',
      'Employee Handbook Signature Page',
      'Information Security Policy Sign-off',
      'Code of Ethics & Conduct Agreement',
      'Remote Work & IT Equipment Policy',
      'Workplace Safety & Compliance Acceptance',
      'Anti-Harassment & Diversity Policy Agreement',
    ],
  },
};

export function EmployeeDocumentVaultTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const { hasPermission } = usePermissions();

  const canUpload =
    hasPermission('employee_docs.upload') ||
    hasPermission('documents.upload') ||
    hasPermission('hr.manage') ||
    hasPermission('legal.manage') ||
    hasPermission('legal.contracts');
  const canVerify =
    hasPermission('employee_docs.verify') ||
    hasPermission('hr.manage') ||
    hasPermission('legal.manage') ||
    hasPermission('admin.full_access');
  const canDelete =
    hasPermission('employee_docs.delete') ||
    hasPermission('documents.delete') ||
    hasPermission('legal.manage');
  const canDownload =
    hasPermission('employee_docs.download') ||
    hasPermission('documents.view') ||
    hasPermission('hr.manage') ||
    hasPermission('legal.manage') ||
    hasPermission('legal.contracts');
  const canViewConfidential =
    hasPermission('employee_docs.view_confidential') ||
    hasPermission('hr.manage') ||
    hasPermission('legal.manage') ||
    hasPermission('admin.full_access');

  const [documents, setDocuments] = useState<EmployeeDocumentItem[]>([]);
  const [stats, setStats] = useState<EmployeeDocumentStats>({
    totalDocuments: 0,
    pendingVerification: 0,
    expiringSoon: 0,
    strictlyConfidential: 0,
    pendingAck: 0,
  });
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedConfidentiality, setSelectedConfidentiality] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string>('ALL');
  const [expiringSoonFilter, setExpiringSoonFilter] = useState(false);

  // Modals
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [activeDossierDoc, setActiveDossierDoc] = useState<EmployeeDocumentItem | null>(null);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [rejectionModalDoc, setRejectionModalDoc] = useState<EmployeeDocumentItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Upload Form State
  const [formData, setFormData] = useState({
    employeeId: '',
    title: '',
    description: '',
    category: 'ONBOARDING',
    subCategory: 'Offer Letter',
    confidentialityLevel: 'EMPLOYEE_VISIBLE' as 'EMPLOYEE_VISIBLE' | 'MANAGER_AND_HR' | 'STRICTLY_CONFIDENTIAL_HR',
    verificationStatus: 'PENDING_REVIEW' as 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED' | 'EXPIRED',
    fileUrl: '',
    fileName: '',
    fileSize: '',
    mimeType: '',
    expiresAt: '',
    issuedAt: new Date().toISOString().split('T')[0],
    acknowledgmentStatus: 'NOT_REQUIRED' as 'NOT_REQUIRED' | 'PENDING_ACK' | 'ACKNOWLEDGED' | 'PENDING_SIGNATURE' | 'SIGNED',
    tags: '',
  });

  const fetchData = async () => {
    setLoading(true);
    try {
      const [docsRes, statsRes, empsRes] = await Promise.all([
        EmployeeDocumentApiService.getDocuments({
          category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
          confidentialityLevel: selectedConfidentiality !== 'ALL' ? selectedConfidentiality : undefined,
          verificationStatus: selectedStatus !== 'ALL' ? selectedStatus : undefined,
          employeeId: selectedEmployeeId !== 'ALL' ? selectedEmployeeId : undefined,
          search: search.trim() || undefined,
          expiringSoon: expiringSoonFilter || undefined,
          limit: 100,
        }),
        EmployeeDocumentApiService.getStats().catch(() => ({
          totalDocuments: 0,
          pendingVerification: 0,
          expiringSoon: 0,
          strictlyConfidential: 0,
          pendingAck: 0,
        })),
        CompanyApiService.getEmployees().catch(() => []),
      ]);

      setDocuments(docsRes.data || []);
      setStats(statsRes);
      setEmployees(empsRes || []);
    } catch (err: any) {
      console.error('Failed to load employee documents:', err);
      addToast({ type: 'error', title: 'Error', message: err.message || 'Failed to load documents' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedCategory, selectedConfidentiality, selectedStatus, selectedEmployeeId, expiringSoonFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchData();
  };

  // Upload handler
  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.employeeId || !formData.title || !formData.category) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select employee, category, and title.' });
      return;
    }

    setIsSubmitting(true);
    try {
      if (selectedFile) {
        const bodyFormData = new FormData();
        bodyFormData.append('file', selectedFile);
        bodyFormData.append('employeeId', formData.employeeId);
        bodyFormData.append('title', formData.title);
        bodyFormData.append('category', formData.category);
        if (formData.subCategory) bodyFormData.append('subCategory', formData.subCategory);
        if (formData.description) bodyFormData.append('description', formData.description);
        if (formData.confidentialityLevel) bodyFormData.append('confidentialityLevel', formData.confidentialityLevel);
        if (formData.verificationStatus) bodyFormData.append('verificationStatus', formData.verificationStatus);
        if (formData.expiresAt) bodyFormData.append('expiresAt', formData.expiresAt);
        if (formData.issuedAt) bodyFormData.append('issuedAt', formData.issuedAt);
        if (formData.acknowledgmentStatus) bodyFormData.append('acknowledgmentStatus', formData.acknowledgmentStatus);
        if (formData.tags) {
          bodyFormData.append('tags', formData.tags);
        }
        await EmployeeDocumentApiService.createDocument(bodyFormData);
      } else {
        if (!formData.fileUrl) {
          addToast({
            type: 'warning',
            title: 'File Required',
            message: 'Please attach a document file or provide a valid document URL.',
          });
          return;
        }
        await EmployeeDocumentApiService.createDocument({
          ...formData,
          fileUrl: formData.fileUrl,
          fileName: formData.fileName || 'document.pdf',
          fileSize: formData.fileSize || '1.2 MB',
          mimeType: formData.mimeType || 'application/pdf',
          tags: formData.tags
            ? formData.tags
                .split(',')
                .map((t) => t.trim())
                .filter(Boolean)
            : [],
        });
      }

      addToast({
        type: 'success',
        title: 'Document Saved',
        message: `${formData.title} successfully uploaded and stored.`,
      });
      setIsUploadModalOpen(false);
      setSelectedFile(null);
      setFormData({
        employeeId: '',
        title: '',
        description: '',
        category: 'ONBOARDING',
        subCategory: 'Offer Letter',
        confidentialityLevel: 'EMPLOYEE_VISIBLE',
        verificationStatus: 'PENDING_REVIEW' as const,
        fileUrl: '',
        fileName: '',
        fileSize: '',
        mimeType: '',
        expiresAt: '',
        issuedAt: new Date().toISOString().split('T')[0],
        acknowledgmentStatus: 'NOT_REQUIRED' as const,
        tags: '',
      });
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Upload Failed', message: err.message || 'Failed to save document' });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Verification handler
  const handleVerify = async (docId: string, status: 'VERIFIED' | 'REJECTED', reason?: string) => {
    try {
      await EmployeeDocumentApiService.verifyDocument(docId, {
        verificationStatus: status,
        rejectionReason: reason,
      });
      addToast({
        type: status === 'VERIFIED' ? 'success' : 'info',
        title: status === 'VERIFIED' ? 'Document Verified' : 'Document Rejected',
        message: `Status updated to ${status}.`,
      });
      setRejectionModalDoc(null);
      setRejectionReason('');
      if (activeDossierDoc?.id === docId) {
        const updated = await EmployeeDocumentApiService.getDocumentById(docId);
        setActiveDossierDoc(updated);
      }
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  // Delete handler
  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to remove "${title}" from the confidential dossier?`)) return;
    try {
      await EmployeeDocumentApiService.deleteDocument(id);
      addToast({ type: 'info', title: 'Document Removed', message: `${title} soft-deleted from dossier.` });
      if (isDossierModalOpen && activeDossierDoc?.id === id) {
        setIsDossierModalOpen(false);
      }
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  // Download handler
  const handleDownload = async (doc: EmployeeDocumentItem) => {
    try {
      const res = await EmployeeDocumentApiService.downloadDocument(doc.id);
      const targetUrl = resolveFileUrl(res.downloadUrl);
      if (/drive\.google\.com|docs\.google\.com/i.test(targetUrl)) {
        addToast({
          type: 'info',
          title: 'External Google Link',
          message: 'Opening external Google Drive/Form link. If access is denied, ask the employee to upload a native PDF/image copy directly to the Rostryx vault.',
        });
      } else {
        addToast({ type: 'info', title: 'Download Started', message: `Exporting ${res.fileName}` });
      }
      window.open(targetUrl, '_blank');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Download Error', message: err.message });
    }
  };

  // Open dossier modal
  const openDossierModal = async (doc: EmployeeDocumentItem) => {
    try {
      const fullDoc = await EmployeeDocumentApiService.getDocumentById(doc.id);
      setActiveDossierDoc(fullDoc);
      setIsDossierModalOpen(true);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Access Denied', message: err.message });
    }
  };

  // Helper badge color
  const getConfidentialityBadge = (level: string) => {
    switch (level) {
      case 'STRICTLY_CONFIDENTIAL_HR':
        return (
          <Badge className="bg-rose-500/20 text-rose-400 border border-rose-500/30 gap-1 font-semibold text-[10px]">
            <Lock className="h-3 w-3" /> Strictly HR Confidential
          </Badge>
        );
      case 'MANAGER_AND_HR':
        return (
          <Badge className="bg-purple-500/20 text-purple-300 border border-purple-500/30 gap-1 font-semibold text-[10px]">
            <ShieldAlert className="h-3 w-3" /> Manager & HR
          </Badge>
        );
      default:
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 gap-1 font-semibold text-[10px]">
            <ShieldCheck className="h-3 w-3" /> Employee Visible
          </Badge>
        );
    }
  };

  const getStatusBadge = (status: string, reason?: string) => {
    switch (status) {
      case 'VERIFIED':
        return (
          <Badge className="bg-emerald-600/20 text-emerald-400 border border-emerald-500/30 gap-1 font-semibold text-[10px]">
            <CheckCircle2 className="h-3 w-3" /> Verified
          </Badge>
        );
      case 'REJECTED':
        return (
          <Badge
            className="bg-red-500/20 text-red-400 border border-red-500/30 gap-1 font-semibold text-[10px] cursor-help"
            title={reason ? `Rejection reason: ${reason}` : 'Rejected'}
          >
            <XCircle className="h-3 w-3" /> Rejected
          </Badge>
        );
      case 'EXPIRED':
        return (
          <Badge className="bg-zinc-600/30 text-zinc-400 border border-zinc-500/30 gap-1 font-semibold text-[10px]">
            <AlertTriangle className="h-3 w-3" /> Expired
          </Badge>
        );
      default:
        return (
          <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 gap-1 font-semibold text-[10px]">
            <Clock className="h-3 w-3" /> Pending Review
          </Badge>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* ─── Top Stats Row ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-indigo-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Total Personnel Files</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400">
              <FileText className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-foreground">{stats.totalDocuments}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Across all departments</div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-amber-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Pending Review</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
              <Clock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-amber-400">{stats.pendingVerification}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Awaiting HR verification</div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-rose-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Expiring Credentials</span>
            <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-rose-400">{stats.expiringSoon}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Visas & IDs in &le;90 days</div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-purple-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Strictly Confidential</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
              <Lock className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-purple-400">{stats.strictlyConfidential}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">HR & Super Admin Only</div>
        </div>

        <div className="bg-card border border-border/60 rounded-2xl p-4 shadow-sm relative overflow-hidden group hover:border-cyan-500/40 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">Pending Signature</span>
            <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <FileCheck className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-cyan-400">{stats.pendingAck}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">Contracts & Exit forms</div>
        </div>
      </div>

      {/* ─── Search, Filter & Action Bar ──────────────────────────────────── */}
      <div className="bg-card border border-border/70 rounded-2xl p-4 shadow-md space-y-4">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <form onSubmit={handleSearchSubmit} className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by employee name, ID, document title, or tag..."
              className="pl-9 bg-background/50 border-border text-xs rounded-xl focus-visible:ring-indigo-500"
            />
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={expiringSoonFilter ? 'destructive' : 'outline'}
              size="sm"
              onClick={() => setExpiringSoonFilter(!expiringSoonFilter)}
              className="text-xs rounded-xl gap-1.5 h-9"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {expiringSoonFilter ? 'Showing Expiring' : 'Filter Expiring (90d)'}
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={fetchData}
              className="text-xs rounded-xl gap-1.5 h-9"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>

            {canUpload && (
              <Button
                onClick={() => setIsUploadModalOpen(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs rounded-xl gap-2 h-9 shadow-lg shadow-indigo-600/20"
              >
                <Plus className="h-4 w-4" /> Upload Employee Document
              </Button>
            )}
          </div>
        </div>

        {/* Filter Dropdowns */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-border/40 text-xs">
          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Lifecycle Category</label>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-xs text-foreground focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Categories</option>
              {Object.entries(CATEGORY_MAP).map(([key, cat]) => (
                <option key={key} value={key}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Confidentiality Level</label>
            <select
              value={selectedConfidentiality}
              onChange={(e) => setSelectedConfidentiality(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-xs text-foreground focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Confidentiality Levels</option>
              <option value="EMPLOYEE_VISIBLE">Employee Visible (Standard)</option>
              <option value="MANAGER_AND_HR">Manager & HR Only</option>
              {canViewConfidential && <option value="STRICTLY_CONFIDENTIAL_HR">Strictly Confidential HR</option>}
            </select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Verification Status</label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-xs text-foreground focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Verification Statuses</option>
              <option value="PENDING_REVIEW">Pending Review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
              <option value="EXPIRED">Expired</option>
            </select>
          </div>

          <div>
            <label className="text-[11px] font-medium text-muted-foreground block mb-1">Filter by Employee</label>
            <select
              value={selectedEmployeeId}
              onChange={(e) => setSelectedEmployeeId(e.target.value)}
              className="w-full bg-background border border-border rounded-xl p-2 text-xs text-foreground focus:ring-1 focus:ring-indigo-500 focus:outline-none"
            >
              <option value="ALL">All Employees</option>
              {employees.map((emp) => (
                <option key={emp.id} value={emp.id}>
                  {emp.firstName} {emp.lastName} ({emp.employeeId})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ─── Documents Table ──────────────────────────────────────────────── */}
      <div className="bg-card border border-border/70 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted/60 text-muted-foreground uppercase font-bold text-[10px] tracking-wider border-b border-border">
              <tr>
                <th className="p-3.5">Employee</th>
                <th className="p-3.5">Document Details</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Confidentiality</th>
                <th className="p-3.5">Verification</th>
                <th className="p-3.5">Expiry Date</th>
                <th className="p-3.5">Acknowledgment</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {loading ? (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-500 mb-2" />
                    Loading employee documents...
                  </td>
                </tr>
              ) : documents.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-12 text-center text-muted-foreground">
                    <FileText className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-sm font-semibold text-foreground">No employee documents found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {search || selectedCategory !== 'ALL' || selectedConfidentiality !== 'ALL'
                        ? 'Try relaxing your search filters.'
                        : 'Upload onboarding letters, KYC credentials, or exit forms to populate the vault.'}
                    </p>
                    {canUpload && (
                      <Button
                        onClick={() => setIsUploadModalOpen(true)}
                        size="sm"
                        className="mt-4 bg-indigo-600 hover:bg-indigo-700 text-xs text-white rounded-xl"
                      >
                        <Plus className="h-3.5 w-3.5 mr-1" /> Upload Document
                      </Button>
                    )}
                  </td>
                </tr>
              ) : (
                documents.map((doc) => {
                  const isExpiring = doc.expiresAt && new Date(doc.expiresAt).getTime() - Date.now() < 90 * 86400000;
                  const isExpired = doc.expiresAt && new Date(doc.expiresAt).getTime() < Date.now();

                  return (
                    <tr key={doc.id} className="hover:bg-muted/30 transition-colors group">
                      {/* Employee Info */}
                      <td className="p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-8 w-8 rounded-full bg-indigo-600/20 text-indigo-400 font-bold flex items-center justify-center text-xs shrink-0 border border-indigo-500/20">
                            {doc.employee ? `${doc.employee.firstName[0]}${doc.employee.lastName[0]}` : 'EM'}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground text-xs">
                              {doc.employee ? `${doc.employee.firstName} ${doc.employee.lastName}` : 'Unassigned'}
                            </div>
                            <div className="text-[10px] text-muted-foreground">
                              {doc.employee?.employeeId} &bull; {doc.employee?.department?.name || 'General'}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Document Details */}
                      <td className="p-3.5">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                          <span className="truncate max-w-[180px]">{doc.title}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span>{doc.fileSize}</span>
                          <span>&bull;</span>
                          <span>{new Date(doc.createdAt).toLocaleDateString()}</span>
                        </div>
                      </td>

                      {/* Category & SubCategory */}
                      <td className="p-3.5">
                        <div className="text-xs font-medium text-foreground">
                          {CATEGORY_MAP[doc.category]?.label || doc.category}
                        </div>
                        {doc.subCategory && (
                          <span className="text-[10px] text-muted-foreground block truncate max-w-[140px]">
                            {doc.subCategory}
                          </span>
                        )}
                      </td>

                      {/* Confidentiality */}
                      <td className="p-3.5">{getConfidentialityBadge(doc.confidentialityLevel)}</td>

                      {/* Verification Status */}
                      <td className="p-3.5">
                        <div className="flex flex-col gap-1 items-start">
                          {getStatusBadge(doc.verificationStatus, doc.rejectionReason)}
                          {doc.verifiedBy && (
                            <span className="text-[9px] text-muted-foreground">By {doc.verifiedBy.email}</span>
                          )}
                        </div>
                      </td>

                      {/* Expiry Date */}
                      <td className="p-3.5">
                        {doc.expiresAt ? (
                          <div
                            className={`flex items-center gap-1 text-[11px] font-medium ${
                              isExpired
                                ? 'text-red-400'
                                : isExpiring
                                ? 'text-amber-400'
                                : 'text-muted-foreground'
                            }`}
                          >
                            <Calendar className="h-3 w-3 shrink-0" />
                            <span>{new Date(doc.expiresAt).toLocaleDateString()}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-[10px]">No expiry</span>
                        )}
                      </td>

                      {/* Acknowledgment */}
                      <td className="p-3.5">
                        {doc.acknowledgmentStatus === 'SIGNED' ? (
                          <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[9px]">
                            Signed
                          </Badge>
                        ) : doc.acknowledgmentStatus === 'ACKNOWLEDGED' ? (
                          <Badge className="bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[9px]">
                            Acknowledged
                          </Badge>
                        ) : doc.acknowledgmentStatus === 'PENDING_SIGNATURE' ||
                          doc.acknowledgmentStatus === 'PENDING_ACK' ? (
                          <Badge className="bg-amber-500/20 text-amber-400 border border-amber-500/30 text-[9px]">
                            Pending Action
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-[10px]">None required</span>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="p-3.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openDossierModal(doc)}
                            className="h-7 w-7 text-muted-foreground hover:text-foreground hover:bg-muted"
                            title="View Dossier & Audit Logs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Button>

                          {canVerify && doc.verificationStatus === 'PENDING_REVIEW' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleVerify(doc.id, 'VERIFIED')}
                                className="h-7 w-7 text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10"
                                title="Approve Document"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => {
                                  setRejectionModalDoc(doc);
                                  setRejectionReason('');
                                }}
                                className="h-7 w-7 text-red-500 hover:text-red-400 hover:bg-red-500/10"
                                title="Reject Document"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}

                          {canDownload && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDownload(doc)}
                              className="h-7 w-7 text-muted-foreground hover:text-indigo-400 hover:bg-indigo-500/10"
                              title="Download Document"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </Button>
                          )}

                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleDelete(doc.id, doc.title)}
                              className="h-7 w-7 text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10"
                              title="Delete from Dossier"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── Upload Employee Document Modal ───────────────────────────────── */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card border border-border rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="text-base font-bold text-foreground flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-indigo-500" /> Upload Personnel & Lifecycle Document
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Securely attach confidential letters, credentials, or exit records to an employee dossier.
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => {
                  setIsUploadModalOpen(false);
                  setSelectedFile(null);
                }}
                className="h-8 w-8 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <form onSubmit={handleUploadSubmit} className="space-y-4 text-xs">
              {/* Target Employee Selection */}
              <div>
                <label className="font-semibold text-foreground block mb-1">Target Employee *</label>
                <select
                  required
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                >
                  <option value="">-- Select Employee --</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId}) &bull; {emp.department?.name || 'General'}
                    </option>
                  ))}
                </select>
              </div>

              {/* Category & Subcategory */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Lifecycle Category *</label>
                  <select
                    value={formData.category}
                    onChange={(e) => {
                      const newCat = e.target.value;
                      const subs = CATEGORY_MAP[newCat]?.subCategories || [];
                      setFormData({
                        ...formData,
                        category: newCat,
                        subCategory: subs[0] || '',
                      });
                    }}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    {Object.entries(CATEGORY_MAP).map(([key, cat]) => (
                      <option key={key} value={key}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Document Sub-Type</label>
                  <select
                    value={formData.subCategory}
                    onChange={(e) => setFormData({ ...formData, subCategory: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    {(CATEGORY_MAP[formData.category]?.subCategories || []).map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Document Title & Description */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">Document Title *</label>
                  <Input
                    required
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g., Offer Letter 2026 / Passport Copy"
                    className="bg-background text-xs rounded-xl"
                  />
                </div>
                <div>
                  <label className="font-semibold text-foreground block mb-1">Issued Date</label>
                  <Input
                    type="date"
                    value={formData.issuedAt}
                    onChange={(e) => setFormData({ ...formData, issuedAt: e.target.value })}
                    className="bg-background text-xs rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-foreground block mb-1">Description / Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Additional context or audit remarks..."
                  className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                />
              </div>

              {/* Confidentiality Level */}
              <div>
                <label className="font-semibold text-foreground block mb-1">Confidentiality Scoping *</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <div
                    onClick={() => setFormData({ ...formData, confidentialityLevel: 'EMPLOYEE_VISIBLE' })}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      formData.confidentialityLevel === 'EMPLOYEE_VISIBLE'
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-border bg-background/50 hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-emerald-400">
                      <ShieldCheck className="h-4 w-4" /> Employee Visible
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Accessible by Employee, Line Manager, and HR.
                    </p>
                  </div>

                  <div
                    onClick={() => setFormData({ ...formData, confidentialityLevel: 'MANAGER_AND_HR' })}
                    className={`p-3 rounded-xl border cursor-pointer transition-all ${
                      formData.confidentialityLevel === 'MANAGER_AND_HR'
                        ? 'border-purple-500 bg-purple-500/10'
                        : 'border-border bg-background/50 hover:bg-muted/40'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-purple-400">
                      <ShieldAlert className="h-4 w-4" /> Manager & HR
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Hidden from Employee; visible to Manager & HR.
                    </p>
                  </div>

                  <div
                    onClick={() =>
                      canViewConfidential &&
                      setFormData({ ...formData, confidentialityLevel: 'STRICTLY_CONFIDENTIAL_HR' })
                    }
                    className={`p-3 rounded-xl border transition-all ${
                      !canViewConfidential
                        ? 'opacity-40 cursor-not-allowed'
                        : 'cursor-pointer ' +
                          (formData.confidentialityLevel === 'STRICTLY_CONFIDENTIAL_HR'
                            ? 'border-rose-500 bg-rose-500/10'
                            : 'border-border bg-background/50 hover:bg-muted/40')
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold text-rose-400">
                      <Lock className="h-4 w-4" /> Strictly HR
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">
                      Exit forms, PIPs, investigations. HR only.
                    </p>
                  </div>
                </div>
              </div>

              {/* Expiry Date & Acknowledgment */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-foreground block mb-1">
                    Expiration Date (Passports/Visas/Licenses)
                  </label>
                  <Input
                    type="date"
                    value={formData.expiresAt}
                    onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                    className="bg-background text-xs rounded-xl"
                  />
                </div>

                <div>
                  <label className="font-semibold text-foreground block mb-1">Employee Acknowledgment</label>
                  <select
                    value={formData.acknowledgmentStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        acknowledgmentStatus: e.target.value as
                          | 'NOT_REQUIRED'
                          | 'PENDING_ACK'
                          | 'ACKNOWLEDGED'
                          | 'PENDING_SIGNATURE'
                          | 'SIGNED',
                      })
                    }
                    className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                  >
                    <option value="NOT_REQUIRED">Not Required</option>
                    <option value="PENDING_ACK">Requires Acknowledgment Click</option>
                    <option value="PENDING_SIGNATURE">Requires E-Signature</option>
                  </select>
                </div>
              </div>

              {/* File Attachment Drag/Drop Box */}
              <div>
                <label className="font-semibold text-foreground block mb-1">Attach File</label>
                <div className="border-2 border-dashed border-border rounded-2xl p-4 text-center hover:border-indigo-500/60 transition-colors bg-muted/20">
                  <Upload className="h-6 w-6 text-indigo-400 mx-auto mb-1.5" />
                  <p className="font-medium text-foreground">Click to browse or drag file here</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    Supports PDF, DOCX, PNG, JPG up to 25MB (Encrypted storage)
                  </p>
                  <input
                    type="file"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        setSelectedFile(file);
                        setFormData((prev) => ({
                          ...prev,
                          title: prev.title || file.name.replace(/\.[^/.]+$/, ''),
                          fileName: file.name,
                          fileSize: `${(file.size / (1024 * 1024)).toFixed(2)} MB`,
                          mimeType: file.type || 'application/pdf',
                        }));
                      }
                    }}
                    className="hidden"
                    id="employee-doc-file-input"
                  />
                  {selectedFile ? (
                    <div className="mt-3 p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl flex items-center justify-between">
                      <div className="flex items-center gap-2 overflow-hidden text-left">
                        <FileCheck className="h-5 w-5 text-emerald-400 shrink-0" />
                        <div className="truncate">
                          <p className="text-xs font-semibold text-emerald-400 truncate">{selectedFile.name}</p>
                          <p className="text-[10px] text-muted-foreground">
                            {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB &bull; {selectedFile.type || 'Binary file'}
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setSelectedFile(null);
                          setFormData((prev) => ({ ...prev, fileName: '', fileSize: '', mimeType: '' }));
                        }}
                        className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-400"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <label
                      htmlFor="employee-doc-file-input"
                      className="inline-block mt-3 px-3 py-1.5 bg-indigo-600/20 text-indigo-400 font-semibold rounded-lg cursor-pointer hover:bg-indigo-600/30 text-xs"
                    >
                      Select Local File
                    </label>
                  )}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsUploadModalOpen(false);
                    setSelectedFile(null);
                  }}
                  className="rounded-xl text-xs"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold px-4"
                >
                  {isSubmitting ? 'Uploading...' : 'Save to Dossier'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ─── Dossier Detail & Immutable Audit Trail Modal ─────────────────── */}
      {isDossierModalOpen && activeDossierDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card border border-border rounded-3xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-6">
            <div className="flex items-start justify-between pb-3 border-b border-border">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-foreground">{activeDossierDoc.title}</h3>
                  {getConfidentialityBadge(activeDossierDoc.confidentialityLevel)}
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Dossier for {activeDossierDoc.employee?.firstName} {activeDossierDoc.employee?.lastName} (
                  {activeDossierDoc.employee?.employeeId})
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsDossierModalOpen(false)}
                className="h-8 w-8 rounded-full"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Document Details Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-muted/30 p-4 rounded-2xl border border-border/50 text-xs">
              <div>
                <span className="text-muted-foreground text-[10px] block">Category</span>
                <span className="font-semibold text-foreground">
                  {CATEGORY_MAP[activeDossierDoc.category]?.label || activeDossierDoc.category}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] block">Sub-Type</span>
                <span className="font-semibold text-foreground">{activeDossierDoc.subCategory || 'General'}</span>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] block">Verification</span>
                <div className="mt-0.5">
                  {getStatusBadge(activeDossierDoc.verificationStatus, activeDossierDoc.rejectionReason)}
                </div>
              </div>
              <div>
                <span className="text-muted-foreground text-[10px] block">Acknowledgment</span>
                <span className="font-semibold text-foreground">{activeDossierDoc.acknowledgmentStatus}</span>
              </div>
            </div>

            {/* Review Action Panel for Pending Documents */}
            {canVerify && activeDossierDoc.verificationStatus === 'PENDING_REVIEW' && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-amber-400 flex items-center gap-1.5">
                    <Clock className="h-4 w-4" /> Review & Verification Action
                  </p>
                  <p className="text-muted-foreground mt-0.5">
                    Verify compliance of this document or reject with written feedback.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    size="sm"
                    onClick={() => handleVerify(activeDossierDoc.id, 'VERIFIED')}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs rounded-xl gap-1"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => {
                      setRejectionModalDoc(activeDossierDoc);
                      setRejectionReason('');
                    }}
                    className="text-xs rounded-xl gap-1"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Reject
                  </Button>
                </div>
              </div>
            )}

            {/* Immutable Audit Trail Timeline */}
            <div>
              <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 mb-3">
                <History className="h-4 w-4 text-indigo-400" /> Immutable Compliance Audit Trail
              </h4>
              <div className="bg-background/60 border border-border rounded-2xl p-4 space-y-3 max-h-56 overflow-y-auto">
                {activeDossierDoc.auditLogs && activeDossierDoc.auditLogs.length > 0 ? (
                  activeDossierDoc.auditLogs.map((log) => (
                    <div key={log.id} className="flex items-start gap-3 text-xs border-b border-border/40 pb-2.5 last:border-0 last:pb-0">
                      <div className="h-6 w-6 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                        {log.action[0]}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-foreground text-xs">{log.action}</span>
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{log.details || 'Action completed'}</p>
                        <div className="text-[9px] text-muted-foreground/70 mt-0.5 flex gap-2">
                          <span>User: {log.user?.email || 'System'}</span>
                          {log.ipAddress && <span>IP: {log.ipAddress}</span>}
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground text-center py-4">No audit actions logged yet.</p>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex items-center justify-between pt-3 border-t border-border">
              {canDelete && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleDelete(activeDossierDoc.id, activeDossierDoc.title)}
                  className="text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 text-xs rounded-xl"
                >
                  <Trash2 className="h-3.5 w-3.5 mr-1" /> Delete Document
                </Button>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setIsDossierModalOpen(false)}
                  className="rounded-xl text-xs"
                >
                  Close
                </Button>
                {canDownload && (
                  <Button
                    size="sm"
                    onClick={() => handleDownload(activeDossierDoc)}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs gap-1.5"
                  >
                    <Download className="h-3.5 w-3.5" /> Download File
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── Reject Document Feedback Modal ───────────────────────────────── */}
      {rejectionModalDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in">
          <div className="bg-card border border-border rounded-2xl w-full max-w-md p-5 shadow-2xl space-y-4">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <XCircle className="h-4 w-4 text-red-500" /> Reject Document
            </h3>
            <p className="text-xs text-muted-foreground">
              Please specify the rejection reason for &quot;{rejectionModalDoc.title}&quot;. The employee will be
              notified to re-upload.
            </p>

            <textarea
              rows={3}
              required
              value={rejectionReason}
              onChange={(e) => setRejectionReason(e.target.value)}
              placeholder="e.g., Passport page is blurry, or expiry date does not match..."
              className="w-full bg-background border border-border rounded-xl p-2.5 text-xs text-foreground focus:ring-2 focus:ring-red-500 focus:outline-none"
            />

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRejectionModalDoc(null)}
                className="text-xs rounded-xl"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={!rejectionReason.trim()}
                onClick={() => handleVerify(rejectionModalDoc.id, 'REJECTED', rejectionReason)}
                className="text-xs rounded-xl"
              >
                Confirm Rejection
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
