'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CheckCircle2, Circle, UserCheck, ShieldCheck, Laptop, FileText } from 'lucide-react';

const onboardingChecklist = [
  { id: 1, task: 'Complete Background Verification & Tax Forms', category: 'Compliance', status: 'Completed' },
  { id: 2, task: 'Provision Work Laptop & IT System Credentials', category: 'IT Setup', status: 'Completed' },
  { id: 3, task: 'Sign Company Handbook & Confidentiality NDA', category: 'HR Legal', status: 'In Progress' },
  { id: 4, task: 'Assign Department Mentor & 90-Day Goal Plan', category: 'Manager Onboarding', status: 'Pending' },
];

export default function OnboardingPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Employee Onboarding Checklists"
        description="New hire onboarding workflow tracker — IT provisioning, HR document collection, and compliance verification."
      />

      <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-foreground">Standard 30-Day Onboarding Checklist</h3>
        <div className="space-y-3">
          {onboardingChecklist.map((item) => (
            <div key={item.id} className="p-4 bg-muted/40 rounded-xl border border-border flex items-center justify-between">
              <div className="flex items-center gap-3">
                {item.status === 'Completed' ? (
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                ) : (
                  <Circle className="h-5 w-5 text-amber-500 shrink-0" />
                )}
                <div>
                  <h4 className="text-xs font-bold text-foreground">{item.task}</h4>
                  <span className="text-[10px] text-muted-foreground font-mono">{item.category}</span>
                </div>
              </div>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                item.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50' : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50'
              }`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
