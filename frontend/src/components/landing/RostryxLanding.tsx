'use client';

import React from 'react';
import Link from 'next/link';
import {
  Sparkles,
  Users,
  Clock,
  DollarSign,
  ShieldCheck,
  Building2,
  CheckCircle2,
  ArrowRight,
  FileText,
} from 'lucide-react';

export function RostryxLanding({ appUrl = '/login' }: { appUrl?: string }) {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white shadow-lg">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-extrabold text-lg tracking-tight text-white">Rostryx</span>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-slate-300">
            <a href="#features" className="hover:text-white transition-colors">Platform</a>
            <a href="#pricing" className="hover:text-white transition-colors">Plans</a>
            <Link
              href={appUrl}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-colors"
            >
              Sign In to HRMS
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-28 text-center space-y-6">
        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
          Multi-Tenant Workforce &amp; Payroll OS
        </span>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Modern HR, Attendance &amp; Payroll Built for Growing Teams
        </h1>
        <p className="text-sm md:text-base text-slate-400 max-w-2xl mx-auto">
          Rostryx unifies employee lifecycle management, shift rosters, leave approvals, payroll disbursement, and legal compliance vaults in one isolated multi-tenant platform.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href={appUrl}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm shadow-lg"
          >
            Launch Rostryx HRMS <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#pricing"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-bold text-sm"
          >
            View Plans
          </a>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
        {[
          {
            icon: Users,
            title: 'Org & RBAC Hierarchy',
            desc: 'Pre-seeded role templates for HR Manager, Legal Manager, Team Leader, and Employees with granular permission scopes.',
          },
          {
            icon: Clock,
            title: 'Live Attendance & Shifts',
            desc: 'Real-time clock-in/out sessions, break tracking, shift rosters, and manager approval workflows.',
          },
          {
            icon: DollarSign,
            title: 'Automated Payroll Runs',
            desc: 'Configurable salary components, PF/tax deductions, persisted payroll runs, and instant payslip exports.',
          },
          {
            icon: FileText,
            title: 'Legal & Document Vault',
            desc: 'Confidentiality-scoped personnel dossiers, NDA acknowledgments, and verification audit trails.',
          },
          {
            icon: Building2,
            title: 'Multi-Tenant Isolation',
            desc: 'Dedicated tenant workspaces with custom branding, SMTP mailers, and automated backup/restore.',
          },
          {
            icon: ShieldCheck,
            title: 'Enterprise Security',
            desc: 'JWT + MFA authentication, full Super Admin activity auditing, and strict tenant boundary enforcement.',
          },
        ].map((f) => {
          const Icon = f.icon;
          return (
            <div key={f.title} className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-3">
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">{f.title}</h3>
              <p className="text-xs text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          );
        })}
      </section>

      {/* Pricing */}
      <section id="pricing" className="max-w-7xl mx-auto px-6 py-16 w-full">
        <div className="text-center mb-10 space-y-2">
          <h2 className="text-2xl md:text-3xl font-extrabold text-white">Simple, Predictable Plans</h2>
          <p className="text-xs text-slate-400">Scale workspaces, employees, and document storage as your organization grows.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { name: 'Starter', price: '$49/mo', items: ['Up to 10 Users', '10 GB Vault Storage', 'Attendance & Leave'] },
            { name: 'Professional', price: '$199/mo', items: ['Up to 100 Users', '500 GB Vault Storage', 'Payroll & Legal Vault'] },
            { name: 'Enterprise', price: 'Custom', items: ['1,000+ Users', '5 TB Vault Storage', 'Dedicated Support & Audit Exports'] },
          ].map((plan) => (
            <div key={plan.name} className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col justify-between space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                <p className="text-3xl font-black text-indigo-400">{plan.price}</p>
                <ul className="space-y-2">
                  {plan.items.map((item) => (
                    <li key={item} className="flex items-center gap-2 text-xs text-slate-300">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" /> {item}
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={appUrl}
                className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold text-center"
              >
                Get Started
              </Link>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-800 py-6 text-center text-xs text-slate-500">
        © 2026 Rostryx. All rights reserved.
      </footer>
    </div>
  );
}
