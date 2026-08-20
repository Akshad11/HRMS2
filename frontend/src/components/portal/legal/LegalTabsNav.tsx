'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutDashboard, FileText, FolderLock, Settings2 } from 'lucide-react';

export function LegalTabsNav() {
  const pathname = usePathname();

  const tabs = [
    {
      name: 'Overview',
      href: '/portal/legal',
      icon: LayoutDashboard,
      exact: true,
      description: 'Legal summary & metrics',
    },
    {
      name: 'Workflows & Compliance',
      href: '/portal/legal/workflows',
      icon: FileText,
      exact: false,
      description: 'NDAs, vetting & grievances',
    },
    {
      name: 'Document Vault',
      href: '/portal/legal/vault',
      icon: FolderLock,
      exact: false,
      description: 'Enterprise contract repository',
    },
    {
      name: 'Template Builder',
      href: '/portal/legal/builder',
      icon: Settings2,
      exact: false,
      description: 'Custom contract & policy generator',
    },
  ];

  const isActive = (tab: typeof tabs[0]) => {
    if (tab.exact) {
      return pathname === tab.href;
    }
    return pathname.startsWith(tab.href);
  };

  return (
    <div className="w-full bg-slate-900/60 backdrop-blur-xl border border-slate-800/80 rounded-2xl p-1.5 mb-8 shadow-xl shadow-slate-950/40">
      <nav className="flex flex-wrap items-center gap-1.5" aria-label="Legal portal navigation">
        {tabs.map((tab) => {
          const active = isActive(tab);
          const Icon = tab.icon;

          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`group relative flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                active
                  ? 'bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-indigo-500/10 text-amber-300 border border-amber-500/30 shadow-lg shadow-amber-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent'
              }`}
            >
              <div
                className={`p-2 rounded-lg transition-colors ${
                  active
                    ? 'bg-amber-500/20 text-amber-300 shadow-sm shadow-amber-500/20'
                    : 'bg-slate-800/80 text-slate-400 group-hover:text-slate-200 group-hover:bg-slate-700/60'
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="flex flex-col">
                <span className="font-semibold tracking-wide text-xs sm:text-sm">{tab.name}</span>
                <span className="text-[11px] text-slate-500 font-normal group-hover:text-slate-400 hidden lg:inline">
                  {tab.description}
                </span>
              </div>
              {active && (
                <div className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-8 h-1 bg-gradient-to-r from-amber-400 to-amber-600 rounded-full shadow-sm shadow-amber-500/50" />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
