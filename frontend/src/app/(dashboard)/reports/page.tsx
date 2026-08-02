'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart, Bar, Cell, ResponsiveContainer, XAxis, YAxis, Tooltip, PieChart, Pie } from 'recharts';
import { FileText, Download, Check, Sparkles, AlertCircle } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

const planDistribution = [
  { name: 'Starter Plan', value: 45, color: '#f59e0b' },
  { name: 'Professional Plan', value: 120, color: '#3b82f6' },
  { name: 'Enterprise Plan', value: 85, color: '#10b981' },
];

const storageUsageReport = [
  { name: 'Acme Corp', storage: 450 },
  { name: 'Umbrella Corp', storage: 910 },
  { name: 'Initech', storage: 310 },
  { name: 'Globex', storage: 120 },
  { name: 'Massive Dyn.', storage: 180 },
];

export default function ReportsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [reportFormat, setReportFormat] = useState('pdf');
  const [isCompiling, setIsCompiling] = useState(false);

  const handleGenerateReport = () => {
    setIsCompiling(true);
    addToast({
      type: 'info',
      title: 'Compiling Report',
      message: `Analyzing platform usage and generating ${reportFormat.toUpperCase()}...`,
    });

    setTimeout(() => {
      AuditService.logEvent({
        action: 'REPORT_GENERATED',
        user: 'admin@system.com',
        target: `Platform Telemetry (Format: ${reportFormat.toUpperCase()})`,
      });

      addToast({
        type: 'success',
        title: 'Report Downloaded',
        message: `SaaS_Platform_Audit_Report.${reportFormat} has been saved.`,
      });
      setIsCompiling(false);
    }, 2000);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Telemetry Reports"
        description="Compile audit timelines, analyze subscription distribution graphs, and download usage reports."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left main graph columns */}
        <div className="lg:col-span-2 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Pie plan distribution */}
            <Card className="border-border bg-card p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">License Distribution</h3>
                <p className="text-xs text-muted-foreground">Ratio of active plans subscriptions.</p>
              </div>
              <div className="h-52 flex justify-center items-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={planDistribution}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={65}
                      fill="#8884d8"
                    >
                      {planDistribution.map((entry, idx) => (
                        <Cell key={`cell-${idx}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[10px] text-center pt-2">
                {planDistribution.map((item, idx) => (
                  <div key={idx} className="space-y-0.5">
                    <span className="inline-block h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="block font-bold text-slate-700 dark:text-slate-350">{item.name}</span>
                    <span className="text-muted-foreground block">{item.value} workspaces</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Storage Usage bar chart */}
            <Card className="border-border bg-card p-6 shadow-sm flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Top Tenants Storage</h3>
                <p className="text-xs text-muted-foreground">Capacity bounds consumed (GB).</p>
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={storageUsageReport}>
                    <XAxis dataKey="name" stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={9} tickLine={false} />
                    <Tooltip />
                    <Bar dataKey="storage" fill="var(--color-primary-dynamic, #4f46e5)" radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Card>

          </div>

          {/* Report compile selector card */}
          <Card className="border-border bg-card shadow-sm">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Compile custom platform report</CardTitle>
              <CardDescription>Generates detailed logs covering database allocations and audit logs.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Export Format</label>
                  <select
                    value={reportFormat}
                    onChange={(e) => setReportFormat(e.target.value)}
                    className="w-full text-sm bg-card border border-border rounded-lg p-2.5 text-foreground"
                  >
                    <option value="pdf">Adobe PDF Format (.pdf)</option>
                    <option value="csv">Excel Spreadsheet (.csv)</option>
                    <option value="json">Raw Data JSON (.json)</option>
                  </select>
                </div>
              </div>
              <div className="p-4 rounded-xl border border-dashed border-border bg-slate-50 dark:bg-slate-900/40 flex items-center gap-3">
                <AlertCircle className="h-6 w-6 text-primary shrink-0" />
                <div className="text-[10px] text-muted-foreground leading-relaxed">
                  Reports gather real-time usage metrics and compliance records across active nodes, encrypting credentials dumps beforehand.
                </div>
              </div>
            </CardContent>
            <CardFooter className="border-t border-border pt-4 flex justify-end shrink-0">
              <Button onClick={handleGenerateReport} disabled={isCompiling} className="font-bold">
                <FileText className="mr-1.5 h-4 w-4" />
                {isCompiling ? 'Compiling telemetry...' : 'Compile & Download Report'}
              </Button>
            </CardFooter>
          </Card>

        </div>

        {/* Right Info list */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <Sparkles className="h-4.5 w-4.5 text-primary" />
                Monthly Analytics Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-4 leading-relaxed">
              <div className="flex justify-between items-center py-1.5 border-b border-border">
                <span>New Workspaces (This Month)</span>
                <span className="font-bold text-foreground">+28 signup nodes</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-border">
                <span>Average Storage Allocation</span>
                <span className="font-bold text-foreground">220 GB / tenant</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span>Monthly API Request Index</span>
                <span className="font-bold text-primary">34.2 million total</span>
              </div>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
