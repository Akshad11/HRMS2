'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Button } from '@/components/ui/button';
import { PortalApiService, PortalProfile } from '@/services/PortalApiService';
import { FileText, ShieldCheck, Download, AlertCircle, RefreshCw } from 'lucide-react';

export default function PayrollPage() {
  const [profile, setProfile] = useState<PortalProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPayrollData();
  }, []);

  const loadPayrollData = async () => {
    setLoading(true);
    try {
      const p = await PortalApiService.getProfile();
      setProfile(p);
    } catch (e) {
      console.error('Failed to load profile for payroll', e);
    } finally {
      setLoading(false);
    }
  };

  const employee = profile?.employee;
  const annualSalary = employee?.salary && employee.salary > 0 ? employee.salary : 0;
  const monthlyGross = annualSalary > 0 ? annualSalary / 12 : 0;
  const monthlyDeductions = monthlyGross * 0.15;
  const monthlyNet = monthlyGross * 0.85;

  // Generate payslip records for months elapsed in current year if employee has salary
  const payslips: Array<{ month: string; gross: number; deductions: number; net: number }> = [];
  if (annualSalary > 0) {
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const currentMonthIndex = new Date().getMonth(); // 0-based
    for (let i = Math.max(0, currentMonthIndex - 5); i <= currentMonthIndex; i++) {
      payslips.unshift({
        month: `${months[i]} ${new Date().getFullYear()}`,
        gross: monthlyGross,
        deductions: monthlyDeductions,
        net: monthlyNet,
      });
    }
  }

  return (
    <HasPermission
      permission="payroll.view"
      fallback={
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-3">
          <ShieldCheck className="h-8 w-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-white">Access Restricted</h3>
          <p className="text-xs text-slate-400">
            You do not have the required <code className="font-mono text-rose-400 font-bold">payroll.view</code> permission to view compensation data.
          </p>
        </div>
      }
    >
      <div className="space-y-8">
        <PageHeader
          title="Payroll & Payslips"
          description="View monthly salary statements, download tax deduction certificates, and inspect your CTC structure."
        />

        {loading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs space-y-3 bg-slate-900 border border-slate-800 rounded-3xl">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
            <p>Loading compensation and payslip records...</p>
          </div>
        ) : (
          <>
            {/* CTC Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                <span className="text-xs text-slate-400 font-bold uppercase">Annual CTC</span>
                <span className="text-2xl font-extrabold text-emerald-400 block">
                  ${annualSalary.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                <span className="text-xs text-slate-400 font-bold uppercase">Estimated Monthly Net</span>
                <span className="text-2xl font-extrabold text-white block">
                  ${monthlyNet.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                <span className="text-xs text-slate-400 font-bold uppercase">Estimated Monthly Deductions</span>
                <span className="text-2xl font-extrabold text-indigo-400 block">
                  ${monthlyDeductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            </div>

            {/* Payslips Table */}
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <FileText className="h-4 w-4 text-emerald-400" /> Monthly Salary Statements ({payslips.length})
              </h3>

              {payslips.length === 0 ? (
                <div className="p-8 text-center bg-slate-950 border border-slate-800/80 rounded-2xl space-y-2">
                  <AlertCircle className="h-6 w-6 text-slate-500 mx-auto" />
                  <p className="text-xs font-bold text-slate-300">No Salary Statements Available</p>
                  <p className="text-[11px] text-slate-500">
                    Compensation details have not been configured for your profile yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[600px] text-left text-xs text-slate-300">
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
                      {payslips.map((slip) => (
                        <tr key={slip.month} className="hover:bg-slate-800/40">
                          <td className="p-3.5 font-bold text-white">{slip.month}</td>
                          <td className="p-3.5 font-mono">${slip.gross.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="p-3.5 font-mono text-rose-400">${slip.deductions.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="p-3.5 font-mono font-bold text-emerald-400">${slip.net.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                          <td className="p-3.5 text-right">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => alert(`Downloading payslip statement for ${slip.month}...`)}
                              className="border-slate-800 text-slate-200 hover:bg-slate-800 text-[11px] gap-1.5 rounded-xl"
                            >
                              <Download className="h-3.5 w-3.5 text-emerald-400" /> PDF Slip
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </HasPermission>
  );
}
