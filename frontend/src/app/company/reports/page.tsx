'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { BarChart3, Download } from 'lucide-react';

const reportTemplates = [
  { id: 'workforce', title: 'Master Employee Workforce Directory', format: 'CSV', category: 'Workforce' },
  { id: 'attendance', title: 'Monthly Attendance & Punctuality Summary', format: 'CSV', category: 'Attendance' },
  { id: 'leave', title: 'Annual Leave Consumption & Balance Register', format: 'CSV', category: 'Leave' },
  { id: 'payroll', title: 'Payroll Disbursement & Tax Deductions Report', format: 'CSV', category: 'Payroll' },
];

function downloadCsv(filename: string, headers: string[], rows: any[][]) {
  const csv = [headers, ...rows]
    .map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function ReportsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [exportingId, setExportingId] = useState<string | null>(null);

  const handleExport = async (id: string) => {
    setExportingId(id);
    try {
      const dateStr = new Date().toISOString().split('T')[0];
      if (id === 'workforce') {
        const emps = await CompanyApiService.getEmployees('all');
        downloadCsv(
          `workforce_directory_${dateStr}.csv`,
          ['Employee ID', 'First Name', 'Last Name', 'Email', 'Department', 'Designation', 'Status'],
          emps.map((e: any) => [
            e.employeeId,
            e.firstName,
            e.lastName,
            e.email,
            e.department?.name || '',
            e.designation?.title || '',
            e.status,
          ]),
        );
      } else if (id === 'attendance') {
        const atts = await CompanyApiService.getAttendances();
        downloadCsv(
          `attendance_summary_${dateStr}.csv`,
          ['Date', 'Employee', 'Check In', 'Check Out', 'Status', 'Work Minutes'],
          atts.map((a: any) => [
            a.date,
            a.employee ? `${a.employee.firstName} ${a.employee.lastName}` : a.employeeId,
            a.checkIn || '',
            a.checkOut || '',
            a.status,
            a.totalWorkMinutes || 0,
          ]),
        );
      } else if (id === 'leave') {
        const leaves = await CompanyApiService.getLeaveRequests();
        downloadCsv(
          `leave_register_${dateStr}.csv`,
          ['Employee', 'Leave Type', 'Start Date', 'End Date', 'Days', 'Status'],
          leaves.map((l: any) => [
            l.employee ? `${l.employee.firstName} ${l.employee.lastName}` : l.employeeId,
            l.leaveType,
            l.startDate,
            l.endDate,
            l.daysCount,
            l.status,
          ]),
        );
      } else if (id === 'payroll') {
        const runs = await CompanyApiService.getPayrollRuns();
        const latestSlips = runs[0]?.payslips || [];
        downloadCsv(
          `payroll_report_${dateStr}.csv`,
          ['Month', 'Employee', 'Department', 'Gross Salary', 'PF', 'Tax', 'Net Pay', 'Status'],
          latestSlips.map((p: any) => [
            p.month,
            p.name,
            p.department,
            p.grossSalary,
            p.pfDeduction,
            p.taxDeduction,
            p.netSalary,
            p.status,
          ]),
        );
      }
      addToast({ type: 'success', title: 'Report Exported', message: 'CSV report downloaded.' });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Export Failed', message: err.message });
    } finally {
      setExportingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Reports & Analytics Center"
        description="Generate and export tenant-scoped HR, attendance, payroll, leave, and compliance reports."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {reportTemplates.map((r) => (
          <div key={r.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 flex items-center justify-center font-bold">
                <BarChart3 className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                  {r.category}
                </span>
                <h4 className="text-sm font-bold text-foreground mt-1">{r.title}</h4>
                <p className="text-xs text-muted-foreground font-mono mt-0.5">{r.format}</p>
              </div>
            </div>
            <button
              onClick={() => handleExport(r.id)}
              disabled={exportingId === r.id}
              className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-md cursor-pointer"
            >
              <Download className="h-4 w-4" />
              {exportingId === r.id ? 'Exporting...' : 'Export'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
