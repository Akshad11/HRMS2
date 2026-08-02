'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Network, Building2, User } from 'lucide-react';

export default function OrganizationPage() {
  return (
    <HasPermission permission="organization.view">
      <div className="space-y-8">
        <PageHeader title="Organization Directory & Tree" description="Explore corporate reporting hierarchy, department structures, and office locations." />
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-6">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Network className="h-4 w-4 text-indigo-400" /> Reporting Structure Tree
          </h3>

          <div className="space-y-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-indigo-600 flex items-center justify-center font-bold text-white">SA</div>
              <div>
                <h4 className="font-bold text-white text-sm">System Super Administrator</h4>
                <p className="text-[11px] text-indigo-400">Chief Executive Officer · System HQ</p>
              </div>
            </div>

            <div className="pl-6 border-l-2 border-slate-800 space-y-3">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-purple-600 flex items-center justify-center font-bold text-white">SJ</div>
                <div>
                  <h4 className="font-bold text-white">Sarah Jenkins</h4>
                  <p className="text-[11px] text-purple-400">HR Director · Human Resources</p>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 flex items-center gap-3">
                <div className="h-9 w-9 rounded-full bg-cyan-600 flex items-center justify-center font-bold text-white">AR</div>
                <div>
                  <h4 className="font-bold text-white">Alex Rivera</h4>
                  <p className="text-[11px] text-cyan-400">Lead Software Architect · Engineering</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
