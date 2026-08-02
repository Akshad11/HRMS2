'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Package, Laptop, Monitor } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AssetsPage() {
  return (
    <HasPermission permission="asset.view">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <PageHeader title="Assigned Assets" description="View allocated company devices, serial numbers, and submit hardware service requests." />
          <HasPermission permission="asset.request">
            <Button className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl">
              Request Hardware
            </Button>
          </HasPermission>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-4">
            <Laptop className="h-8 w-8 text-cyan-400 shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-white">MacBook Pro 16" M3 Max</h4>
              <p className="text-xs text-slate-400 font-mono">Serial: MBP-2026-091</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">Assigned to You</span>
            </div>
          </div>

          <div className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-4">
            <Monitor className="h-8 w-8 text-cyan-400 shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-white">Dell UltraSharp 32" 4K Monitor</h4>
              <p className="text-xs text-slate-400 font-mono">Serial: DEL-8821-X</p>
              <span className="inline-block mt-2 px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">Assigned to You</span>
            </div>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
