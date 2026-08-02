'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Button } from '@/components/ui/button';
import { DollarSign, Download, FileText, ShieldCheck } from 'lucide-react';

export default function PayrollPage() {
  return (
    <HasPermission permission="payroll.view" fallback={
      <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-3">
        <ShieldCheck className="h-8 w-8 text-rose-500 mx-auto" />
        <h3 className="text-base font-bold text-white">Access Restricted</h3>
        <p className="text-xs text-slate-400">You do not have the required <code className="font-mono text-rose-400 font-bold">payroll.view</code> permission to view compensation data.</p>
      </div>
    }>
      <div className="space-y-8">
        <PageHeader
          title="Payroll & Payslips"
          description="View monthly salary statements, download tax deduction certificates, and inspect your CTC structure."
        />

        {/* CTC Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase">Annual CTC</span>
            <span className="text-2xl font-extrabold text-emerald-400 block">$125,000.00</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase">Monthly Net Pay</span>
            <span className="text-2xl font-extrabold text-white block">$8,420.00</span>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
            <span className="text-xs text-slate-400 font-bold uppercase">Tax Deducted (YTD)</span>
            <span className="text-2xl font-extrabold text-indigo-400 block">$14,200.00</span>
          </div>
        </div>

        {/* Payslips Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <FileText className="h-4 w-4 text-emerald-400" /> Monthly Salary Statements
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Pay Period</th>
                  <th className="p-3.5">Gross Pay</th>
                  <th className="p-3.5">Deductions</th>
                  <th className="p-3.5">Net Disbursed</th>
                  <th className="p-3.5 rounded-r-xl text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                <tr className="hover:bg-slate-800/40">
                  <td className="p-3.5 font-bold text-white">June 2026</td>
                  <td className="p-3.5 font-mono">$10,416.66</td>
                  <td className="p-3.5 font-mono text-rose-400">$1,996.66</td>
                  <td className="p-3.5 font-mono font-bold text-emerald-400">$8,420.00</td>
                  <td className="p-3.5 text-right">
                    <Button size="sm" variant="outline" className="border-slate-800 text-slate-200 hover:bg-slate-800 text-[11px] gap-1.5 rounded-xl">
                      <Download className="h-3.5 w-3.5 text-emerald-400" /> PDF Slip
                    </Button>
                  </td>
                </tr>
                <tr className="hover:bg-slate-800/40">
                  <td className="p-3.5 font-bold text-white">May 2026</td>
                  <td className="p-3.5 font-mono">$10,416.66</td>
                  <td className="p-3.5 font-mono text-rose-400">$1,996.66</td>
                  <td className="p-3.5 font-mono font-bold text-emerald-400">$8,420.00</td>
                  <td className="p-3.5 text-right">
                    <Button size="sm" variant="outline" className="border-slate-800 text-slate-200 hover:bg-slate-800 text-[11px] gap-1.5 rounded-xl">
                      <Download className="h-3.5 w-3.5 text-emerald-400" /> PDF Slip
                    </Button>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
