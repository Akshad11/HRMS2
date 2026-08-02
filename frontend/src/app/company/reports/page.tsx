'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { BarChart3, Download, FileText, Users, Clock, DollarSign } from 'lucide-react';

const reportTemplates = [
  { id: 1, title: 'Master Employee Workforce Directory', format: 'Excel / CSV', category: 'Workforce' },
  { id: 2, title: 'Monthly Attendance & Punctuality Summary', format: 'PDF / Excel', category: 'Attendance' },
  { id: 3, title: 'Annual Leave Consumption & Balance Register', format: 'Excel', category: 'Leave' },
  { id: 4, title: 'Payroll Disbursement & Tax Deductions Report', format: 'PDF / CSV', category: 'Payroll' },
];

export default function ReportsPage() {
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
            <button className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl flex items-center gap-1 shadow-md">
              <Download className="h-4 w-4" />
              Export
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
