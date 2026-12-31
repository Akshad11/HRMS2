'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { BgvLinkBuilderTab } from '@/components/documents/BgvLinkBuilderTab';
import { ShieldAlert } from 'lucide-react';

export default function PortalHrBgvPage() {
  return (
    <HasPermission
      anyPermission={['hr.manage', 'employee_docs.verify', 'bgv.manage']}
      fallback={
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-white">HR Operations Access Required</h3>
          <p className="text-xs text-slate-400">
            You need <code className="font-mono text-rose-400">hr.manage</code> or <code className="font-mono text-rose-400">bgv.manage</code> permission to manage BGV candidate links.
          </p>
        </div>
      }
    >
      <div className="space-y-6">
        <PageHeader
          title="HR Operations — BGV Link Builder"
          description="Create customized Background Verification & KYC links for candidates, manage expiries/documents, and selectively re-request fields."
        />
        <BgvLinkBuilderTab />
      </div>
    </HasPermission>
  );
}
