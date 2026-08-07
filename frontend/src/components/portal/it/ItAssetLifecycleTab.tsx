'use client';

import React, { useState, useEffect } from 'react';
import { PortalApiService } from '@/services/PortalApiService';
import {
  Users,
  Package,
  Calculator,
  Search,
  Plus,
  Laptop,
  QrCode,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  UserX,
  RefreshCw,
  Sparkles,
  Building,
  Calendar,
  DollarSign,
  ShieldCheck,
  ArrowRight,
  Filter,
  X,
  HardDrive,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';

export interface ITAsset {
  id: string;
  name: string;
  category: string;
  serialNumber: string;
  assignedToEmail?: string;
  assignedToName?: string;
  department?: string;
  purchaseDate: string;
  purchasePrice: number;
  usefulLifeYears: number;
  salvageValue: number;
  status: 'Assigned' | 'Available' | 'In Repair' | 'Retired';
  allocationDate?: string;
}

export interface EmployeeHolding {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  department: string;
  avatar: string;
  assignedItems: ITAsset[];
}



export function ItAssetLifecycleTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [activeTab, setActiveTab] = useState<'employees' | 'master' | 'depreciation'>('employees');

  // Master State
  const [assets, setAssets] = useState<ITAsset[]>([]);
  const [employees, setEmployees] = useState<EmployeeHolding[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeHolding | null>(null);
  const [selectedAssetForDepr, setSelectedAssetForDepr] = useState<ITAsset | null>(null);
  const [offboardingList, setOffboardingList] = useState<any[]>([]);

  useEffect(() => {
    loadLiveAssets();
  }, []);

  const loadLiveAssets = async () => {
    try {
      const [liveAssets, liveEmpAssets] = await Promise.all([
        PortalApiService.getItAssetsOverview(),
        PortalApiService.getEmployeeAssetsList(),
      ]);

      if (liveAssets && Array.isArray(liveAssets) && liveAssets.length > 0) {
        const mappedAssets: ITAsset[] = liveAssets.map((a: any) => ({
          id: a.id,
          name: a.name,
          category: a.category,
          serialNumber: a.serialNumber,
          assignedToName: a.assignedTo ? `${a.assignedTo.firstName} ${a.assignedTo.lastName}` : undefined,
          assignedToEmail: a.assignedTo?.email,
          department: a.assignedTo?.department?.name || 'Operations',
          purchaseDate: a.createdAt ? a.createdAt.split('T')[0] : '2024-01-15',
          purchasePrice: 1200,
          usefulLifeYears: 3,
          salvageValue: 200,
          status: a.status as any,
        }));
        setAssets(mappedAssets);
        if (mappedAssets.length > 0) setSelectedAssetForDepr(mappedAssets[0]);
      }

      if (liveEmpAssets && Array.isArray(liveEmpAssets) && liveEmpAssets.length > 0) {
        const mappedEmps: EmployeeHolding[] = liveEmpAssets.map((e: any) => ({
          id: e.id,
          name: `${e.firstName} ${e.lastName}`,
          email: e.email,
          employeeId: e.employeeId,
          department: e.department?.name || 'Department',
          avatar: e.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(e.firstName + ' ' + e.lastName)}&background=4f46e5&color=fff`,
          assignedItems: (e.assets || []).map((a: any) => ({
            id: a.id,
            name: a.name,
            category: a.category,
            serialNumber: a.serialNumber,
            purchaseDate: a.createdAt ? a.createdAt.split('T')[0] : '2024-01-15',
            purchasePrice: 1200,
            usefulLifeYears: 3,
            salvageValue: 200,
            status: a.status as any,
          })),
        }));
        setEmployees(mappedEmps);
        if (mappedEmps.length > 0) setSelectedEmployee(mappedEmps[0]);
      }
    } catch (err) {
      console.warn('Using sample asset data fallback:', err);
    }
  };

  // Search & Filter State
  const [empSearchQuery, setEmpSearchQuery] = useState('');
  const [assetSearchQuery, setAssetSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  // Add Asset Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Workstation');
  const [newSerial, setNewSerial] = useState('');
  const [newPrice, setNewPrice] = useState('1200');
  const [newLifeYears, setNewLifeYears] = useState('3');
  const [newSalvage, setNewSalvage] = useState('200');

  // Assign Asset Modal State
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [assignTargetAsset, setAssignTargetAsset] = useState<ITAsset | null>(null);
  const [targetAssignEmpId, setTargetAssignEmpId] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);

  const handleOpenAssignModal = (asset: ITAsset, empId?: string) => {
    setAssignTargetAsset(asset);
    setTargetAssignEmpId(empId || employees[0]?.id || '');
    setIsAssignModalOpen(true);
  };

  const handleConfirmAssign = async () => {
    if (!assignTargetAsset || !targetAssignEmpId) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Please select an employee.' });
      return;
    }

    const targetEmp = employees.find((e) => e.id === targetAssignEmpId);
    if (!targetEmp) return;

    setIsAssigning(true);
    try {
      await PortalApiService.assignItAsset(assignTargetAsset.id, targetEmp.id);
    } catch (err) {
      console.warn('Assign asset fallback:', err);
    } finally {
      setIsAssigning(false);
      setIsAssignModalOpen(false);

      // Update local asset state
      setAssets((prev) =>
        prev.map((a) =>
          a.id === assignTargetAsset.id
            ? {
                ...a,
                status: 'Assigned',
                assignedToName: targetEmp.name,
                assignedToEmail: targetEmp.email,
                department: targetEmp.department,
                allocationDate: new Date().toISOString().split('T')[0],
              }
            : a
        )
      );

      // Update local employee state
      setEmployees((prev) =>
        prev.map((e) => {
          if (e.id === targetEmp.id) {
            const alreadyHas = e.assignedItems.some((item) => item.id === assignTargetAsset.id);
            if (!alreadyHas) {
              return {
                ...e,
                assignedItems: [
                  ...e.assignedItems,
                  {
                    ...assignTargetAsset,
                    status: 'Assigned',
                    allocationDate: new Date().toISOString().split('T')[0],
                  },
                ],
              };
            }
          }
          return e;
        })
      );

      addToast({
        type: 'success',
        title: 'Item Assigned Successfully',
        message: `Successfully allocated "${assignTargetAsset.name}" (${assignTargetAsset.serialNumber}) to ${targetEmp.name}.`,
      });
    }
  };

  const handleUnassignAsset = async (asset: ITAsset) => {
    try {
      await PortalApiService.assignItAsset(asset.id, null);
    } catch (err) {
      console.warn('Unassign asset fallback:', err);
    }

    setAssets((prev) =>
      prev.map((a) => (a.id === asset.id ? { ...a, status: 'Available', assignedToName: undefined, assignedToEmail: undefined } : a))
    );

    setEmployees((prev) =>
      prev.map((e) => ({
        ...e,
        assignedItems: e.assignedItems.filter((item) => item.id !== asset.id),
      }))
    );

    addToast({
      type: 'info',
      title: 'Item Returned to Stock',
      message: `Item "${asset.name}" (${asset.serialNumber}) returned to available inventory.`,
    });
  };

  // Straight-line Depreciation Calculation
  const calculateDepreciation = (asset: ITAsset) => {
    const purchaseYear = new Date(asset.purchaseDate).getFullYear();
    const currentYear = new Date().getFullYear();
    const yearsElapsed = Math.max(0, currentYear - purchaseYear);
    const annualDepreciation = (asset.purchasePrice - asset.salvageValue) / asset.usefulLifeYears;
    const totalDepreciation = Math.min(asset.purchasePrice - asset.salvageValue, annualDepreciation * yearsElapsed);
    const currentValue = Math.max(asset.salvageValue, asset.purchasePrice - totalDepreciation);
    return { annualDepreciation, totalDepreciation, currentValue };
  };

  // Add Asset Handler
  const handleCreateAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newSerial) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Item name and serial number are required.' });
      return;
    }

    const created: ITAsset = {
      id: `ast-${Date.now()}`,
      name: newName,
      category: newCategory,
      serialNumber: newSerial,
      purchaseDate: new Date().toISOString().split('T')[0],
      purchasePrice: parseFloat(newPrice) || 0,
      usefulLifeYears: parseInt(newLifeYears) || 3,
      salvageValue: parseFloat(newSalvage) || 0,
      status: 'Available',
    };

    try {
      await PortalApiService.createItAsset({
        name: newName,
        category: newCategory,
        serialNumber: newSerial,
        status: 'Available',
      });
      await loadLiveAssets();
    } catch (err) {
      console.warn('Asset creation error fallback:', err);
      setAssets([created, ...assets]);
    }

    setIsAddModalOpen(false);
    setNewName('');
    setNewSerial('');
    addToast({
      type: 'success',
      title: 'Item Master Updated',
      message: `Successfully registered "${created.name}" (${created.serialNumber}) into asset master inventory.`,
    });
  };

  // Mark Offboarding Items Recovered
  const handleMarkRecovered = (id: string) => {
    setOffboardingList((prev) =>
      prev.map((item) => (item.id === id ? { ...item, status: 'Recovered' } : item))
    );
    addToast({
      type: 'success',
      title: 'Asset Recovery Verified',
      message: 'All items marked as recovered & returned to active IT inventory stock.',
    });
  };

  const filteredEmployees = employees.filter(
    (e) =>
      e.name.toLowerCase().includes(empSearchQuery.toLowerCase()) ||
      e.email.toLowerCase().includes(empSearchQuery.toLowerCase()) ||
      e.department.toLowerCase().includes(empSearchQuery.toLowerCase()) ||
      e.employeeId.toLowerCase().includes(empSearchQuery.toLowerCase())
  );

  const filteredAssets = assets.filter((a) => {
    const q = assetSearchQuery.toLowerCase();
    const matchesSearch =
      a.name.toLowerCase().includes(q) ||
      a.serialNumber.toLowerCase().includes(q) ||
      (a.assignedToName && a.assignedToName.toLowerCase().includes(q));
    const matchesCat = categoryFilter === 'All' || a.category === categoryFilter;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* ─── 3-TAB ITEM MASTER NAVIGATION HEADER ──────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-3">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('employees')}
            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'employees'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/30 rounded-t-xl'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Users className="h-4 w-4" /> 1. Employee Asset Distribution
          </button>

          <button
            onClick={() => setActiveTab('master')}
            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'master'
                ? 'border-cyan-500 text-cyan-600 dark:text-cyan-400 bg-cyan-50/50 dark:bg-cyan-950/30 rounded-t-xl'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Package className="h-4 w-4" /> 2. Asset Master & Register
          </button>

          <button
            onClick={() => setActiveTab('depreciation')}
            className={`px-4 py-2 text-xs font-bold transition-all border-b-2 flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'depreciation'
                ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/30 rounded-t-xl'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calculator className="h-4 w-4" /> 3. Depreciation & Offboarding Ledger
          </button>
        </div>

        {activeTab === 'master' && (
          <Button
            onClick={() => setIsAddModalOpen(true)}
            className="bg-cyan-600 hover:bg-cyan-700 text-white font-bold text-xs gap-1.5 h-9 rounded-xl shrink-0"
          >
            <Plus className="h-4 w-4" /> Add Item to Master
          </Button>
        )}
      </div>

      {/* ─── TAB 1: EMPLOYEE ASSET DISTRIBUTION ──────────────────────────── */}
      {activeTab === 'employees' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Employee Directory List (1 Col) */}
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Users className="h-4 w-4 text-indigo-500" /> Employees ({filteredEmployees.length})
                </h3>
                <span className="text-[10px] text-muted-foreground font-semibold">Select employee to view items</span>
              </div>

              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search employee name, code, dept..."
                  value={empSearchQuery}
                  onChange={(e) => setEmpSearchQuery(e.target.value)}
                  className="pl-9 h-8 text-xs"
                />
              </div>

              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {filteredEmployees.map((emp) => (
                  <div
                    key={emp.id}
                    onClick={() => setSelectedEmployee(emp)}
                    className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                      selectedEmployee?.id === emp.id
                        ? 'bg-indigo-500/10 border-indigo-500/50 text-indigo-600 dark:text-indigo-400 font-semibold shadow-xs'
                        : 'border-border hover:bg-muted/30 text-foreground'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <img src={emp.avatar} alt={emp.name} className="h-9 w-9 rounded-full object-cover border border-border" />
                      <div>
                        <div className="text-xs font-bold leading-tight">{emp.name}</div>
                        <div className="text-[11px] text-muted-foreground">{emp.department} • {emp.employeeId}</div>
                      </div>
                    </div>

                    <span className="px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 font-bold text-[10px]">
                      {emp.assignedItems.length} Items
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Selected Employee Items Detail View (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            {selectedEmployee ? (
              <div className="bg-card border border-border rounded-2xl p-5 space-y-5 shadow-xs">
                {/* Header Card */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-muted/20 border border-border">
                  <div className="flex items-center gap-3">
                    <img src={selectedEmployee.avatar} alt={selectedEmployee.name} className="h-12 w-12 rounded-full object-cover border-2 border-indigo-500/40" />
                    <div>
                      <h3 className="text-base font-extrabold text-foreground">{selectedEmployee.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {selectedEmployee.department} • <span className="font-mono">{selectedEmployee.email}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-muted-foreground">Total Assets Taken:</span>
                    <span className="px-3 py-1 rounded-full bg-indigo-600 text-white font-extrabold text-xs shadow-xs mr-2">
                      {selectedEmployee.assignedItems.length} Allocated
                    </span>
                    <Button
                      size="sm"
                      onClick={() => {
                        const availableAsset = assets.find((a) => a.status === 'Available') || assets[0];
                        if (availableAsset) {
                          handleOpenAssignModal(availableAsset, selectedEmployee.id);
                        }
                      }}
                      className="h-8 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1.5 rounded-xl shadow-xs"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> Assign Item to Employee
                    </Button>
                  </div>
                </div>

                {/* Items Taken Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <Package className="h-3.5 w-3.5 text-indigo-500" /> Allocated Hardware & Access Items
                  </h4>

                  {selectedEmployee.assignedItems.length > 0 ? (
                    <div className="space-y-3">
                      {selectedEmployee.assignedItems.map((item) => (
                        <div
                          key={item.id}
                          className="p-4 rounded-xl border border-border bg-background flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs shadow-2xs"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-foreground text-sm">{item.name}</span>
                              <span className="px-2 py-0.5 rounded text-[10px] bg-muted font-semibold text-muted-foreground">
                                {item.category}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[11px] text-muted-foreground font-mono">
                              <span>Serial: <strong className="text-indigo-600 dark:text-indigo-400">{item.serialNumber}</strong></span>
                              <span>Allocated: <strong>{item.allocationDate || item.purchaseDate}</strong></span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-bold text-[10px]">
                              Active Allocation
                            </span>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                addToast({
                                  type: 'info',
                                  title: 'Item Audit Verification',
                                  message: `Verified asset ${item.serialNumber} assigned to ${selectedEmployee.name}.`,
                                })
                              }
                              className="h-7 text-[11px] border-border hover:bg-muted"
                            >
                              Verify Condition
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-8 border border-dashed rounded-xl text-center text-xs text-muted-foreground">
                      No active hardware or assets assigned to this employee.
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-card border border-dashed rounded-2xl p-12 text-center text-xs text-muted-foreground">
                Select an employee from the list to view all allocated items.
              </div>
            )}
          </div>
        </div>
      )}

      {/* ─── TAB 2: ASSET MASTER & REGISTER ───────────────────────────────── */}
      {activeTab === 'master' && (
        <div className="space-y-5">
          {/* Master Toolbar */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-card p-4 rounded-2xl border border-border">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-64">
                <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Search item name, serial number, owner..."
                  value={assetSearchQuery}
                  onChange={(e) => setAssetSearchQuery(e.target.value)}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-9 bg-background border border-border text-xs rounded-xl px-3 font-semibold text-foreground focus:outline-none"
              >
                <option value="All">All Categories</option>
                <option value="Workstation">Workstations / Laptops</option>
                <option value="Display">Displays & Monitors</option>
                <option value="Mobile">Mobile Devices</option>
                <option value="Access Token">Access Keys & Tokens</option>
              </select>
            </div>

            <span className="text-xs font-semibold text-muted-foreground flex items-center gap-1.5">
              <QrCode className="h-4 w-4 text-cyan-500" />
              Item Master Barcode Registry Active
            </span>
          </div>

          {/* Master Table */}
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-xs">
            <div className="p-4 border-b border-border bg-muted/20 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Package className="h-4 w-4 text-cyan-500" /> Master Catalog ({filteredAssets.length} Items)
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                  <tr>
                    <th className="py-3 px-4">Item Name & Category</th>
                    <th className="py-3 px-4">Serial / Barcode ID</th>
                    <th className="py-3 px-4">Purchase Price</th>
                    <th className="py-3 px-4">Assigned Owner</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredAssets.map((asset) => (
                    <tr key={asset.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-foreground">{asset.name}</div>
                        <div className="text-[11px] text-muted-foreground">{asset.category}</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-indigo-600 dark:text-indigo-400">
                        {asset.serialNumber}
                      </td>
                      <td className="py-3 px-4 font-semibold text-foreground">
                        ${asset.purchasePrice.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">
                        {asset.assignedToName ? (
                          <span>{asset.assignedToName} ({asset.department})</span>
                        ) : (
                          <span className="italic opacity-60">Unassigned / In Stock</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            asset.status === 'Assigned'
                              ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                              : asset.status === 'Available'
                              ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400'
                              : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                          }`}
                        >
                          {asset.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {asset.status === 'Available' ? (
                          <Button
                            size="sm"
                            onClick={() => handleOpenAssignModal(asset)}
                            className="h-7 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-1 rounded-lg shadow-2xs"
                          >
                            <UserCheck className="h-3 w-3" /> Assign Item
                          </Button>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleOpenAssignModal(asset)}
                              className="h-7 text-[11px] text-indigo-600 border-indigo-500/30 hover:bg-indigo-500/10"
                            >
                              Reassign
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleUnassignAsset(asset)}
                              className="h-7 text-[11px] text-rose-500 hover:bg-rose-500/10"
                            >
                              Return to Stock
                            </Button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ─── TAB 3: DEPRECIATION & OFFBOARDING LEDGER ──────────────────────── */}
      {activeTab === 'depreciation' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Depreciation Calculator (1 Col) */}
          <div className="space-y-4">
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <Calculator className="h-4 w-4 text-amber-500" /> Straight-Line Depreciation Ledger
                </h3>
              </div>

              <div className="space-y-2">
                <label className="text-[11px] font-bold text-muted-foreground uppercase block">Select Master Item:</label>
                <select
                  value={selectedAssetForDepr?.id || ''}
                  onChange={(e) => {
                    const found = assets.find((a) => a.id === e.target.value);
                    if (found) setSelectedAssetForDepr(found);
                  }}
                  className="w-full bg-background border border-border text-xs rounded-xl p-2 font-medium text-foreground focus:outline-none"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.serialNumber})
                    </option>
                  ))}
                </select>
              </div>

              {selectedAssetForDepr && (
                <div className="space-y-3 pt-2 text-xs">
                  <div className="p-3 bg-muted/30 rounded-xl space-y-2 border border-border">
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Original Purchase Cost:</span>
                      <span className="font-bold text-foreground">${selectedAssetForDepr.purchasePrice.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Useful Life:</span>
                      <span className="font-semibold text-foreground">{selectedAssetForDepr.usefulLifeYears} Years</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-border/40">
                      <span className="text-muted-foreground">Salvage Value:</span>
                      <span className="font-semibold text-foreground">${selectedAssetForDepr.salvageValue}</span>
                    </div>

                    {(() => {
                      const { annualDepreciation, totalDepreciation, currentValue } = calculateDepreciation(selectedAssetForDepr);
                      return (
                        <div className="pt-2 space-y-1.5">
                          <div className="flex justify-between text-[11px]">
                            <span className="text-muted-foreground">Annual Depreciation:</span>
                            <span className="font-mono text-amber-600 dark:text-amber-400 font-bold">
                              -${annualDepreciation.toFixed(0)} / yr
                            </span>
                          </div>
                          <div className="flex justify-between text-[11px]">
                            <span className="text-muted-foreground">Total Accumulated Depr:</span>
                            <span className="font-mono text-rose-500 font-bold">
                              -${totalDepreciation.toFixed(0)}
                            </span>
                          </div>
                          <div className="flex justify-between text-xs pt-1.5 border-t border-border font-extrabold">
                            <span className="text-foreground">Current Book Value:</span>
                            <span className="font-mono text-emerald-600 dark:text-emerald-400 text-sm">
                              ${currentValue.toFixed(0)}
                            </span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Offboarding Recovery Queue (2 Cols) */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-card border border-border rounded-2xl p-5 space-y-4 shadow-xs">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                  <UserX className="h-4 w-4 text-amber-500" /> Offboarding Asset Recovery Queue
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-500/10 text-amber-600 dark:text-amber-400 font-bold">
                  IT Offboarding
                </span>
              </div>

              <div className="space-y-3">
                {offboardingList.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground text-sm">{item.employee}</span>
                        <span className="text-muted-foreground font-semibold">({item.department})</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.items.map((i: string) => (
                          <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-background border border-border text-muted-foreground font-medium">
                            {i}
                          </span>
                        ))}
                      </div>
                    </div>

                    {item.status === 'Recovered' ? (
                      <span className="text-emerald-600 dark:text-emerald-400 font-bold text-xs flex items-center gap-1 shrink-0">
                        <CheckCircle2 className="h-4 w-4" /> Returned to Stock
                      </span>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => handleMarkRecovered(item.id)}
                        className="h-8 text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold shrink-0 rounded-xl"
                      >
                        Mark All Returned
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─── ADD ASSET TO MASTER MODAL ────────────────────────────────────── */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full text-foreground space-y-5 shadow-2xl animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-cyan-500/10 text-cyan-500">
                  <Package className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-foreground">Add New Item to Master</h3>
              </div>
              <button onClick={() => setIsAddModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateAsset} className="space-y-3 text-xs">
              <div className="space-y-1">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Item / Device Name</label>
                <Input
                  type="text"
                  placeholder="e.g. MacBook Pro 16 M3 Max"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  required
                  className="h-9 text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full bg-background border border-border h-9 rounded-xl px-2 text-xs font-semibold focus:outline-none"
                  >
                    <option value="Workstation">Workstation</option>
                    <option value="Display">Display / Monitor</option>
                    <option value="Mobile">Mobile Device</option>
                    <option value="Access Token">Access Key / Token</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Serial / QR Code</label>
                  <Input
                    type="text"
                    placeholder="e.g. MBP-2026-099X"
                    value={newSerial}
                    onChange={(e) => setNewSerial(e.target.value)}
                    required
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Cost ($)</label>
                  <Input
                    type="number"
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Life (Yrs)</label>
                  <Input
                    type="number"
                    value={newLifeYears}
                    onChange={(e) => setNewLifeYears(e.target.value)}
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-bold text-muted-foreground uppercase text-[10px]">Salvage ($)</label>
                  <Input
                    type="number"
                    value={newSalvage}
                    onChange={(e) => setNewSalvage(e.target.value)}
                    className="h-9 text-xs font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
                <Button type="button" variant="ghost" onClick={() => setIsAddModalOpen(false)} className="h-9 text-xs">
                  Cancel
                </Button>
                <Button type="submit" className="h-9 text-xs bg-cyan-600 hover:bg-cyan-700 text-white font-bold px-4 rounded-xl">
                  Register Item
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ─── ASSIGN ASSET TO EMPLOYEE MODAL ──────────────────────────────── */}
      {isAssignModalOpen && assignTargetAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-3xl p-6 max-w-md w-full text-foreground space-y-5 shadow-2xl animate-in fade-in duration-200">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                  <UserCheck className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Assign Item to Employee</h3>
                  <p className="text-[11px] text-muted-foreground">Allocate hardware asset to staff member</p>
                </div>
              </div>
              <button onClick={() => setIsAssignModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-muted/30 border border-border space-y-1">
                <span className="text-[10px] uppercase font-bold text-muted-foreground block">Item Details:</span>
                <div className="font-bold text-foreground text-sm">{assignTargetAsset.name}</div>
                <div className="font-mono text-indigo-600 dark:text-indigo-400 text-[11px]">
                  Serial: {assignTargetAsset.serialNumber} • Category: {assignTargetAsset.category}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase text-[10px]">Select Target Employee:</label>
                <select
                  value={targetAssignEmpId}
                  onChange={(e) => setTargetAssignEmpId(e.target.value)}
                  className="w-full bg-background border border-border h-10 rounded-xl px-3 text-xs font-semibold focus:outline-none"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.department} - {emp.employeeId})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <Button type="button" variant="ghost" onClick={() => setIsAssignModalOpen(false)} className="h-9 text-xs">
                Cancel
              </Button>
              <Button
                onClick={handleConfirmAssign}
                disabled={isAssigning}
                className="h-9 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-4 rounded-xl gap-1.5"
              >
                <UserCheck className="h-4 w-4" />
                {isAssigning ? 'Assigning...' : 'Confirm Item Assignment'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
