'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, PerformanceReview, Employee } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Target, Plus, Star, Award, CheckCircle2, TrendingUp, X } from 'lucide-react';

export default function AdminPerformancePage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [reviews, setReviews] = useState<PerformanceReview[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    employeeId: '',
    reviewer: 'Manager Evaluator',
    rating: '4.5',
    reviewCycle: 'Q3 2026',
    status: 'Completed',
  });

  const fetchData = async () => {
    try {
      const [revs, emps] = await Promise.all([
        CompanyApiService.getPerformanceReviews(),
        CompanyApiService.getEmployees(),
      ]);
      setReviews(revs);
      setEmployees(emps);
      if (emps.length > 0) {
        setFormData((prev) => ({ ...prev, employeeId: emps[0].id }));
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.employeeId) return;

    setIsSaving(true);
    try {
      await CompanyApiService.createPerformanceReview(formData);
      addToast({ type: 'success', title: 'Performance Review Created', message: 'Appraisal evaluation recorded.' });
      setIsModalOpen(false);
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Performance Reviews & Appraisal OKRs"
        description="Track quarterly employee key performance indicators (KPIs), evaluator rating scores, and review cycles."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2">
            <Plus className="h-4 w-4" /> Conduct Appraisal Review
          </Button>
        }
      />

      {/* Reviews Table */}
      <div className="bg-card border border-border rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase tracking-wider font-bold text-[10px]">
              <tr>
                <th className="p-3.5 rounded-l-xl">Employee</th>
                <th className="p-3.5">Review Cycle</th>
                <th className="p-3.5">Evaluator</th>
                <th className="p-3.5">Rating Score</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 rounded-r-xl">Outcome</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reviews.map((r) => (
                <tr key={r.id} className="hover:bg-muted/40 transition-colors">
                  <td className="p-3.5 font-bold text-foreground">
                    {r.employee ? `${r.employee.firstName} ${r.employee.lastName}` : 'Team Member'}
                  </td>
                  <td className="p-3.5 font-semibold text-indigo-500">{r.reviewCycle}</td>
                  <td className="p-3.5 text-muted-foreground">{r.reviewer}</td>
                  <td className="p-3.5">
                    <div className="flex items-center gap-1 font-mono font-extrabold text-amber-500">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      <span>{r.rating} / 5.0</span>
                    </div>
                  </td>
                  <td className="p-3.5">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
                      {r.status}
                    </span>
                  </td>
                  <td className="p-3.5 text-muted-foreground">
                    {r.rating >= 4.5 ? (
                      <span className="text-emerald-500 font-bold flex items-center gap-1"><TrendingUp className="h-3.5 w-3.5" /> Exceeds Expectations</span>
                    ) : (
                      <span className="text-foreground font-semibold">Meets Expectations</span>
                    )}
                  </td>
                </tr>
              ))}
              {reviews.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-muted-foreground">No performance appraisal reviews recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Award className="h-5 w-5 text-indigo-500" /> New Performance Review
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Select Employee</label>
                <select
                  value={formData.employeeId}
                  onChange={(e) => setFormData({ ...formData, employeeId: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                  required
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Review Cycle</label>
                <Input
                  value={formData.reviewCycle}
                  onChange={(e) => setFormData({ ...formData, reviewCycle: e.target.value })}
                  placeholder="e.g. Q3 2026"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Rating Score (1.0 - 5.0)</label>
                <Input
                  type="number"
                  step="0.1"
                  min="1"
                  max="5"
                  value={formData.rating}
                  onChange={(e) => setFormData({ ...formData, rating: e.target.value })}
                  required
                />
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5">
                  {isSaving ? 'Saving...' : 'Submit Evaluation'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
