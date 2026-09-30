'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, DocumentItem } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Plus, Trash2, Download, ShieldCheck, FileCheck, X, Users, Lock, FolderLock } from 'lucide-react';
import { EmployeeDocumentVaultTab } from '@/components/documents/EmployeeDocumentVaultTab';

export default function AdminDocumentsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'EMPLOYEE_DOSSIERS' | 'COMPANY_POLICIES'>('EMPLOYEE_DOSSIERS');
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    category: 'Policy',
    fileUrl: '/docs/sample.pdf',
    fileSize: '1.5 MB',
  });

  const fetchDocs = async () => {
    try {
      const data = await CompanyApiService.getDocuments();
      setDocuments(data);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title) return;

    setIsSaving(true);
    try {
      await CompanyApiService.createDocument(formData);
      addToast({ type: 'success', title: 'Document Uploaded', message: `${formData.title} added to vault.` });
      setIsModalOpen(false);
      setFormData({ title: '', category: 'Policy', fileUrl: '/docs/sample.pdf', fileSize: '1.5 MB' });
      fetchDocs();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete document ${title}?`)) return;
    try {
      await CompanyApiService.deleteDocument(id);
      addToast({ type: 'info', title: 'Document Removed', message: `${title} deleted.` });
      fetchDocs();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise Document Vault & Confidential Records"
        description="Centralized document management for employee lifecycle dossiers, verification records, company policies, and compliance contracts."
        actions={
          activeTab === 'COMPANY_POLICIES' ? (
            <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl">
              <Plus className="h-4 w-4" /> Upload Policy Document
            </Button>
          ) : undefined
        }
      />

      {/* Tabs Header */}
      <div className="flex border-b border-border/80 gap-6">
        <button
          onClick={() => setActiveTab('EMPLOYEE_DOSSIERS')}
          className={`flex items-center gap-2 pb-3 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'EMPLOYEE_DOSSIERS'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <Users className="h-4 w-4" /> Employee Personnel Vault & Dossiers
        </button>
        <button
          onClick={() => setActiveTab('COMPANY_POLICIES')}
          className={`flex items-center gap-2 pb-3 text-xs font-bold transition-colors border-b-2 ${
            activeTab === 'COMPANY_POLICIES'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          }`}
        >
          <FolderLock className="h-4 w-4" /> Company Policies & Handbooks
        </button>
      </div>

      {activeTab === 'EMPLOYEE_DOSSIERS' ? (
        <EmployeeDocumentVaultTab />
      ) : (
        /* Document List */
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
          <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Document Name</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">File Size</th>
                <th className="p-3.5">Compliance Status</th>
                <th className="p-3.5 text-right rounded-r-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {documents.map((doc) => (
                <tr key={doc.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5 flex items-center gap-3">
                    <div className="p-2 rounded-xl bg-indigo-600/20 text-indigo-500 shrink-0">
                      <FileText className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-foreground">{doc.title}</span>
                  </td>
                  <td className="p-3.5">
                    <Badge variant="outline" className="text-[10px] font-bold">
                      {doc.category}
                    </Badge>
                  </td>
                  <td className="p-3.5 font-mono text-muted-foreground">{doc.fileSize}</td>
                  <td className="p-3.5">
                    <span className="text-emerald-500 font-bold flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" /> Verified Compliant
                    </span>
                  </td>
                  <td className="p-3.5 text-right space-x-2">
                    <Button size="sm" variant="outline" onClick={() => alert(`Downloading ${doc.title}`)} className="text-xs font-bold gap-1">
                      <Download className="h-3.5 w-3.5 text-indigo-500" /> Download
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(doc.id, doc.title)} className="text-rose-500 hover:text-rose-600 h-8 w-8 p-0">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </td>
                </tr>
              ))}
              {documents.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-muted-foreground">No documents uploaded to vault.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <FileText className="h-5 w-5 text-indigo-500" /> Upload Document
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Document Title</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Code of Ethics & Conduct 2026.pdf"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Category Tag</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                >
                  <option value="Policy">Policy</option>
                  <option value="Handbook">Handbook</option>
                  <option value="Contract">Contract</option>
                  <option value="Compliance">Compliance</option>
                </select>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5">
                  {isSaving ? 'Uploading...' : 'Save Document'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
