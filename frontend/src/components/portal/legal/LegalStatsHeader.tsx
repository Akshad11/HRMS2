'use client';

import React from 'react';
import { FolderLock, FileCheck, ShieldCheck, Scale } from 'lucide-react';

interface LegalStatsHeaderProps {
  vaultCount?: number;
  activeNdas?: number;
  pendingVetting?: number;
  complianceScore?: string;
}

export function LegalStatsHeader({
  vaultCount = 24,
  activeNdas = 18,
  pendingVetting = 3,
  complianceScore = '99.8%',
}: LegalStatsHeaderProps) {
  const stats = [
    {
      title: 'Vault Documents',
      value: vaultCount,
      change: 'Encrypted & Indexed',
      icon: FolderLock,
      color: 'from-amber-500/20 to-amber-600/10 text-amber-400 border-amber-500/30',
    },
    {
      title: 'Active NDAs',
      value: activeNdas,
      change: '100% Enforced',
      icon: FileCheck,
      color: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400 border-emerald-500/30',
    },
    {
      title: 'Pending Vetting',
      value: pendingVetting,
      change: 'Legal Counsel Queue',
      icon: Scale,
      color: 'from-blue-500/20 to-blue-600/10 text-blue-400 border-blue-500/30',
    },
    {
      title: 'Compliance Score',
      value: complianceScore,
      change: 'SOC2 & GDPR Audit',
      icon: ShieldCheck,
      color: 'from-indigo-500/20 to-indigo-600/10 text-indigo-400 border-indigo-500/30',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      {stats.map((stat, i) => {
        const Icon = stat.icon;
        return (
          <div
            key={i}
            className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${stat.color} p-5 border backdrop-blur-xl transition-all duration-300 hover:scale-[1.02] shadow-lg shadow-slate-950/30`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">{stat.title}</p>
                <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-100 mt-1">{stat.value}</h3>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-700/50 shadow-inner">
                <Icon className="h-6 w-6" />
              </div>
            </div>
            <div className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-current animate-pulse" />
              {stat.change}
            </div>
          </div>
        );
      })}
    </div>
  );
}
