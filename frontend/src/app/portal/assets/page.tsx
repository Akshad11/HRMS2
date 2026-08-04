'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Package, Laptop, Monitor, RefreshCw, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PortalApiService } from '@/services/PortalApiService';

interface Asset {
  id: string;
  name: string;
  category: string;
  serialNumber: string;
  status: string;
}

export default function AssetsPage() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    setLoading(true);
    try {
      const data = await PortalApiService.getMyAssets();
      setAssets(data || []);
    } catch (e) {
      console.error('Failed to fetch assigned assets', e);
      setAssets([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <HasPermission permission="asset.view">
      <div className="space-y-8">
        <div className="flex items-center justify-between">
          <PageHeader
            title="Assigned Assets"
            description="View allocated company devices, serial numbers, and hardware inventory."
          />
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs space-y-3 bg-slate-900 border border-slate-800 rounded-3xl">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-cyan-400" />
            <p>Loading allocated assets...</p>
          </div>
        ) : assets.length === 0 ? (
          <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <Package className="h-10 w-10 text-slate-500 mx-auto" />
            <h3 className="text-sm font-bold text-white">No Assets Assigned</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              There are currently no laptops, monitors, or hardware devices allocated to your employee account.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {assets.map((asset) => {
              const isLaptop = (asset.category || '').toLowerCase().includes('laptop') || (asset.name || '').toLowerCase().includes('macbook') || (asset.name || '').toLowerCase().includes('laptop');
              const Icon = isLaptop ? Laptop : Monitor;

              return (
                <div key={asset.id} className="p-5 bg-slate-900 border border-slate-800 rounded-2xl flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-cyan-500/10 border border-cyan-500/30 shrink-0">
                    <Icon className="h-7 w-7 text-cyan-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-white truncate">{asset.name}</h4>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">
                      Serial: <span className="text-slate-200 font-mono font-bold">{asset.serialNumber}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/30">
                        {asset.status || 'Assigned'}
                      </span>
                      <span className="text-[10px] text-slate-500 font-mono uppercase">{asset.category}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </HasPermission>
  );
}
