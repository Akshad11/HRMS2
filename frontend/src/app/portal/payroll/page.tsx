'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { PortalApiService, PortalProfile } from '@/services/PortalApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { FileText, ShieldCheck, Download, AlertCircle, RefreshCw, Receipt, Calculator, Plus } from 'lucide-react';

export default function PayrollPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [profile, setProfile] = useState<PortalProfile | null>(null);
  const [payslips, setPayslips] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'payslips' | 'tax' | 'expenses'>('payslips');

  const [taxForm, setTaxForm] = useState({
    regime: 'New Regime',
    section80C: 0,
    section80D: 0,
    hraExemption: 0,
    otherDeductions: 0,
  });
  const [savingTax, setSavingTax] = useState(false);

  const [expForm, setExpForm] = useState({
    category: 'Travel',
    title: '',
    amount: '',
    expenseDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [submittingExp, setSubmittingExp] = useState(false);

  const loadPayrollData = async () => {
    setLoading(true);
    try {
      const [p, slips, tax, exps] = await Promise.all([
        PortalApiService.getProfile(),
        PortalApiService.getMyPayslips().catch(() => []),
        PortalApiService.getMyTaxDeclaration().catch(() => null),
        PortalApiService.getMyExpenseClaims().catch(() => []),
      ]);
      setProfile(p);
      setPayslips(Array.isArray(slips) ? slips : []);
      if (tax) {
        setTaxForm({
          regime: tax.regime || 'New Regime',
          section80C: tax.section80C || 0,
          section80D: tax.section80D || 0,
          hraExemption: tax.hraExemption || 0,
          otherDeductions: tax.otherDeductions || 0,
        });
      }
      setExpenses(Array.isArray(exps) ? exps : []);
    } catch (e) {
      console.error('Failed to load payroll data', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPayrollData();
  }, []);

  const employee = profile?.employee;
  const annualSalary = employee?.salary && employee.salary > 0 ? employee.salary : 0;
  const latestSlip = payslips[0];

  const handleDownloadSlip = (slip: any) => {
    const rows = [
      ['Field', 'Value'],
      ['Month', slip.month],
      ['Tax Regime', slip.taxRegime || 'New Regime'],
      ['Basic', slip.basicSalary],
      ['HRA', slip.hra],
      ['Special Allowance', slip.specialAllowance],
      ['Overtime Pay', slip.overtimePay || 0],
      ['Reimbursements', slip.reimbursements || 0],
      ['Ad-hoc Payouts', slip.adhocPayouts || 0],
      ['Gross Salary', slip.grossSalary],
      ['EPF Deduction', slip.pfDeduction],
      ['ESIC Deduction', slip.esiDeduction || 0],
      ['Professional Tax', slip.ptDeduction || 0],
      ['LOP Deduction', slip.lopDeduction || 0],
      ['TDS', slip.taxDeduction],
      ['Net Pay', slip.netPay],
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payslip_${slip.month.replace(/\s+/g, '_')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveTax = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingTax(true);
    try {
      await PortalApiService.upsertMyTaxDeclaration(taxForm);
      addToast({ type: 'success', title: 'Tax Declaration Saved', message: `Regime set to ${taxForm.regime} for FY 2026-27.` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.response?.data?.message || err.message });
    } finally {
      setSavingTax(false);
    }
  };

  const handleCreateExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.title || !expForm.amount) return;
    setSubmittingExp(true);
    try {
      await PortalApiService.createExpenseClaim({
        ...expForm,
        amount: Number(expForm.amount),
      });
      addToast({ type: 'success', title: 'Claim Submitted', message: 'Your expense claim has been sent for approval.' });
      setExpForm({ category: 'Travel', title: '', amount: '', expenseDate: new Date().toISOString().split('T')[0], notes: '' });
      loadPayrollData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Submission Failed', message: err.response?.data?.message || err.message });
    } finally {
      setSubmittingExp(false);
    }
  };

  return (
    <HasPermission
      permission="payroll.view_self"
      fallback={
        <div className="p-8 bg-slate-900 border border-slate-800 rounded-3xl text-center space-y-3">
          <ShieldCheck className="h-8 w-8 text-rose-500 mx-auto" />
          <h3 className="text-base font-bold text-white">Access Restricted</h3>
          <p className="text-xs text-slate-400">
            You do not have the required <code className="font-mono text-rose-400 font-bold">payroll.view_self</code> permission to view compensation data.
          </p>
        </div>
      }
    >
      <div className="space-y-8">
        <PageHeader
          title="Payroll, Tax Regime & Reimbursements"
          description="View persisted monthly payslips, choose your India income tax regime (Old vs New), and submit expense claims."
        />

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-2">
          <button
            type="button"
            onClick={() => setActiveTab('payslips')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${activeTab === 'payslips' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <FileText className="h-4 w-4" /> My Payslips ({payslips.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('tax')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${activeTab === 'tax' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <Calculator className="h-4 w-4" /> India Tax Declaration
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('expenses')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 ${activeTab === 'expenses' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:bg-slate-800'}`}
          >
            <Receipt className="h-4 w-4" /> Expense Claims ({expenses.length})
          </button>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-400 font-mono text-xs space-y-3 bg-slate-900 border border-slate-800 rounded-3xl">
            <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
            <p>Loading compensation and payslip records...</p>
          </div>
        ) : (
          <>
            {activeTab === 'payslips' && (
              <>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                    <span className="text-xs text-slate-400 font-bold uppercase">Annual CTC</span>
                    <span className="text-2xl font-extrabold text-emerald-400 block">
                      ₹{annualSalary.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                    <span className="text-xs text-slate-400 font-bold uppercase">Latest Net Pay</span>
                    <span className="text-2xl font-extrabold text-white block">
                      ₹{(latestSlip?.netPay ?? 0).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-1">
                    <span className="text-xs text-slate-400 font-bold uppercase">Active Tax Regime</span>
                    <span className="text-2xl font-extrabold text-indigo-400 block">
                      {taxForm.regime}
                    </span>
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" /> Persisted Salary Statements ({payslips.length})
                  </h3>

                  {payslips.length === 0 ? (
                    <div className="p-8 text-center bg-slate-950 border border-slate-800/80 rounded-2xl space-y-2">
                      <AlertCircle className="h-6 w-6 text-slate-500 mx-auto" />
                      <p className="text-xs font-bold text-slate-300">No Processed Payslips Yet</p>
                      <p className="text-[11px] text-slate-500">
                        Your monthly payslips will appear here once HR executes the monthly payroll run.
                      </p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[650px] text-left text-xs text-slate-300">
                        <thead className="bg-slate-950 text-slate-400 uppercase tracking-wider font-bold text-[10px]">
                          <tr>
                            <th className="p-3.5 rounded-l-xl">Pay Period</th>
                            <th className="p-3.5">Gross</th>
                            <th className="p-3.5">Reimb / Adhoc</th>
                            <th className="p-3.5">EPF/ESIC/PT/TDS</th>
                            <th className="p-3.5">Net Disbursed</th>
                            <th className="p-3.5 rounded-r-xl text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {payslips.map((slip) => {
                            const totalDed =
                              (slip.pfDeduction || 0) +
                              (slip.esiDeduction || 0) +
                              (slip.ptDeduction || 0) +
                              (slip.lwfDeduction || 0) +
                              (slip.lopDeduction || 0) +
                              (slip.taxDeduction || 0);
                            return (
                              <tr key={slip.id} className="hover:bg-slate-800/40">
                                <td className="p-3.5 font-bold text-white">{slip.month}</td>
                                <td className="p-3.5 font-mono">₹{Number(slip.grossSalary).toLocaleString('en-IN')}</td>
                                <td className="p-3.5 font-mono text-emerald-400">+₹{Number((slip.reimbursements || 0) + (slip.adhocPayouts || 0)).toLocaleString('en-IN')}</td>
                                <td className="p-3.5 font-mono text-rose-400">-₹{Number(totalDed).toLocaleString('en-IN')}</td>
                                <td className="p-3.5 font-mono font-bold text-emerald-400">₹{Number(slip.netPay).toLocaleString('en-IN')}</td>
                                <td className="p-3.5 text-right">
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => handleDownloadSlip(slip)}
                                    className="border-slate-800 text-slate-200 hover:bg-slate-800 text-[11px] gap-1.5 rounded-xl"
                                  >
                                    <Download className="h-3.5 w-3.5 text-emerald-400" /> CSV Slip
                                  </Button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}

            {activeTab === 'tax' && (
              <form onSubmit={handleSaveTax} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 max-w-2xl text-xs">
                <div>
                  <h3 className="text-base font-bold text-white">FY 2026-27 Income Tax Regime & Investment Declaration</h3>
                  <p className="text-slate-400 mt-1">Select your preferred TDS regime. Old Regime supports 80C (max ₹1.5L), 80D, and HRA exemptions.</p>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-slate-300">Tax Regime</label>
                  <select
                    value={taxForm.regime}
                    onChange={(e) => setTaxForm({ ...taxForm, regime: e.target.value })}
                    className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-white font-semibold"
                  >
                    <option value="New Regime">New Regime (₹75,000 Std Deduction, 87A Rebate up to ₹12L)</option>
                    <option value="Old Regime">Old Regime (80C / 80D / HRA Exemptions)</option>
                  </select>
                </div>

                {taxForm.regime === 'Old Regime' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Section 80C (Max ₹1,50,000)</label>
                      <input
                        type="number"
                        value={taxForm.section80C}
                        onChange={(e) => setTaxForm({ ...taxForm, section80C: Number(e.target.value) })}
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Section 80D Medical Insurance (Max ₹75,000)</label>
                      <input
                        type="number"
                        value={taxForm.section80D}
                        onChange={(e) => setTaxForm({ ...taxForm, section80D: Number(e.target.value) })}
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Annual HRA Exemption (₹)</label>
                      <input
                        type="number"
                        value={taxForm.hraExemption}
                        onChange={(e) => setTaxForm({ ...taxForm, hraExemption: Number(e.target.value) })}
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Other Deductions (NPS / Home Loan)</label>
                      <input
                        type="number"
                        value={taxForm.otherDeductions}
                        onChange={(e) => setTaxForm({ ...taxForm, otherDeductions: Number(e.target.value) })}
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                      />
                    </div>
                  </div>
                )}

                <Button type="submit" disabled={savingTax} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6">
                  {savingTax ? 'Saving...' : 'Save Tax Declaration'}
                </Button>
              </form>
            )}

            {activeTab === 'expenses' && (
              <div className="space-y-6">
                <form onSubmit={handleCreateExpense} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 text-xs">
                  <h3 className="text-base font-bold text-white">Submit Expense Reimbursement Claim</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Category</label>
                      <select
                        value={expForm.category}
                        onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2.5 text-white"
                      >
                        <option value="Travel">Travel</option>
                        <option value="Meals">Meals</option>
                        <option value="Internet">Internet / Broadband</option>
                        <option value="Equipment">Equipment</option>
                        <option value="Medical">Medical</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Title</label>
                      <input
                        type="text"
                        value={expForm.title}
                        onChange={(e) => setExpForm({ ...expForm, title: e.target.value })}
                        placeholder="Client Visit Cab"
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="font-bold text-slate-300">Amount (₹)</label>
                      <input
                        type="number"
                        value={expForm.amount}
                        onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })}
                        placeholder="1250"
                        className="w-full rounded-xl bg-slate-950 border border-slate-800 px-3 py-2 text-white"
                        required
                      />
                    </div>
                    <Button type="submit" disabled={submittingExp} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold h-10">
                      <Plus className="h-4 w-4 mr-1" /> {submittingExp ? 'Submitting...' : 'Submit Claim'}
                    </Button>
                  </div>
                </form>

                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-3 text-xs">
                  <h3 className="text-sm font-bold text-white">My Expense Claims</h3>
                  {expenses.length === 0 ? (
                    <p className="text-slate-500 py-4 text-center">No expense claims submitted.</p>
                  ) : (
                    expenses.map((exp) => (
                      <div key={exp.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-bold text-white">{exp.title} <span className="text-slate-400 font-normal">({exp.category})</span></p>
                          <p className="text-slate-400 font-mono text-[11px]">{exp.expenseDate} • ₹{Number(exp.amount).toLocaleString('en-IN')}</p>
                        </div>
                        <Badge className={
                          exp.status === 'Paid' || exp.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' :
                          exp.status === 'Rejected' ? 'bg-rose-500/20 text-rose-300 border-rose-500/30' :
                          'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        }>
                          {exp.status}
                        </Badge>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </HasPermission>
  );
}
