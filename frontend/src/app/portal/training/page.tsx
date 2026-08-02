'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { GraduationCap, Award } from 'lucide-react';

export default function TrainingPage() {
  return (
    <HasPermission permission="training.view">
      <div className="space-y-8">
        <PageHeader title="Training & Learning Management" description="Enrolled training courses, skill development programs, and completion certificates." />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-5 bg-slate-900 border border-slate-800 rounded-3xl space-y-3">
            <GraduationCap className="h-6 w-6 text-indigo-400" />
            <h3 className="text-sm font-bold text-white">Enterprise Security & Compliance 2026</h3>
            <p className="text-xs text-slate-400">Information security best practices, data handling, and SOC2 guidelines.</p>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div className="bg-indigo-600 h-full w-4/5"></div>
            </div>
            <span className="text-[10px] text-indigo-400 font-bold block">80% Completed</span>
          </div>
        </div>
      </div>
    </HasPermission>
  );
}
