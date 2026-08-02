'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, JobOpening } from '@/services/CompanyApiService';
import { Badge } from '@/components/ui/badge';
import { Briefcase, Users, UserPlus, CheckCircle2 } from 'lucide-react';

export default function RecruitmentPage() {
  const [jobs, setJobs] = useState<JobOpening[]>([]);

  useEffect(() => {
    CompanyApiService.getJobOpenings().then(setJobs);
  }, []);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Recruitment & Hiring Pipeline"
        description="Manage active job requisitions, candidate evaluation pipelines, interview scheduling, and offer letters."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {jobs.map((j) => (
          <div key={j.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded">
                {j.department?.name || 'Engineering'}
              </span>
              <Badge variant="success" className="text-[10px] font-bold">{j.status}</Badge>
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">{j.title}</h4>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                <Users className="h-3.5 w-3.5 text-indigo-500" />
                {j.vacancies} Vacancies Open
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
