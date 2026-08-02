'use client';

import React from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Award, BookOpen, CheckCircle2, Users } from 'lucide-react';

const courses = [
  { id: 1, title: 'Information Security & Data Compliance 2026', duration: '2 Hours', enrolled: 48, status: 'Mandatory' },
  { id: 2, title: 'Modern React & TypeScript Architecture', duration: '8 Hours', enrolled: 15, status: 'Elective' },
  { id: 3, title: 'Managerial Leadership & Feedback Excellence', duration: '4 Hours', enrolled: 8, status: 'Leadership' },
];

export default function TrainingPage() {
  return (
    <div className="space-y-8">
      <PageHeader
        title="Training & Skill Development"
        description="Assign compliance courses, skill training programs, and track employee certification status."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {courses.map((c) => (
          <div key={c.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
            <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 flex items-center justify-center font-bold">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                {c.status}
              </span>
              <h4 className="text-sm font-bold text-foreground mt-1">{c.title}</h4>
              <p className="text-xs text-muted-foreground mt-1">{c.duration} · {c.enrolled} Enrolled</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
