'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { ItIdentitySsoTab } from '@/components/portal/it/ItIdentitySsoTab';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function ItIdentityPage() {
  return (
    <HasPermission anyPermission={['it.manage', 'user.update']}>
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Link href="/portal/it" className="hover:text-foreground transition-colors">
            IT Infrastructure
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-bold">Identity, SSO & Kill-Switch</span>
        </div>

        <PageHeader
          title="Identity Provider, SSO Governance & SCIM Sync"
          description="Manage Google Workspace, Azure AD & Okta SAML integrations, monitor SCIM auto-provisioning streams, and execute emergency offboarding session kill-switches."
        />

        <ItIdentitySsoTab />
      </div>
    </HasPermission>
  );
}
