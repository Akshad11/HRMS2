'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import Link from 'next/link';
import {
  Laptop,
  Globe,
  Timer,
  Lock,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  HardDrive,
  Key,
  UserX,
  Activity,
} from 'lucide-react';

export default function ItOverviewPage() {
  const modules = [
    {
      title: '1. Asset Lifecycle & Depreciation',
      description: 'Workstation inventory, straight-line financial depreciation, serial search & offboarding recovery.',
      href: '/portal/it/assets',
      icon: Laptop,
      color: 'text-cyan-500',
      bgColor: 'bg-cyan-500/10 border-cyan-500/30',
      badge: '124 Devices Tracked',
      badgeColor: 'bg-cyan-500/20 text-cyan-300',
    },
    {
      title: '2. Identity, SSO & Session Kill-Switch',
      description: 'Google Workspace, Azure AD & Okta SAML setup, SCIM auto-provisioning logs & emergency session kill-switch.',
      href: '/portal/it/identity',
      icon: Globe,
      color: 'text-indigo-500',
      bgColor: 'bg-indigo-500/10 border-indigo-500/30',
      badge: '3 Active Providers',
      badgeColor: 'bg-indigo-500/20 text-indigo-300',
    },
    {
      title: '3. IT Helpdesk & SLA Queue',
      description: 'IT service desk ticket queue, real-time SLA breach timers, category filters & IT agent assignment.',
      href: '/portal/it/helpdesk',
      icon: Timer,
      color: 'text-amber-500',
      bgColor: 'bg-amber-500/10 border-amber-500/30',
      badge: '1 Ticket Breached SLA',
      badgeColor: 'bg-amber-500/20 text-amber-300',
    },
    {
      title: '4. Software Licenses & Credentials Vault',
      description: 'SaaS seat utilization, monthly tool spend, seat allocation & AES-256 encrypted production key vault.',
      href: '/portal/it/software',
      icon: Lock,
      color: 'text-emerald-500',
      bgColor: 'bg-emerald-500/10 border-emerald-500/30',
      badge: '$4,678 / mo Spend',
      badgeColor: 'bg-emerald-500/20 text-emerald-300',
    },
  ];

  return (
    <HasPermission anyPermission={['it.manage', 'asset.assign', 'asset.view', 'helpdesk.view']}>
      <div className="space-y-8">
        {/* Page Header */}
        <PageHeader
          title="IT Infrastructure & Systems Management Hub"
          description="Centralized IT operations portal for workstation assets, SSO identity governance, helpdesk SLA timers, and encrypted credentials."
        />

        {/* Hero Hub Banner */}
        <div className="p-6 rounded-3xl bg-gradient-to-br from-cyan-950 via-slate-900 to-indigo-950 border border-cyan-800/40 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-xs font-bold border border-cyan-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Enterprise IT Operations Suite</span>
            </div>
            <h2 className="text-xl font-extrabold tracking-tight">
              Modular IT Management Directory
            </h2>
            <p className="text-xs text-cyan-200">
              Select a dedicated IT module page below to manage hardware assets, identity SSO, helpdesk SLAs, or software vaults.
            </p>
          </div>

          <div className="flex items-center gap-2 font-mono text-xs bg-slate-950/80 p-3 rounded-2xl border border-slate-800">
            <ShieldCheck className="h-4 w-4 text-cyan-400" />
            <span className="text-slate-400">VPN Status:</span>
            <span className="text-emerald-400 font-bold">Connected • Secure</span>
          </div>
        </div>

        {/* 4 Module Page Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <Link
                key={m.href}
                href={m.href}
                className="group bg-card border border-border hover:border-indigo-500/50 rounded-3xl p-6 space-y-4 flex flex-col justify-between shadow-xl transition-all duration-200 hover:-translate-y-1"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className={`p-3 rounded-2xl ${m.bgColor}`}>
                      <Icon className={`h-6 w-6 ${m.color}`} />
                    </div>
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${m.badgeColor}`}>
                      {m.badge}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-foreground group-hover:text-indigo-500 transition-colors">
                    {m.title}
                  </h3>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    {m.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-border/50 text-xs font-bold text-indigo-500 group-hover:translate-x-1 transition-transform">
                  <span>Open Dedicated Page</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </HasPermission>
  );
}
