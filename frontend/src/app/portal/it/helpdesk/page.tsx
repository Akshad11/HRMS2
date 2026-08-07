'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { ItHelpdeskSlaTab } from '@/components/portal/it/ItHelpdeskSlaTab';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

export default function ItHelpdeskPage() {
  return (
    <HasPermission anyPermission={['it.manage', 'helpdesk.view']}>
      <div className="space-y-6">
        {/* Breadcrumb & Header */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground font-medium">
          <Link href="/portal/it" className="hover:text-foreground transition-colors">
            IT Infrastructure
          </Link>
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="text-foreground font-bold">Helpdesk SLA Queue</span>
        </div>

        <PageHeader
          title="IT Helpdesk & ITSM SLA Queue"
          description="Manage IT service desk tickets, monitor real-time SLA countdown timers, assign tech agents, and resolve infrastructure issues."
        />

        <ItHelpdeskSlaTab />
      </div>
    </HasPermission>
  );
}
