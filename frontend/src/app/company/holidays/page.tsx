'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Calendar, Plus, Trash2, CalendarDays, CheckCircle, Sparkles, X } from 'lucide-react';

export default function HolidaysPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [holidays, setHolidays] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    date: '',
    isMandatory: true,
    branchId: '',
  });

  const fetchHolidays = async () => {
    try {
      const [data, brs] = await Promise.all([
        CompanyApiService.getHolidays(),
        CompanyApiService.getBranches().catch(() => []),
      ]);
      setHolidays(data);
      setBranches(Array.isArray(brs) ? brs : []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.date) return;

    setIsSaving(true);
    try {
      await CompanyApiService.createHoliday({
        ...formData,
        branchId: formData.branchId || undefined,
      } as any);
      addToast({ type: 'success', title: 'Holiday Added', message: `${formData.title} has been added to the calendar.` });
      setIsModalOpen(false);
      setFormData({ title: '', date: '', isMandatory: true, branchId: '' });
      fetchHolidays();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!confirm(`Delete holiday ${title}?`)) return;
    try {
      await CompanyApiService.deleteHoliday(id);
      addToast({ type: 'info', title: 'Holiday Removed', message: `${title} deleted.` });
      fetchHolidays();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Company Holiday Calendar"
        description="Configure paid national holidays, regional office closures, and mandatory festive days for employee scheduling."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 font-bold text-xs gap-2">
            <Plus className="h-4 w-4" /> Add New Holiday
          </Button>
        }
      />

      {/* Holiday Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {holidays.map((h) => (
          <div key={h.id} className="bg-card border border-border rounded-2xl p-5 space-y-3 shadow-md hover:border-indigo-500/40 transition-all flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <Badge variant={h.isMandatory ? 'default' : 'outline'} className="text-[10px] font-bold">
                  {h.isMandatory ? 'Mandatory Paid Holiday' : 'Optional Floating'}
                </Badge>
                <h3 className="text-base font-extrabold text-foreground tracking-tight pt-1">{h.title}</h3>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(h.id, h.title)}
                className="text-muted-foreground hover:text-rose-500 h-8 w-8 p-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-border/60 text-xs text-muted-foreground font-mono">
              <CalendarDays className="h-4 w-4 text-indigo-500" />
              <span className="font-bold text-foreground">{h.date}</span>
            </div>
          </div>
        ))}

        {holidays.length === 0 && (
          <div className="col-span-full p-12 text-center bg-card border border-border rounded-2xl space-y-2">
            <Calendar className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm font-bold text-foreground">No Holidays Configured</p>
            <p className="text-xs text-muted-foreground">Click Add New Holiday to set company paid days off.</p>
          </div>
        )}
      </div>

      {/* Add Holiday Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-indigo-500" /> Add Company Holiday
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Holiday Name / Occasion</label>
                <Input
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="e.g. Independence Day, New Year's Day"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Holiday Date</label>
                <Input
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  required
                />
              </div>

              {branches.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Branch (Optional)</label>
                  <select
                    value={formData.branchId}
                    onChange={(e) => setFormData({ ...formData, branchId: e.target.value })}
                    className="w-full rounded-md border border-border bg-background px-3 py-2 text-xs text-foreground"
                  >
                    <option value="">All Branches (Company-wide)</option>
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>{b.name} ({b.city})</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="mandatory"
                  checked={formData.isMandatory}
                  onChange={(e) => setFormData({ ...formData, isMandatory: e.target.checked })}
                  className="rounded border-border text-indigo-600 focus:ring-indigo-500 h-4 w-4"
                />
                <label htmlFor="mandatory" className="text-xs font-semibold text-foreground cursor-pointer">
                  Mandatory Paid Company Holiday
                </label>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5">
                  {isSaving ? 'Saving...' : 'Add Holiday'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
