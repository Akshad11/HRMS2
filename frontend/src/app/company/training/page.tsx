'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BookOpen, Plus, Trash2 } from 'lucide-react';

export default function TrainingPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [courses, setCourses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Mandatory');
  const [durationHours, setDurationHours] = useState('2');

  const loadCourses = async () => {
    setLoading(true);
    try {
      const data = await CompanyApiService.getTrainingCourses();
      setCourses(data);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCourses();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await CompanyApiService.createTrainingCourse({
        title: title.trim(),
        category,
        durationHours: Number(durationHours) || 1,
      });
      setTitle('');
      addToast({ type: 'success', title: 'Course Created', message: 'Training program added.' });
      loadCourses();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Create Failed', message: err.message });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await CompanyApiService.deleteTrainingCourse(id);
      addToast({ type: 'success', title: 'Course Deleted', message: 'Training course removed.' });
      loadCourses();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Training & Skill Development"
        description="Assign compliance courses, skill training programs, and track employee certification status."
      />

      <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="Course title..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1"
        />
        <Input
          type="number"
          placeholder="Hours"
          value={durationHours}
          onChange={(e) => setDurationHours(e.target.value)}
          className="w-24"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-foreground"
        >
          <option value="Mandatory">Mandatory</option>
          <option value="Elective">Elective</option>
          <option value="Leadership">Leadership</option>
        </select>
        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5">
          <Plus className="h-4 w-4" /> Add Course
        </Button>
      </form>

      {loading ? (
        <p className="text-xs text-muted-foreground">Loading courses...</p>
      ) : courses.length === 0 ? (
        <p className="text-xs text-muted-foreground">No training courses created yet.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {courses.map((c) => (
            <div key={c.id} className="bg-card border border-border rounded-2xl p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-indigo-600 flex items-center justify-center font-bold">
                  <BookOpen className="h-5 w-5" />
                </div>
                <Button variant="ghost" size="icon" onClick={() => handleDelete(c.id)} className="text-rose-500 h-8 w-8">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div>
                <span className="text-[9px] font-bold uppercase tracking-wider text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                  {c.category}
                </span>
                <h4 className="text-sm font-bold text-foreground mt-1">{c.title}</h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {c.durationHours} Hours · {c.enrolledCount || 0} Enrolled
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
