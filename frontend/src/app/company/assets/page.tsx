'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Asset, Employee } from '@/services/CompanyApiService';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Package, Plus, Trash2, Edit3, UserCheck, ShieldCheck, Laptop, Monitor, Smartphone, X } from 'lucide-react';

export default function AdminAssetsPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Laptop',
    serialNumber: '',
    status: 'Available',
    assignedToId: '',
  });

  const fetchData = async () => {
    try {
      const [asts, emps] = await Promise.all([
        CompanyApiService.getAssets(),
        CompanyApiService.getEmployees(),
      ]);
      setAssets(asts);
      setEmployees(emps);
    } catch (e: any) {
      console.error(e);
      addToast({ type: 'error', title: 'Load Error', message: e?.message || 'Could not load assets.' });
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.serialNumber) return;

    setIsSaving(true);
    try {
      await CompanyApiService.createAsset(formData);
      addToast({ type: 'success', title: 'Asset Registered', message: `${formData.name} added to inventory.` });
      setIsModalOpen(false);
      setFormData({ name: '', category: 'Hardware', serialNumber: '', status: 'Available', assignedToId: '' });
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete asset ${name}?`)) return;
    try {
      await CompanyApiService.deleteAsset(id);
      addToast({ type: 'info', title: 'Asset Deleted', message: `${name} removed.` });
      fetchData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Hardware & Asset Inventory Management"
        description="Register laptops, displays, accessories, track serial numbers, and assign devices to active staff members."
        actions={
          <Button onClick={() => setIsModalOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2">
            <Plus className="h-4 w-4" /> Add Hardware Asset
          </Button>
        }
      />

      {/* Assets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {assets.map((ast) => (
          <div key={ast.id} className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-md flex flex-col justify-between">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-indigo-600/20 text-indigo-500">
                  <Laptop className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-extrabold text-foreground">{ast.name}</h3>
                  <p className="text-[11px] text-muted-foreground font-mono">SN: {ast.serialNumber}</p>
                </div>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleDelete(ast.id, ast.name)}
                className="text-muted-foreground hover:text-rose-500 h-8 w-8 p-0"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>

            <div className="pt-2 border-t border-border flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-semibold">{ast.category}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  ast.status === 'Assigned'
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    : 'bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800'
                }`}
              >
                {ast.status}
              </span>
            </div>

            {ast.assignedTo && (
              <div className="p-2.5 bg-muted/60 rounded-xl border border-border text-[11px] flex items-center justify-between">
                <span className="text-muted-foreground">Assigned User:</span>
                <span className="font-bold text-foreground">{ast.assignedTo.firstName} {ast.assignedTo.lastName}</span>
              </div>
            )}
          </div>
        ))}

        {assets.length === 0 && (
          <div className="col-span-full p-12 text-center bg-card border border-border rounded-2xl space-y-2">
            <Package className="h-8 w-8 mx-auto text-muted-foreground" />
            <p className="text-sm font-bold text-foreground">No Assets Registered</p>
            <p className="text-xs text-muted-foreground">Click Add Hardware Asset to populate company inventory.</p>
          </div>
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-md space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
                <Package className="h-5 w-5 text-indigo-500" /> Add Hardware Asset
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Asset Name</label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. MacBook Pro 16 M3 Max"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                  >
                    <option value="Laptop">Laptop</option>
                    <option value="Monitor">Monitor</option>
                    <option value="Mobile Device">Mobile Device</option>
                    <option value="Accessory">Accessory</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-foreground">Serial Number</label>
                  <Input
                    value={formData.serialNumber}
                    onChange={(e) => setFormData({ ...formData, serialNumber: e.target.value })}
                    placeholder="e.g. MBP-8820-X"
                    required
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">Assign to Employee (Optional)</label>
                <select
                  value={formData.assignedToId}
                  onChange={(e) => setFormData({ ...formData, assignedToId: e.target.value })}
                  className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none"
                >
                  <option value="">Unassigned (Available in Pool)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.firstName} {emp.lastName} ({emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pt-3 border-t border-border flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)} className="text-xs font-bold">
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-5">
                  {isSaving ? 'Saving...' : 'Register Asset'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
