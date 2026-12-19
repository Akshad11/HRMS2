'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { DollarSign, Play, Download, FileText, CheckCircle2, CreditCard, ShieldCheck, X } from 'lucide-react';

export default function AdminPayrollPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [selectedMonth, setSelectedMonth] = useState('July 2026');
  const [payrollData, setPayrollData] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [activePayslip, setActivePayslip] = useState<any>(null);

  useEffect(() => {
    CompanyApiService.getPayrollRuns()
      .then((runs) => {
        if (runs && runs.length > 0) {
          setPayrollData(runs[0]);
        }
      })
      .catch(() => {});
  }, []);

  const handleDownloadPayslip = (slip: any) => {
    const rows = [
      ['Field', 'Value'],
      ['Employee', slip.name],
      ['Employee Code', slip.employeeCode],
      ['Department', slip.department],
      ['Month', slip.month],
      ['Basic', slip.basic],
      ['HRA', slip.hra],
      ['Special Allowance', slip.specialAllowance],
      ['Gross Salary', slip.grossSalary],
      ['PF Deduction', slip.pfDeduction],
      ['Tax Deduction', slip.taxDeduction],
      ['Net Pay', slip.netSalary],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslip_${slip.employeeCode || slip.id}_${slip.month.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    addToast({ type: 'success', title: 'Payslip Downloaded', message: `Exported payslip for ${slip.name}.` });
  };

  const handleRunPayroll = async () => {
    setIsRunning(true);
    try {
      const result = await CompanyApiService.runPayroll(selectedMonth);
      setPayrollData(result);
      addToast({
        type: 'success',
        title: 'Payroll Disbursed',
        message: `Processed ${result.processedCount} employee payslips for ${selectedMonth}.`,
      });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Payroll Run Failed', message: err.message });
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Payroll Processing & Payslip Engine"
        description="Run monthly payroll calculations, compute tax/PF deductions, disburse net salaries, and view downloadable PDF payslips."
      />

      {/* Control Banner */}
      <div className="p-6 bg-card border border-border rounded-3xl space-y-6 shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-500 font-bold flex items-center justify-center shrink-0">
            <DollarSign className="h-7 w-7" />
          </div>
          <div>
            <h3 className="text-base font-extrabold text-foreground">Monthly Salary Disbursement</h3>
            <p className="text-xs text-muted-foreground">Select pay period month and calculate net direct deposit payout.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="bg-background border border-border rounded-xl px-4 py-2 text-xs font-bold text-foreground focus:outline-none"
          >
            <option value="July 2026">July 2026</option>
            <option value="June 2026">June 2026</option>
            <option value="May 2026">May 2026</option>
          </select>

          <Button
            onClick={handleRunPayroll}
            disabled={isRunning}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg shrink-0"
          >
            <Play className="h-4 w-4" /> {isRunning ? 'Calculating...' : 'Run Monthly Payroll'}
          </Button>
        </div>
      </div>

      {/* Summary Payout Card */}
      {payrollData && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1">
            <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Processed Staff</p>
            <p className="text-2xl font-mono font-extrabold text-foreground">{payrollData.processedCount} Employees</p>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1">
            <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Total Disbursed Net</p>
            <p className="text-2xl font-mono font-extrabold text-emerald-500">
              {payrollData.currencySymbol}{payrollData.totalDisbursed.toLocaleString()}
            </p>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border space-y-1">
            <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Pay Period Cycle</p>
            <p className="text-2xl font-mono font-extrabold text-indigo-500">{payrollData.month}</p>
          </div>
        </div>
      )}

      {/* Payslips Table */}
      {payrollData && (
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <FileText className="h-4 w-4 text-indigo-500" /> Generated Payslip Register ({payrollData.month})
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                <tr>
                  <th className="p-3.5 rounded-l-xl">Employee</th>
                  <th className="p-3.5">Gross Salary</th>
                  <th className="p-3.5">Tax / Deductions</th>
                  <th className="p-3.5">Net Payout</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right rounded-r-xl">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payrollData.payslips.map((p: any) => (
                  <tr key={p.id} className="hover:bg-muted/40 transition-colors">
                    <td className="p-3.5">
                      <p className="font-bold text-foreground">{p.name}</p>
                      <p className="text-[10px] font-mono text-muted-foreground">{p.employeeCode} · {p.department}</p>
                    </td>
                    <td className="p-3.5 font-mono text-foreground font-semibold">
                      {p.currencySymbol}{p.grossSalary.toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono text-rose-500 font-semibold">
                      -{p.currencySymbol}{p.totalDeductions.toLocaleString()}
                    </td>
                    <td className="p-3.5 font-mono font-extrabold text-emerald-500 text-sm">
                      {p.currencySymbol}{p.netSalary.toLocaleString()}
                    </td>
                    <td className="p-3.5">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                        {p.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => setActivePayslip(p)}
                        className="text-xs font-bold gap-1"
                      >
                        <FileText className="h-3.5 w-3.5 text-indigo-500" /> View Payslip
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payslip View Modal */}
      {activePayslip && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-lg space-y-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-600/20 text-emerald-500">
                  <CreditCard className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-foreground">Salary Payslip Statement</h3>
                  <p className="text-[11px] font-mono text-muted-foreground">{activePayslip.month} · {activePayslip.name}</p>
                </div>
              </div>
              <button onClick={() => setActivePayslip(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Payslip Breakdown Box */}
            <div className="p-4 bg-muted/60 rounded-2xl border border-border space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 pb-3 border-b border-border font-mono text-[11px]">
                <div>
                  <span className="text-muted-foreground">Employee ID:</span> <strong className="text-foreground">{activePayslip.employeeCode}</strong>
                </div>
                <div>
                  <span className="text-muted-foreground">Department:</span> <strong className="text-foreground">{activePayslip.department}</strong>
                </div>
              </div>

              {/* Earnings */}
              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Earnings Breakdown</p>
                <div className="flex justify-between text-muted-foreground">
                  <span>Basic Salary (50%)</span>
                  <span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.basic.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>House Rent Allowance (HRA)</span>
                  <span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.hra.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Special Allowance</span>
                  <span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.specialAllowance.toLocaleString()}</span>
                </div>
              </div>

              {/* Deductions */}
              <div className="space-y-1.5 pt-2 border-t border-border">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Tax & Deductions</p>
                <div className="flex justify-between text-muted-foreground">
                  <span>Provident Fund (PF 12%)</span>
                  <span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.pfDeduction.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Income Tax Deduction (10%)</span>
                  <span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.taxDeduction.toLocaleString()}</span>
                </div>
              </div>

              {/* Net Payable */}
              <div className="flex justify-between items-center pt-3 border-t border-border font-bold text-sm">
                <span className="text-foreground">Net Disbursed Payout</span>
                <span className="font-mono text-emerald-500 text-base">{activePayslip.currencySymbol}{activePayslip.netSalary.toLocaleString()}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button onClick={() => setActivePayslip(null)} variant="outline" className="text-xs font-bold">
                Close
              </Button>
              <Button onClick={() => handleDownloadPayslip(activePayslip)} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-2">
                <Download className="h-4 w-4" /> Download Payslip CSV
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
