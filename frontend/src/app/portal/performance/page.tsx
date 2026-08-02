'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Target, Award } from 'lucide-react';

export default function PerformancePage() {
  return (
    <HasPermission permission="performance.view">
      <div className="space-y-8">
        <PageHeader title="Performance & OKRs" description="Quarterly key results, manager feedback reviews, self-appraisals, and performance ratings." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <Target className="h-6 w-6 text-purple-400" />
            <h3 className="text-sm font-bold text-white">Q3 OKR: Platform Scalability & Multi-Tenancy</h3>
            <p className="text-xs text-slate-400">Implement permission-driven dynamic routing and tenant isolation across modules.</p>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">Rating: 4.9 / 5.0</span>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
