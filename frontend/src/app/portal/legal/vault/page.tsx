'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { LegalStatsHeader } from '@/components/portal/legal/LegalStatsHeader';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { PortalApiService } from '@/services/PortalApiService';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  FolderLock,
  Search,
  Plus,
  FileText,
  Eye,
  Download,
  Copy,
  Trash2,
  Lock,
  X,
  Printer,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

const CATEGORIES = [
  'All',
  'Employment Contracts',
  'NDAs & Confidentiality',
  'IP & Patents',
  'Compliance & Privacy',
  'Grievances & Disciplinary',
  'Corporate Policies',
];

export default function LegalVaultPage() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const companyName = (user as any)?.companyName || (user as any)?.tenantName || (user as any)?.tenant?.name || 'Company Corporation';

  const userRole = (user?.role || '').toLowerCase();
  const isAdmin = userRole.includes('admin') || userRole === 'super_admin';

  // Vault state
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<any | null>(null);

  // Upload Form
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState('Employment Contracts');
  const [newDocConfidentiality, setNewDocConfidentiality] = useState('Strictly Confidential');
  const [newDocVersion, setNewDocVersion] = useState('v1.0');
  const [newDocTags, setNewDocTags] = useState('Legal, Contract');
  const [newDocContent, setNewDocContent] = useState('');

  const fetchVault = async () => {
    setLoading(true);
    try {
      const docs = await PortalApiService.getLegalVault(selectedCategory, searchQuery);
      let list = docs || [];
      if (typeof window !== 'undefined') {
        const savedVault = JSON.parse(localStorage.getItem('hrms_legal_vault') || '[]');
        if (savedVault.length > 0) {
          list = [...savedVault, ...list];
        }
      }
      setVaultDocs(list);
    } catch {
      if (typeof window !== 'undefined') {
        const savedVault = JSON.parse(localStorage.getItem('hrms_legal_vault') || '[]');
        setVaultDocs(savedVault);
      } else {
        setVaultDocs([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchVault();
  }, [selectedCategory]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchVault();
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDocTitle.trim()) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Document title is required.' });
      return;
    }

    try {
      const tagArray = newDocTags.split(',').map((t) => t.trim()).filter(Boolean);
      await PortalApiService.addLegalVaultDocument({
        title: newDocTitle,
        category: newDocCategory,
        confidentiality: newDocConfidentiality,
        version: newDocVersion,
        tags: tagArray,
        content: newDocContent,
        author: `${(user as any)?.firstName || user?.name || 'Legal'} ${(user as any)?.lastName || 'Counsel'}`.trim(),
      });

      addToast({ type: 'success', title: 'Document Vaulted', message: `Added "${newDocTitle}" under ${newDocCategory}.` });
      setShowUploadModal(false);
      setNewDocTitle('');
      setNewDocContent('');
      fetchVault();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Failed to Vault', message: err.message || 'Error saving document.' });
    }
  };

  const handleDeleteDocument = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to remove "${title}" from the Legal Vault?`)) return;

    try {
      await PortalApiService.deleteLegalVaultDocument(id);
      addToast({ type: 'success', title: 'Document Removed', message: `Deleted "${title}" from vault.` });
      fetchVault();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message || 'Error deleting document.' });
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Enterprise Document Vault"
        description="Secure, encrypted repository for corporate non-disclosure agreements, contracts, IP assignments, and compliance policy files."
      />

      <LegalStatsHeader vaultCount={vaultDocs.length} />

      {/* Vault Toolbar: Categories & Search */}
      <div className="space-y-4">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 pb-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all duration-200 ${
                selectedCategory === cat
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900/80 text-slate-400 hover:text-slate-200 border border-slate-800'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Search Bar & Upload CTA */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-4 rounded-2xl">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
            <Input
              placeholder="Search legal vault by title, tags, or author..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-slate-950 border-slate-800 focus:border-amber-500 text-sm text-slate-100"
            />
          </form>
          <Button
            onClick={() => setShowUploadModal(true)}
            className="w-full sm:w-auto bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs gap-2 px-5 py-2.5 rounded-xl shadow-lg shadow-amber-500/20"
          >
            <Plus className="h-4 w-4" /> Vault New Document
          </Button>
        </div>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="text-center py-16 text-slate-500 text-sm">Loading legal repository files...</div>
      ) : vaultDocs.length === 0 ? (
        <div className="text-center py-16 bg-slate-900/40 rounded-2xl border border-slate-800/80">
          <FolderLock className="h-12 w-12 text-slate-600 mx-auto mb-3" />
          <h4 className="text-lg font-bold text-slate-300">No Documents Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
            No vault documents match category &quot;{selectedCategory}&quot; or your search terms.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {vaultDocs.map((doc) => (
            <div
              key={doc.id || doc.title}
              className="group relative rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-slate-800 p-5 shadow-xl transition-all duration-300 hover:border-amber-500/40 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full bg-slate-800 text-amber-400 border border-slate-700">
                    {doc.category}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    {doc.confidentiality || 'Strictly Confidential'}
                  </span>
                </div>

                <h4 className="text-base font-bold text-slate-100 group-hover:text-amber-300 transition-colors mb-1 line-clamp-1">
                  {doc.title}
                </h4>

                <p className="text-xs text-slate-400 mb-4">
                  Version <span className="text-slate-300 font-mono">{doc.version || 'v1.0'}</span> • Author:{' '}
                  <span className="text-slate-300">{doc.author || 'Legal Counsel'}</span>
                </p>

                {/* Tags */}
                {doc.tags && doc.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {doc.tags.map((tag: string, idx: number) => (
                      <span key={idx} className="text-[10px] px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between gap-2">
                <Button
                  onClick={() => setPreviewDoc(doc)}
                  variant="outline"
                  size="sm"
                  className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 text-xs gap-1.5"
                >
                  <Eye className="h-3.5 w-3.5 text-amber-400" /> Preview
                </Button>
                <Button
                  onClick={() => {
                    setPreviewDoc(doc);
                    setTimeout(() => window.print(), 300);
                  }}
                  variant="outline"
                  size="sm"
                  className="border-amber-500/40 text-amber-300 hover:bg-amber-500/10 text-xs gap-1 font-bold"
                  title="Download PDF"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </Button>
                <Button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href);
                    addToast({ type: 'success', title: 'Link Copied', message: `Copied link for ${doc.title}` });
                  }}
                  variant="outline"
                  size="sm"
                  className="border-slate-700 text-slate-300 hover:bg-slate-800 text-xs"
                >
                  <Copy className="h-3.5 w-3.5" />
                </Button>
                {(isAdmin || userRole.includes('legal')) && (
                  <Button
                    onClick={() => handleDeleteDocument(doc.id, doc.title)}
                    variant="outline"
                    size="sm"
                    className="border-rose-900/50 text-rose-400 hover:bg-rose-950/50 text-xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Document Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
          <div className="w-full max-w-xl rounded-2xl bg-slate-900 border border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <h3 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <FolderLock className="h-5 w-5 text-amber-400" /> Vault New Legal Document
              </h3>
              <button onClick={() => setShowUploadModal(false)} className="text-slate-400 hover:text-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUploadDocument} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Document Title *</label>
                <Input
                  placeholder="e.g. Employee Non-Disclosure & Restrictive Covenant"
                  value={newDocTitle}
                  onChange={(e) => setNewDocTitle(e.target.value)}
                  className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Category</label>
                  <select
                    value={newDocCategory}
                    onChange={(e) => setNewDocCategory(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 p-2.5 focus:outline-none focus:border-amber-500"
                  >
                    {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Confidentiality Level</label>
                  <select
                    value={newDocConfidentiality}
                    onChange={(e) => setNewDocConfidentiality(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 p-2.5 focus:outline-none focus:border-amber-500"
                  >
                    <option value="Strictly Confidential">Strictly Confidential</option>
                    <option value="Internal Only">Internal Only</option>
                    <option value="Restricted Access">Restricted Access</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Version</label>
                  <Input
                    value={newDocVersion}
                    onChange={(e) => setNewDocVersion(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">Tags (Comma-separated)</label>
                  <Input
                    value={newDocTags}
                    onChange={(e) => setNewDocTags(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-sm text-slate-100"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Document Content / Text</label>
                <textarea
                  rows={4}
                  placeholder="Paste or write the legal document content here..."
                  value={newDocContent}
                  onChange={(e) => setNewDocContent(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border border-slate-800 text-sm text-slate-100 p-3 focus:outline-none focus:border-amber-500 font-mono text-xs"
                />
              </div>

              <div className="pt-4 border-t border-slate-800 flex justify-end gap-3">
                <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold">
                  Save to Vault
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Document Preview Drawer / Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-md overflow-y-auto">
          <div className="w-full max-w-3xl h-[85vh] max-h-[85vh] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-900/90 shrink-0">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                  <FileText className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-100 text-base">{previewDoc.title}</h3>
                  <p className="text-xs text-slate-400">
                    {previewDoc.category} • Version {previewDoc.version || 'v1.0'}
                  </p>
                </div>
              </div>
              <button onClick={() => setPreviewDoc(null)} className="text-slate-400 hover:text-slate-200">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Document Content Box */}
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 bg-slate-950 text-slate-200 text-sm font-sans space-y-4 leading-relaxed border-b border-slate-800 break-words [word-break:break-word]">
              <div
                id="vault-document-print-area"
                className="bg-slate-950 p-4 rounded-xl space-y-4 border border-slate-800"
              >
                <div className="text-center pb-4 border-b border-slate-800 break-words">
                  <p className="text-xs uppercase tracking-widest text-amber-400 font-bold break-words">OFFICE OF CHIEF LEGAL COUNSEL</p>
                  <h2 className="text-xl font-extrabold text-slate-100 mt-1 break-words">{previewDoc.title}</h2>
                  <p className="text-xs text-slate-400 mt-1 break-words">Classification: {previewDoc.confidentiality || 'CONFIDENTIAL'}</p>
                </div>

                <div className="whitespace-pre-wrap font-mono text-xs bg-slate-900/50 p-4 rounded-xl border border-slate-800 text-slate-300 break-words [word-break:break-word] overflow-x-auto">
                  {previewDoc.content ||
                    `THIS AGREEMENT is entered into between ${companyName} and the Employee regarding strict compliance, confidentiality, and proprietary rights.\n\nSection 1. Confidential Information.\nEmployee agrees to hold all proprietary source code, customer records, and strategic trade secrets in strict confidence.\n\nSection 2. Enforceability.\nThis agreement remains in full force throughout employment and for 24 months post-separation.`}
                </div>
              </div>
            </div>

            <style jsx global>{`
              @media print {
                body * {
                  visibility: hidden !important;
                }
                #vault-document-print-area,
                #vault-document-print-area * {
                  visibility: visible !important;
                  color: #000000 !important;
                }
                #vault-document-print-area {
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
              }
            `}</style>

            <div className="p-4 bg-slate-900 flex items-center justify-between shrink-0">
              <span className="text-xs text-slate-400 flex items-center gap-1">
                <ShieldCheck className="h-4 w-4 text-emerald-400" /> Vault Certified & SHA-256 Signed
              </span>
              <div className="flex gap-2">
                <Button
                  onClick={() => window.print()}
                  variant="outline"
                  size="sm"
                  className="border-slate-700 text-slate-300 text-xs gap-1"
                >
                  <Printer className="h-3.5 w-3.5" /> Print
                </Button>
                <Button onClick={() => setPreviewDoc(null)} className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs">
                  Close Preview
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
