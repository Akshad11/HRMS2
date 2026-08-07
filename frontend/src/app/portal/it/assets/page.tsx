'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { ItAssetLifecycleTab } from '@/components/portal/it/ItAssetLifecycleTab';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function ItAssetsPage() {
  return (
    <HasPermission anyPermission={['it.manage', 'asset.assign', 'asset.view']}>
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Link href="/portal/it" className="hover:text-foreground transition-colors">
            IT Infrastructure
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-bold">Assets & Depreciation</span>
        </div>

        <PageHeader
          title="Item Master & IT Asset Lifecycle Console"
          description="Manage employee hardware distribution, register new items into the asset master catalog, and calculate straight-line financial depreciation."
        />

        <ItAssetLifecycleTab />
      </div>
    </HasPermission>
  );
}
