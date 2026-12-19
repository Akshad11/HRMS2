'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';

export default function OnboardingPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HR Legal');

  const loadTasks = async () => {
    setLoading(true);
    try {
      const data = await CompanyApiService.getOnboardingTasks();
      setTasks(data);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', message: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTasks();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    try {
      await CompanyApiService.createOnboardingTask({ title: title.trim(), category });
      setTitle('');
      addToast({ type: 'success', title: 'Task Added', message: 'Onboarding checklist item created.' });
      loadTasks();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Create Failed', message: err.message });
    }
  };

  const handleToggleStatus = async (task: any) => {
    const nextStatus = task.status === 'Completed' ? 'Pending' : 'Completed';
    try {
      await CompanyApiService.updateOnboardingTask(task.id, { status: nextStatus });
      loadTasks();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.message });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await CompanyApiService.deleteOnboardingTask(id);
      addToast({ type: 'success', title: 'Task Removed', message: 'Onboarding item deleted.' });
      loadTasks();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Employee Onboarding Checklists"
        description="New hire onboarding workflow tracker — IT provisioning, HR document collection, and compliance verification."
      />

      <form onSubmit={handleAdd} className="bg-card border border-border rounded-2xl p-4 flex flex-col sm:flex-row gap-3">
        <Input
          placeholder="New onboarding checklist task..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="flex-1"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold text-foreground"
        >
          <option value="Compliance">Compliance</option>
          <option value="IT Setup">IT Setup</option>
          <option value="HR Legal">HR Legal</option>
          <option value="Manager Onboarding">Manager Onboarding</option>
        </select>
        <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold gap-1.5">
          <Plus className="h-4 w-4" /> Add Task
        </Button>
      </form>

      <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
        <h3 className="text-sm font-bold text-foreground">Onboarding Checklist ({tasks.length})</h3>
        {loading ? (
          <p className="text-xs text-muted-foreground">Loading tasks...</p>
        ) : tasks.length === 0 ? (
          <p className="text-xs text-muted-foreground">No onboarding tasks configured yet. Add one above.</p>
        ) : (
          <div className="space-y-3">
            {tasks.map((item) => (
              <div key={item.id} className="p-4 bg-muted/40 rounded-xl border border-border flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => handleToggleStatus(item)}
                  className="flex items-center gap-3 text-left flex-1 cursor-pointer"
                >
                  {item.status === 'Completed' ? (
                    <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="h-5 w-5 text-amber-500 shrink-0" />
                  )}
                  <div>
                    <h4 className="text-xs font-bold text-foreground">{item.title}</h4>
                    <span className="text-[10px] text-muted-foreground font-mono">{item.category}</span>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                      item.status === 'Completed'
                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50'
                        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/50'
                    }`}
                  >
                    {item.status}
                  </span>
                  <Button variant="ghost" size="icon" onClick={() => handleDelete(item.id)} className="text-rose-500 h-8 w-8">
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
