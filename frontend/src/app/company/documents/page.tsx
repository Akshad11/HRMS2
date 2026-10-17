'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Users, FolderLock } from 'lucide-react';
import { EmployeeDocumentVaultTab } from '@/components/documents/EmployeeDocumentVaultTab';
import { CompanyPoliciesTab } from '@/components/documents/CompanyPoliciesTab';

export default function AdminDocumentsPage() {
  const [activeTab, setActiveTab] = useState<'COMPANY_POLICIES' | 'EMPLOYEE_DOSSIERS'>('COMPANY_POLICIES');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise Document Vault & Confidential Records"
        description="Centralized document management for company policies, employee handbooks, regulatory compliance, and confidential employee lifecycle dossiers."
      />

      {/* Tabs Header */}
      <div className="flex border-b border-border/80 gap-6">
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
      </div>

      {activeTab === 'COMPANY_POLICIES' ? (
        <CompanyPoliciesTab />
      ) : (
        <EmployeeDocumentVaultTab />
      )}
    </div>
  );
}
