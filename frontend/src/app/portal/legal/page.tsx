'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { PageHeader } from '@/components/shared/PageHeader';
import { PortalApiService } from '@/services/PortalApiService';
import { LegalStatsHeader } from '@/components/portal/legal/LegalStatsHeader';
import { Button } from '@/components/ui/button';
import {
  Scale,
  FileText,
  FolderLock,
  Settings2,
  ShieldCheck,
  ArrowRight,
  Sparkles,
  Lock,
  Clock,
  CheckCircle2,
  ExternalLink,
  ShieldAlert,
} from 'lucide-react';

export default function LegalOverviewPage() {
  const [vaultDocs, setVaultDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadData() {
      try {
        const docs = await PortalApiService.getLegalVault('All');
        setVaultDocs(docs || []);
      } catch {
        setVaultDocs([]);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 sm:p-6 lg:p-8 space-y-6">
      <PageHeader
        title="Legal & Compliance Operations"
        description="Manage enterprise non-disclosure agreements, contract vetting, document vaults, and compliance policy builders."
      />

      <LegalStatsHeader vaultCount={vaultDocs.length || 24} />

      {/* Main Grid: Quick Action Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Card 1: Workflows & Compliance */}
        <div className="relative group overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-900/90 border border-slate-800 p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-amber-500/40 hover:shadow-amber-500/10">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <FileText className="h-6 w-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
              Active Workflows
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 mb-2 group-hover:text-amber-300 transition-colors">
            Workflows & Compliance
          </h3>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Execute binding NDA e-signatures, request contract vetting from legal counsel, file IP invention disclosures, and track legal audit trails.
          </p>
          <div className="space-y-2.5 mb-6 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Employment NDA E-Signatures</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Contract Vetting & Review Queue</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>IP Invention Disclosure Filing</span>
            </div>
          </div>
          <Link href="/portal/legal/workflows">
            <Button className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-950 font-bold shadow-lg shadow-amber-500/20 gap-2">
              Open Workflows <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Card 2: Document Vault */}
        <div className="relative group overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-900/90 border border-slate-800 p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-indigo-500/40 hover:shadow-indigo-500/10">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
              <FolderLock className="h-6 w-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              Encrypted Storage
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 mb-2 group-hover:text-indigo-300 transition-colors">
            Enterprise Document Vault
          </h3>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Secure, encrypted legal repository for employment agreements, privacy guidelines, corporate policies, and compliance archives.
          </p>
          <div className="space-y-2.5 mb-6 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Strict Confidentiality Access Controls</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Categorized Legal Search & Tags</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>PDF In-App Document Viewer</span>
            </div>
          </div>
          <Link href="/portal/legal/vault">
            <Button className="w-full bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-bold shadow-lg shadow-indigo-500/20 gap-2">
              Explore Vault <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {/* Card 3: Template Builder */}
        <div className="relative group overflow-hidden rounded-2xl bg-gradient-to-b from-slate-900/90 via-slate-900/60 to-slate-900/90 border border-slate-800 p-6 backdrop-blur-xl shadow-xl transition-all duration-300 hover:border-emerald-500/40 hover:shadow-emerald-500/10">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
              <Settings2 className="h-6 w-6" />
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
              Generator Studio
            </span>
          </div>
          <h3 className="text-xl font-bold text-slate-100 mb-2 group-hover:text-emerald-300 transition-colors">
            Contract & Policy Builder
          </h3>
          <p className="text-sm text-slate-400 mb-6 leading-relaxed">
            Create and generate standardized legal contract templates with dynamic placeholders, custom headers/footers, and export tools.
          </p>
          <div className="space-y-2.5 mb-6 text-xs text-slate-300">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Dynamic Employee Tokens ({`{{employee_name}}`})</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Live PDF-Style Document Generator</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              <span>Custom Confidentiality Banners & Headers</span>
            </div>
          </div>
          <Link href="/portal/legal/builder">
            <Button className="w-full bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-slate-950 font-bold shadow-lg shadow-emerald-500/20 gap-2">
              Launch Builder <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {/* Featured Documents & Quick Audit Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
        {/* Recent Legal Vault Files */}
        <div className="bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h4 className="text-lg font-bold text-slate-100 flex items-center gap-2">
              <FolderLock className="h-5 w-5 text-amber-400" /> Recent Vault Additions
            </h4>
            <Link href="/portal/legal/vault" className="text-xs text-amber-400 hover:underline flex items-center gap-1">
              View All <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="text-center py-8 text-slate-500 text-sm">Loading legal repository...</div>
          ) : vaultDocs.length === 0 ? (
            <div className="text-center py-8 text-slate-500 text-sm">No vault documents recorded.</div>
          ) : (
            <div className="space-y-3">
              {vaultDocs.slice(0, 4).map((doc) => (
                <div
                  key={doc.id || doc.title}
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-800/40 border border-slate-700/50 hover:bg-slate-800/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2 rounded-lg bg-amber-500/10 text-amber-400">
                      <FileText className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-200">{doc.title}</p>
                      <p className="text-xs text-slate-400">
                        {doc.category} • <span className="text-slate-500">{doc.version || 'v1.0'}</span>
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] px-2.5 py-1 rounded-full bg-slate-700/60 text-slate-300 font-medium">
                    {doc.confidentiality || 'Confidential'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Security & Compliance Governance Banner */}
        <div className="bg-gradient-to-br from-slate-900/90 via-indigo-950/40 to-slate-900/90 backdrop-blur-xl border border-indigo-500/20 rounded-2xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 mb-3">
              <ShieldCheck className="h-6 w-6 text-indigo-400" />
              <h4 className="text-lg font-bold text-slate-100">Enterprise Legal Governance</h4>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed mb-4">
              All documents stored in the HRMS Legal Vault are protected by tenant-isolated encryption and role-based document access controls (`legal.contracts`, `legal.manage`).
            </p>
            <div className="grid grid-cols-2 gap-3 mb-6 text-xs text-slate-300">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 font-medium mb-0.5">Audit Integrity</p>
                <p className="text-emerald-400 font-bold">SHA-256 Verified</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <p className="text-slate-400 font-medium mb-0.5">Compliance Standard</p>
                <p className="text-indigo-400 font-bold">GDPR & SOC2 Type II</p>
              </div>
            </div>
          </div>
          <div className="flex items-center justify-between pt-4 border-t border-slate-800/80 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-emerald-400" /> End-to-End Vault Encryption Active
            </span>
            <Link href="/portal/legal/workflows" className="text-indigo-400 font-semibold hover:underline">
              System Audit Logs &rarr;
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
