'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import apiClient from '@/lib/api-client';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  DollarSign,
  Play,
  Download,
  FileText,
  CreditCard,
  X,
  AlertTriangle,
  Sliders,
  Receipt,
  Gift,
  Check,
  Eye,
  Trash2,
  Plus,
} from 'lucide-react';

export default function AdminPayrollPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'run' | 'statutory' | 'expenses' | 'adhoc'>('run');
  const [selectedMonth, setSelectedMonth] = useState('July 2026');
  const [payrollData, setPayrollData] = useState<any>(null);
  const [previewData, setPreviewData] = useState<any>(null);
  const [isRunning, setIsRunning] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [activePayslip, setActivePayslip] = useState<any>(null);

  const [config, setConfig] = useState<any>({
    basicPercentage: 50,
    hraPercentage: 30,
    pfEnabled: true,
    pfWageCap: true,
    esiEnabled: true,
    ptEnabled: true,
    lwfEnabled: false,
    taxSlabType: 'New Regime',
    payCycleDay: 30,
  });
  const [isSavingConfig, setIsSavingConfig] = useState(false);

  const [expenses, setExpenses] = useState<any[]>([]);
  const [adhocPayouts, setAdhocPayouts] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [adhocForm, setAdhocForm] = useState({
    employeeId: '',
    type: 'Bonus',
    title: '',
    amount: '',
    month: 'July 2026',
  });

  const loadAll = async () => {
    try {
      const [runs, cfgRes, expList, adhocList, empList] = await Promise.all([
        CompanyApiService.getPayrollRuns().catch(() => []),
        apiClient.get('/company/payroll/config').then((r) => r.data).catch(() => null),
        CompanyApiService.getExpenseClaims().catch(() => []),
        CompanyApiService.getAdhocPayouts().catch(() => []),
        CompanyApiService.getEmployees().catch(() => []),
      ]);
      if (runs && runs.length > 0) setPayrollData(runs[0]);
      if (cfgRes) setConfig((prev: any) => ({ ...prev, ...cfgRes }));
      setExpenses(Array.isArray(expList) ? expList : []);
      setAdhocPayouts(Array.isArray(adhocList) ? adhocList : []);
      setEmployees(Array.isArray(empList) ? empList : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePreviewPayroll = async () => {
    setIsPreviewing(true);
    try {
      const res = await CompanyApiService.previewPayroll(selectedMonth);
      setPreviewData(res);
      addToast({
        type: res.warningsCount > 0 ? 'info' : 'success',
        title: 'Pre-Payout Variance Check Complete',
        message: `${res.employeeCount} staff calculated (${res.warningsCount} warnings flagged).`,
      });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Preview Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsPreviewing(false);
    }
  };

  const handleRunPayroll = async () => {
    setIsRunning(true);
    try {
      const result = await CompanyApiService.runPayroll(selectedMonth);
      setPayrollData(result);
      setPreviewData(null);
      addToast({
        type: 'success',
        title: 'Payroll Disbursed',
        message: `Processed ${result.processedCount} employee payslips for ${selectedMonth}.`,
      });
      loadAll();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Payroll Run Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsRunning(false);
    }
  };

  const handleExportBankAdvice = async () => {
    const runId = payrollData?.id || payrollData?.runId;
    if (!runId) return;
    try {
      const rows = await CompanyApiService.getBankAdvice(runId);
      const header = ['Employee Code', 'Beneficiary Name', 'Bank Name', 'Account Number', 'IFSC Code', 'Amount', 'Payment Mode', 'Narration'];
      const csvRows = [
        header,
        ...rows.map((r) => [
          r.employeeCode,
          r.beneficiaryName,
          r.bankName,
          r.accountNumber,
          r.ifscCode,
          r.amount,
          r.paymentMode,
          r.narration,
        ]),
      ];
      const csv = csvRows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `NEFT_Bank_Advice_${(payrollData.month || selectedMonth).replace(/\s+/g, '_')}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      addToast({ type: 'success', title: 'Bank Advice Exported', message: `Downloaded NEFT transfer sheet for ${rows.length} employees.` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Export Failed', message: err.response?.data?.message || err.message });
    }
  };

  const handleDownloadPayslip = (slip: any) => {
    const rows = [
      ['Field', 'Value'],
      ['Employee', slip.name],
      ['Employee Code', slip.employeeCode],
      ['Department', slip.department],
      ['Month', slip.month],
      ['Tax Regime', slip.taxRegime || 'New Regime'],
      ['Basic', slip.basic],
      ['HRA', slip.hra],
      ['Special Allowance', slip.specialAllowance],
      ['Overtime Pay', slip.overtimePay || 0],
      ['Reimbursements', slip.reimbursements || 0],
      ['Ad-hoc / F&F Payouts', slip.adhocPayouts || 0],
      ['Gross Salary', slip.grossSalary],
      ['EPF Deduction', slip.pfDeduction],
      ['ESIC Deduction', slip.esiDeduction || 0],
      ['Professional Tax (PT)', slip.ptDeduction || 0],
      ['LWF Deduction', slip.lwfDeduction || 0],
      ['LOP Deduction', slip.lopDeduction || 0],
      ['TDS (Income Tax)', slip.taxDeduction],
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

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingConfig(true);
    try {
      await apiClient.put('/company/payroll/config', config);
      addToast({ type: 'success', title: 'Statutory Config Saved', message: 'India PF/ESIC/PT/LWF & tax defaults updated.' });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsSavingConfig(false);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <PageHeader
        title="Payroll, India Tax & Statutory Engine"
        description="Run monthly payroll with automated LOP, overtime, EPF/ESIC/PT/LWF, India TDS slabs, reimbursements, F&F settlements, and NEFT bank advice."
      />

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('run')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'run' ? 'bg-indigo-600 text-white shadow-md' : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          <DollarSign className="h-4 w-4" /> Payroll Run & Variance Check
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('statutory')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'statutory' ? 'bg-indigo-600 text-white shadow-md' : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          <Sliders className="h-4 w-4" /> India Statutory & Tax Config
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('expenses')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'expenses' ? 'bg-indigo-600 text-white shadow-md' : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          <Receipt className="h-4 w-4" /> Reimbursements ({expenses.filter((e) => e.status === 'Pending').length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('adhoc')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all ${
            activeTab === 'adhoc' ? 'bg-indigo-600 text-white shadow-md' : 'text-muted-foreground hover:bg-accent'
          }`}
        >
          <Gift className="h-4 w-4" /> Stipends, Ad-Hoc & F&F ({adhocPayouts.filter((a) => a.status === 'Pending').length})
        </button>
      </div>

      {/* TAB 1: PAYROLL RUN & PRE-PAYOUT VARIANCE */}
      {activeTab === 'run' && (
        <div className="space-y-6">
          <div className="p-6 bg-card border border-border rounded-3xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600/20 text-indigo-500 font-bold flex items-center justify-center shrink-0">
                <DollarSign className="h-7 w-7" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-foreground">Monthly Salary Disbursement</h3>
                <p className="text-xs text-muted-foreground">Preview LOP/overtime/variance warnings before finalizing payout & NEFT export.</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="bg-background border border-border rounded-xl px-4 py-2 text-xs font-bold text-foreground focus:outline-none"
              >
                <option value="July 2026">July 2026</option>
                <option value="August 2026">August 2026</option>
                <option value="September 2026">September 2026</option>
                <option value="December 2026">December 2026</option>
                <option value="June 2026">June 2026</option>
              </select>

              <Button
                variant="outline"
                onClick={handlePreviewPayroll}
                disabled={isPreviewing}
                className="font-bold text-xs gap-2 min-h-[42px] px-4 rounded-xl"
              >
                <Eye className="h-4 w-4 text-indigo-500" /> {isPreviewing ? 'Checking...' : 'Pre-Payout Variance Check'}
              </Button>

              <Button
                onClick={handleRunPayroll}
                disabled={isRunning}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg shrink-0"
              >
                <Play className="h-4 w-4" /> {isRunning ? 'Calculating...' : 'Run Monthly Payroll'}
              </Button>
            </div>
          </div>

          {/* Pre-payout Preview Table */}
          {previewData && (
            <div className="bg-card border border-amber-500/40 rounded-3xl p-6 space-y-4 shadow-xl">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-500" /> Pre-Payout Variance Preview ({previewData.month})
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Estimated Net: {previewData.currencySymbol}{previewData.totalNet.toLocaleString()} across {previewData.employeeCount} staff · {previewData.warningsCount} warnings
                  </p>
                </div>
                <Badge className="bg-amber-500/20 text-amber-600 dark:text-amber-300 border-none">DRY RUN</Badge>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted text-muted-foreground uppercase text-[10px]">
                    <tr>
                      <th className="p-3">Employee</th>
                      <th className="p-3">Gross</th>
                      <th className="p-3">LOP / OT</th>
                      <th className="p-3">Reimb / Ad-hoc</th>
                      <th className="p-3">EPF/ESIC/PT</th>
                      <th className="p-3">TDS</th>
                      <th className="p-3">Est. Net</th>
                      <th className="p-3">Audit Warnings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {previewData.lines.map((l: any) => (
                      <tr key={l.employeeId} className="hover:bg-muted/30">
                        <td className="p-3">
                          <p className="font-bold text-foreground">{l.name}</p>
                          <p className="text-[10px] font-mono text-muted-foreground">{l.employeeCode} · {l.status} · {l.taxRegime}</p>
                        </td>
                        <td className="p-3 font-mono">{previewData.currencySymbol}{l.grossSalary.toLocaleString()}</td>
                        <td className="p-3 font-mono text-[11px]">
                          {l.lopDeduction > 0 ? <span className="text-rose-500">-{l.lopDeduction} ({l.lopDays}d)</span> : '0'} /{' '}
                          {l.overtimePay > 0 ? <span className="text-emerald-500">+{l.overtimePay}</span> : '0'}
                        </td>
                        <td className="p-3 font-mono text-emerald-500">
                          +{previewData.currencySymbol}{(l.reimbursements + l.adhocPayouts).toLocaleString()}
                        </td>
                        <td className="p-3 font-mono text-rose-500">
                          -{previewData.currencySymbol}{(l.pfDeduction + l.esiDeduction + l.ptDeduction + l.lwfDeduction).toLocaleString()}
                        </td>
                        <td className="p-3 font-mono text-rose-500">-{previewData.currencySymbol}{l.taxDeduction.toLocaleString()}</td>
                        <td className="p-3 font-mono font-bold text-emerald-500">{previewData.currencySymbol}{l.netSalary.toLocaleString()}</td>
                        <td className="p-3">
                          {l.warnings.length === 0 ? (
                            <Badge className="bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border-none text-[10px]">Clear</Badge>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {l.warnings.map((w: string, i: number) => (
                                <Badge key={i} className="bg-amber-500/20 text-amber-600 dark:text-amber-300 border-none text-[10px]">{w}</Badge>
                              ))}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-500" /> Generated Payslip Register ({payrollData.month})
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleExportBankAdvice}
                  className="text-xs font-bold gap-1.5"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-500" /> Export NEFT Bank Advice CSV
                </Button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
                    <tr>
                      <th className="p-3.5 rounded-l-xl">Employee</th>
                      <th className="p-3.5">Gross + Reimb</th>
                      <th className="p-3.5">Statutory & TDS</th>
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
                          <p className="text-[10px] font-mono text-muted-foreground">{p.employeeCode} · {p.department} · {p.taxRegime || 'New Regime'}</p>
                        </td>
                        <td className="p-3.5 font-mono text-foreground font-semibold">
                          {p.currencySymbol}{(p.grossSalary + (p.reimbursements || 0) + (p.adhocPayouts || 0)).toLocaleString()}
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
        </div>
      )}

      {/* TAB 2: INDIA STATUTORY & TAX CONFIG */}
      {activeTab === 'statutory' && (
        <form onSubmit={handleSaveConfig} className="bg-card border border-border rounded-3xl p-6 space-y-6 shadow-xl max-w-3xl">
          <div>
            <h3 className="text-base font-bold text-foreground">India Statutory & CTC Structure Configuration</h3>
            <p className="text-xs text-muted-foreground">Controls EPF, ESIC, Professional Tax, LWF, and default Income Tax regime across monthly payroll runs.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-foreground">Basic Salary (%)</label>
              <Input
                type="number"
                value={config.basicPercentage}
                onChange={(e) => setConfig({ ...config, basicPercentage: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-foreground">HRA (%)</label>
              <Input
                type="number"
                value={config.hraPercentage}
                onChange={(e) => setConfig({ ...config, hraPercentage: Number(e.target.value) })}
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-foreground">Default Tax Regime</label>
              <select
                value={config.taxSlabType}
                onChange={(e) => setConfig({ ...config, taxSlabType: e.target.value })}
                className="w-full h-10 rounded-md border border-border bg-background px-3 text-xs font-semibold"
              >
                <option value="New Regime">New Regime (FY 2026-27)</option>
                <option value="Old Regime">Old Regime</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            {[
              { key: 'pfEnabled', label: 'EPF Enabled (12% Employee Contribution)' },
              { key: 'pfWageCap', label: 'Cap EPF Wage at ₹15,000 Basic' },
              { key: 'esiEnabled', label: 'ESIC Enabled (0.75% when Gross ≤ ₹21,000)' },
              { key: 'ptEnabled', label: 'Professional Tax (PT ₹200/mo when Gross ≥ ₹15,000)' },
              { key: 'lwfEnabled', label: 'Labour Welfare Fund (LWF ₹20/mo)' },
            ].map((item) => (
              <label key={item.key} className="flex items-center gap-2.5 p-3 rounded-xl border border-border bg-accent/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(config[item.key])}
                  onChange={(e) => setConfig({ ...config, [item.key]: e.target.checked })}
                  className="h-4 w-4 rounded border-border text-indigo-600"
                />
                <span className="font-semibold text-foreground">{item.label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={isSavingConfig} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-6">
              {isSavingConfig ? 'Saving...' : 'Save Statutory Rules'}
            </Button>
          </div>
        </form>
      )}

      {/* TAB 3: EXPENSE REIMBURSEMENTS */}
      {activeTab === 'expenses' && (
        <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
          <div>
            <h3 className="text-base font-bold text-foreground">Employee Expense Claims & Reimbursements</h3>
            <p className="text-xs text-muted-foreground">Approved claims are automatically queued and settled in the next monthly payroll run.</p>
          </div>

          <div className="space-y-3 text-xs">
            {expenses.length === 0 ? (
              <p className="p-6 text-center text-muted-foreground">No expense claims submitted yet.</p>
            ) : (
              expenses.map((exp) => (
                <div key={exp.id} className="p-4 rounded-2xl border border-border bg-accent/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-foreground">
                      {exp.title} <Badge variant="outline" className="ml-2 text-[10px]">{exp.category}</Badge>
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                      {exp.employee ? `${exp.employee.firstName} ${exp.employee.lastName} (${exp.employee.employeeId})` : 'Employee'} • Date: {exp.expenseDate} • Amount: ₹{Number(exp.amount).toLocaleString()}
                    </p>
                    {exp.notes && <p className="text-muted-foreground mt-1">{exp.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    {exp.status === 'Pending' ? (
                      <>
                        <Button
                          size="sm"
                          onClick={async () => {
                            await CompanyApiService.reviewExpenseClaim(exp.id, 'Approved');
                            addToast({ type: 'success', title: 'Expense Approved', message: 'Queued for next payroll run.' });
                            loadAll();
                          }}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold h-8 text-xs gap-1"
                        >
                          <Check className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={async () => {
                            await CompanyApiService.reviewExpenseClaim(exp.id, 'Rejected');
                            addToast({ type: 'info', title: 'Expense Rejected', message: 'Claim marked rejected.' });
                            loadAll();
                          }}
                          className="border-rose-500/40 text-rose-500 hover:bg-rose-500/10 font-bold h-8 text-xs gap-1"
                        >
                          <X className="h-3.5 w-3.5" /> Reject
                        </Button>
                      </>
                    ) : (
                      <Badge variant="outline">{exp.status}</Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* TAB 4: STIPENDS, AD-HOC & F&F PAYOUTS */}
      {activeTab === 'adhoc' && (
        <div className="space-y-6">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!adhocForm.employeeId || !adhocForm.title || !adhocForm.amount) return;
              try {
                await CompanyApiService.createAdhocPayout({
                  ...adhocForm,
                  amount: Number(adhocForm.amount),
                });
                addToast({ type: 'success', title: 'Payout Queued', message: `${adhocForm.type} added for ${adhocForm.month}.` });
                setAdhocForm({ employeeId: '', type: 'Bonus', title: '', amount: '', month: selectedMonth });
                loadAll();
              } catch (err: any) {
                addToast({ type: 'error', title: 'Failed', message: err.response?.data?.message || err.message });
              }
            }}
            className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl text-xs"
          >
            <h3 className="text-base font-bold text-foreground">Queue Stipend, Bonus, Recovery, or F&F Settlement</h3>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 items-end">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Employee</label>
                <select
                  value={adhocForm.employeeId}
                  onChange={(e) => setAdhocForm({ ...adhocForm, employeeId: e.target.value })}
                  className="w-full h-10 rounded-md border border-border bg-background px-3 text-xs"
                  required
                >
                  <option value="">Select Employee</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Type</label>
                <select
                  value={adhocForm.type}
                  onChange={(e) => setAdhocForm({ ...adhocForm, type: e.target.value })}
                  className="w-full h-10 rounded-md border border-border bg-background px-3 text-xs"
                >
                  <option value="Bonus">Bonus</option>
                  <option value="Stipend">Intern Stipend</option>
                  <option value="FnF_Settlement">F&F Settlement</option>
                  <option value="Overtime">Manual Overtime</option>
                  <option value="Recovery">Recovery (-ve)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Description</label>
                <Input
                  value={adhocForm.title}
                  onChange={(e) => setAdhocForm({ ...adhocForm, title: e.target.value })}
                  placeholder="Q2 Bonus / Leave Encashment"
                  required
                />
              </div>
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground">Amount (₹)</label>
                <Input
                  type="number"
                  value={adhocForm.amount}
                  onChange={(e) => setAdhocForm({ ...adhocForm, amount: e.target.value })}
                  placeholder="15000"
                  required
                />
              </div>
              <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10">
                <Plus className="h-4 w-4 mr-1" /> Queue Payout
              </Button>
            </div>
          </form>

          <div className="bg-card border border-border rounded-3xl p-6 space-y-3 shadow-xl text-xs">
            <h3 className="text-sm font-bold text-foreground">Queued & Disbursed Ad-Hoc / F&F Items</h3>
            {adhocPayouts.length === 0 ? (
              <p className="p-6 text-center text-muted-foreground">No ad-hoc payouts or F&F settlements queued.</p>
            ) : (
              adhocPayouts.map((ap) => (
                <div key={ap.id} className="p-4 rounded-xl border border-border bg-accent/20 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-foreground">
                      {ap.title} <Badge variant="outline" className="ml-2 text-[10px]">{ap.type}</Badge>
                    </p>
                    <p className="text-[11px] font-mono text-muted-foreground">
                      {ap.employee ? `${ap.employee.firstName} ${ap.employee.lastName} (${ap.employee.employeeId})` : 'Employee'} • {ap.month} • ₹{Number(ap.amount).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline">{ap.status}</Badge>
                    {ap.status === 'Pending' && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={async () => {
                          await CompanyApiService.deleteAdhocPayout(ap.id);
                          loadAll();
                        }}
                        className="text-rose-500 h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))
            )}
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
                  <p className="text-[11px] font-mono text-muted-foreground">{activePayslip.month} · {activePayslip.name} ({activePayslip.taxRegime || 'New Regime'})</p>
                </div>
              </div>
              <button onClick={() => setActivePayslip(null)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 bg-muted/60 rounded-2xl border border-border space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 pb-3 border-b border-border font-mono text-[11px]">
                <div><span className="text-muted-foreground">Employee ID:</span> <strong className="text-foreground">{activePayslip.employeeCode}</strong></div>
                <div><span className="text-muted-foreground">Department:</span> <strong className="text-foreground">{activePayslip.department}</strong></div>
              </div>

              <div className="space-y-1.5 pt-1">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Earnings & Reimbursements</p>
                <div className="flex justify-between text-muted-foreground"><span>Basic Salary</span><span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.basic.toLocaleString()}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>HRA</span><span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.hra.toLocaleString()}</span></div>
                <div className="flex justify-between text-muted-foreground"><span>Special Allowance</span><span className="font-mono text-foreground">{activePayslip.currencySymbol}{activePayslip.specialAllowance.toLocaleString()}</span></div>
                {(activePayslip.overtimePay || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>Overtime Pay</span><span className="font-mono text-emerald-500">+{activePayslip.currencySymbol}{activePayslip.overtimePay.toLocaleString()}</span></div>}
                {(activePayslip.reimbursements || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>Expense Reimbursements</span><span className="font-mono text-emerald-500">+{activePayslip.currencySymbol}{activePayslip.reimbursements.toLocaleString()}</span></div>}
                {(activePayslip.adhocPayouts || 0) !== 0 && <div className="flex justify-between text-muted-foreground"><span>Ad-Hoc / F&F</span><span className="font-mono text-emerald-500">{activePayslip.currencySymbol}{activePayslip.adhocPayouts.toLocaleString()}</span></div>}
              </div>

              <div className="space-y-1.5 pt-2 border-t border-border">
                <p className="text-[10px] font-bold uppercase text-muted-foreground tracking-wider">Statutory, LOP & TDS Deductions</p>
                <div className="flex justify-between text-muted-foreground"><span>EPF (12%)</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.pfDeduction.toLocaleString()}</span></div>
                {(activePayslip.esiDeduction || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>ESIC (0.75%)</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.esiDeduction.toLocaleString()}</span></div>}
                {(activePayslip.ptDeduction || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>Professional Tax (PT)</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.ptDeduction.toLocaleString()}</span></div>}
                {(activePayslip.lwfDeduction || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>LWF</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.lwfDeduction.toLocaleString()}</span></div>}
                {(activePayslip.lopDeduction || 0) > 0 && <div className="flex justify-between text-muted-foreground"><span>LOP ({activePayslip.lopDays} days)</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.lopDeduction.toLocaleString()}</span></div>}
                <div className="flex justify-between text-muted-foreground"><span>TDS (Income Tax)</span><span className="font-mono text-rose-500">-{activePayslip.currencySymbol}{activePayslip.taxDeduction.toLocaleString()}</span></div>
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-border font-bold text-sm">
                <span className="text-foreground">Net Disbursed Payout</span>
                <span className="font-mono text-emerald-500 text-base">{activePayslip.currencySymbol}{activePayslip.netSalary.toLocaleString()}</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <Button onClick={() => setActivePayslip(null)} variant="outline" className="text-xs font-bold">Close</Button>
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
