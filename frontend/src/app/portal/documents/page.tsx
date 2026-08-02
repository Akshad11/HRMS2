'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { FileText, Download, Upload } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function DocumentsPage() {
  return (
    <HasPermission permission="documents.view">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <PageHeader title="Document Vault" description="Access official company contracts, offer letters, NDA policies, and tax receipts." />
          <HasPermission permission="documents.upload">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 rounded-xl">
              <Upload className="h-4 w-4" /> Upload Document
            </Button>
          </HasPermission>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-indigo-400" />
              <div>
                <h4 className="text-xs font-bold text-white">Acme Employee Handbook 2026.pdf</h4>
                <span className="text-[10px] text-slate-400">Policy · 2.4 MB</span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="border-slate-800 text-slate-300 text-xs gap-1 rounded-xl">
              <Download className="h-3.5 w-3.5" /> Download
            </Button>
          </div>

          <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FileText className="h-6 w-6 text-purple-400" />
              <div>
                <h4 className="text-xs font-bold text-white">Information Security & NDA Policy.pdf</h4>
                <span className="text-[10px] text-slate-400">Legal · 1.1 MB</span>
              </div>
            </div>
            <Button size="sm" variant="outline" className="border-slate-800 text-slate-300 text-xs gap-1 rounded-xl">
              <Download className="h-3.5 w-3.5" /> Download
            </Button>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
