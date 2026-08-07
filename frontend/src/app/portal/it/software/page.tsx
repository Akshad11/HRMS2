'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { ItSoftwareVaultTab } from '@/components/portal/it/ItSoftwareVaultTab';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function ItSoftwarePage() {
  return (
    <HasPermission anyPermission={['it.manage', 'it.software.request']}>
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Link href="/portal/it" className="hover:text-foreground transition-colors">
            IT Infrastructure
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-bold">Software & Key Vault</span>
        </div>

        <PageHeader
          title="SaaS License Tracker & Credentials Secret Vault"
          description="Track SaaS seat allocation, monthly application spend, renewal alerts, and unmask AES-256 encrypted production API credentials."
        />

        <ItSoftwareVaultTab />
      </div>
    </HasPermission>
  );
}
