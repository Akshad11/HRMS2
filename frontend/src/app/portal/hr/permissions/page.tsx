'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { HasPermission } from '@/components/shared/PermissionGuard';
import { usePermissions } from '@/hooks/usePermissions';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { CompanyApiService, Department } from '@/services/CompanyApiService';
import { Tenant } from '@/services/TenantService';
import {
  GRANULAR_PERMISSION_GROUPS,
  ALL_ACTION_KEYS,
  DEFAULT_DEPARTMENT_PRESETS,
} from '@/lib/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Building2,
  Globe,
  Sparkles,
  Plus,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Search,
  Save,
  X,
  RefreshCw,
} from 'lucide-react';

const DEFAULT_TENANTS: Tenant[] = [
  { id: 'all', name: 'All Tenants (SuperAdmin View)', slug: 'all-tenants', isActive: true, createdAt: '2026-01-01' },
  { id: 'tenant-acme', name: 'Acme Corporation', slug: 'acme-corp', isActive: true, createdAt: '2026-01-15' },
  { id: 'tenant-global', name: 'Global Tech Systems', slug: 'global-tech', isActive: true, createdAt: '2026-02-01' },
  { id: 'tenant-nexus', name: 'Nexus International', slug: 'nexus-int', isActive: true, createdAt: '2026-03-10' },
];

function PermissionsMatrixContent() {
  const { hasAnyPermission } = usePermissions();
  const user = useUserStore((state) => state.user);
  const addToast = useNotificationStore((state) => state.addToast);

  const userRole = (user?.role || '').toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole.includes('admin') || isSuperAdmin;
  const userTenantId = user?.tenantId || 'tenant-acme';

  const isGranted = (perms: string[]) => {
    if (isAdmin) return true;
    return hasAnyPermission(perms);
  };

  const canManageDept = isGranted(['hr.manage', 'role.manage', 'settings.manage']);

  const [tenants] = useState<Tenant[]>(DEFAULT_TENANTS);
  const [selectedTenantId, setSelectedTenantId] = useState<string>(isSuperAdmin ? 'all' : userTenantId);
  const [loading, setLoading] = useState(true);
  const [allDepartments, setAllDepartments] = useState<Department[]>([]);

  const [selectedDeptId, setSelectedDeptId] = useState<string | null>(null);
  const [selectedDeptPermissions, setSelectedDeptPermissions] = useState<string[]>([]);
  const [searchDeptPermQuery, setSearchDeptPermQuery] = useState('');
  const [isSavingDeptPerms, setIsSavingDeptPerms] = useState(false);

  const [isAddDeptModalOpen, setIsAddDeptModalOpen] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCode, setNewDeptCode] = useState('');
  const [newDeptCostCenter, setNewDeptCostCenter] = useState('');
  const [isCreatingDept, setIsCreatingDept] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const deptList = await CompanyApiService.getDepartments().catch(() => []);
      setAllDepartments(deptList || []);

      if (deptList && deptList.length > 0) {
        const nonAdmin = deptList.find(
          (d) =>
            !d.code.toUpperCase().includes('ADMIN') &&
            !d.code.toUpperCase().includes('SUPER') &&
            !d.name.toLowerCase().includes('admin')
        );
        const target = nonAdmin || deptList[0];
        setSelectedDeptId(target.id);
        setSelectedDeptPermissions(target.permissions || ALL_ACTION_KEYS);
      }
    } catch (e) {
      console.error('Data load error:', e);
    } finally {
      setLoading(false);
    }
  }

  const selectedDept = allDepartments.find((d) => d.id === selectedDeptId);
  const isSelectedDeptAdmin =
    selectedDept &&
    (selectedDept.code.toUpperCase() === 'ADMIN' ||
      selectedDept.code.toUpperCase() === 'SUPERADMIN' ||
      selectedDept.code.toUpperCase() === 'EXEC' ||
      selectedDept.name.toLowerCase().includes('admin') ||
      selectedDept.name.toLowerCase().includes('executive'));

  const handleSelectDepartment = (dept: Department) => {
    setSelectedDeptId(dept.id);
    setSelectedDeptPermissions(dept.permissions || ALL_ACTION_KEYS);
  };

  const handleToggleDepartmentPermission = (key: string) => {
    if (isSelectedDeptAdmin) {
      addToast({
        type: 'warning',
        title: 'System Protected',
        message: 'Admin / Executive department permissions are system-wide and locked.',
      });
      return;
    }
    setSelectedDeptPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleApplyDeptPreset = (presetKeys: string[], presetName: string) => {
    if (isSelectedDeptAdmin) {
      addToast({
        type: 'warning',
        title: 'System Protected',
        message: 'Admin / Executive department permissions cannot be modified.',
      });
      return;
    }
    setSelectedDeptPermissions(presetKeys);
    addToast({
      type: 'info',
      title: `${presetName} Applied`,
      message: 'Click "Save Department Permissions" to persist changes.',
    });
  };

  const handleTopupSubordinatesPreset = () => {
    if (isSelectedDeptAdmin) {
      addToast({
        type: 'warning',
        title: 'System Protected',
        message: 'Admin / Executive department permissions cannot be modified.',
      });
      return;
    }
    const topupKeys = DEFAULT_DEPARTMENT_PRESETS.SubordinatesTopUp || [];
    const merged = Array.from(new Set([...selectedDeptPermissions, ...topupKeys]));
    setSelectedDeptPermissions(merged);
    addToast({
      type: 'info',
      title: 'Subordinates Scope Top-Up Applied',
      message: 'Subordinates management scope added on top of existing permissions. Click Save to persist.',
    });
  };

  const handleSaveDepartmentPermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptId || !selectedDept) return;

    if (isSelectedDeptAdmin) {
      addToast({
        type: 'error',
        title: 'Permission Locked',
        message: 'Cannot alter system permissions for the Admin / Executive department.',
      });
      return;
    }

    setIsSavingDeptPerms(true);
    try {
      await CompanyApiService.updateDepartmentPermissions(selectedDeptId, selectedDeptPermissions);
      setAllDepartments((prev) =>
        prev.map((d) => (d.id === selectedDeptId ? { ...d, permissions: selectedDeptPermissions } : d))
      );

      addToast({
        type: 'success',
        title: 'Permissions Saved',
        message: `Successfully saved ${selectedDeptPermissions.length} permissions for department "${selectedDept.name}".`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err?.response?.data?.message || err.message || 'Failed to update department permissions.',
      });
    } finally {
      setIsSavingDeptPerms(false);
    }
  };

  const handleCreateDepartmentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDeptName.trim() || !newDeptCode.trim()) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Department name and code are required.',
      });
      return;
    }

    setIsCreatingDept(true);
    try {
      const created = await CompanyApiService.createDepartment({
        name: newDeptName.trim(),
        code: newDeptCode.trim().toUpperCase(),
        costCenter: newDeptCostCenter.trim() || 'CC-STD',
        permissions: DEFAULT_DEPARTMENT_PRESETS.EmployeeStandard,
      });

      setAllDepartments((prev) => [...prev, created]);
      setSelectedDeptId(created.id);
      setSelectedDeptPermissions(created.permissions || DEFAULT_DEPARTMENT_PRESETS.EmployeeStandard);
      setIsAddDeptModalOpen(false);
      setNewDeptName('');
      setNewDeptCode('');
      setNewDeptCostCenter('');

      addToast({
        type: 'success',
        title: 'Department Created',
        message: `Successfully created department "${created.name}" (${created.code}).`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Creation Failed',
        message: err?.response?.data?.message || err.message || 'Could not create department.',
      });
    } finally {
      setIsCreatingDept(false);
    }
  };

  return (
    <HasPermission permission="hr.manage">
      <div className="space-y-8">
        {/* Header Banner */}
        <div className="p-6 md:p-8 rounded-3xl bg-gradient-to-r from-blue-950 via-indigo-950 to-slate-900 border border-indigo-800/50 text-white shadow-2xl flex flex-col md:flex-row items-start md:items-center justify-between gap-6 relative overflow-hidden">
          <div className="space-y-1.5 z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/20 text-blue-300 text-xs font-bold border border-blue-500/30">
              <Sparkles className="h-3.5 w-3.5" />
              <span>HR Operations & Security Command</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">
              Departments & Permissions Matrix
            </h1>
            <p className="text-xs text-blue-200/80 max-w-2xl">
              Configure department hierarchies, fine-grained action permission matrices, and security presets.
            </p>
          </div>

          {isSuperAdmin && (
            <div className="z-10 shrink-0 bg-slate-900/80 border border-slate-700/80 p-3 rounded-2xl space-y-1">
              <label className="text-[10px] font-bold text-blue-300 uppercase tracking-wider block flex items-center gap-1.5">
                <Globe className="h-3 w-3 text-blue-400" /> Multi-Tenant Scope Switcher
              </label>
              <select
                value={selectedTenantId}
                onChange={(e) => setSelectedTenantId(e.target.value)}
                className="bg-slate-950 border border-indigo-500/40 text-white text-xs rounded-xl px-3 py-2 font-bold cursor-pointer hover:border-indigo-400 focus:outline-none"
              >
                {tenants.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} ({t.slug})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Top Bar with Add Department Action */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Building2 className="h-5 w-5 text-indigo-400" />
              Department Hierarchy & Security Permissions Matrix
            </h3>
            <p className="text-xs text-slate-400">
              Create custom company departments and configure fine-grained action permission presets.
            </p>
          </div>

          {canManageDept && (
            <Button
              onClick={() => setIsAddDeptModalOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[40px] px-4 rounded-xl shadow-lg shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add New Department
            </Button>
          )}
        </div>

        {/* Department Granular Matrix Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Left Sidebar: Department Units List */}
          <div className="lg:col-span-1 bg-slate-900 border border-slate-800 rounded-3xl p-4 space-y-3 shadow-xl">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-800 text-white font-bold text-xs">
              <Building2 className="h-4 w-4 text-indigo-400" />
              <span>Select Department ({allDepartments.length})</span>
            </div>

            <div className="space-y-1">
              {loading ? (
                <p className="text-xs text-slate-500 p-3">Loading departments...</p>
              ) : (
                allDepartments.map((dept) => {
                  const isSelected = dept.id === selectedDeptId;
                  const permCount = (dept.permissions && dept.permissions.length > 0)
                    ? dept.permissions.length
                    : ALL_ACTION_KEYS.length;

                  const isAdminDept =
                    dept.code.toUpperCase() === 'ADMIN' ||
                    dept.code.toUpperCase() === 'SUPERADMIN' ||
                    dept.code.toUpperCase() === 'EXEC' ||
                    dept.name.toLowerCase().includes('admin') ||
                    dept.name.toLowerCase().includes('executive');

                  return (
                    <button
                      key={dept.id}
                      onClick={() => handleSelectDepartment(dept)}
                      className={`w-full text-left p-3 rounded-2xl border transition-all flex items-center justify-between gap-2 cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-600/20 border-indigo-500 text-white font-bold shadow-md'
                          : 'border-transparent hover:bg-slate-800/60 text-slate-300 font-medium'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs truncate flex items-center gap-1.5">
                          {dept.name}
                          {isAdminDept && <Lock className="h-3 w-3 text-amber-400 inline shrink-0" />}
                        </p>
                        <p className="text-[10px] text-slate-500 font-mono">{dept.code}</p>
                      </div>
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full ${isSelected ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400'}`}>
                        {permCount}/{ALL_ACTION_KEYS.length}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Permission Matrix Control */}
          <div className="lg:col-span-3 space-y-6">
            {selectedDept ? (
              <form onSubmit={handleSaveDepartmentPermissions} className="space-y-6">
                <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
                  {/* Selected Department Header */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-indigo-600/20 border border-indigo-500/40 text-indigo-400 font-bold flex items-center justify-center shrink-0">
                        <ShieldCheck className="h-6 w-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-extrabold text-white">{selectedDept.name}</h2>
                          <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                            {selectedDept.code}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Cost Center: <span className="font-mono text-white font-bold">{selectedDept.costCenter || 'CC-STD'}</span> • Active Permissions: <span className="font-bold text-emerald-400">{selectedDeptPermissions.length} Granted</span>
                        </p>
                      </div>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <Input
                        value={searchDeptPermQuery}
                        onChange={(e) => setSearchDeptPermQuery(e.target.value)}
                        placeholder="Search permission actions..."
                        className="pl-9 h-9 text-xs bg-slate-950 border-slate-800 text-white"
                      />
                    </div>
                  </div>

                  {/* Admin Protection Lock Warning Banner */}
                  {isSelectedDeptAdmin ? (
                    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-center gap-3">
                      <Lock className="h-5 w-5 text-amber-400 shrink-0" />
                      <div className="text-xs space-y-0.5">
                        <p className="font-bold text-white">System Admin & Executive Department (Protected)</p>
                        <p className="text-amber-200/80">
                          Permissions for the System Admin & Executive department are fixed with unrestricted access and cannot be modified.
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="pt-2 flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-400 uppercase mr-1 flex items-center gap-1">
                        <Sparkles className="h-3 w-3 text-indigo-400" /> Presets:
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset(DEFAULT_DEPARTMENT_PRESETS.HROps, 'HR Operations')}
                        className="h-7 text-[11px] font-semibold border-indigo-500/40 text-indigo-300 bg-indigo-500/10 hover:bg-indigo-500/20"
                      >
                        HR
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset(DEFAULT_DEPARTMENT_PRESETS.Legal, 'Legal')}
                        className="h-7 text-[11px] font-semibold border-amber-500/40 text-amber-300 bg-amber-500/10 hover:bg-amber-500/20"
                      >
                        Legal
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset(DEFAULT_DEPARTMENT_PRESETS.ITSupport, 'IT Support')}
                        className="h-7 text-[11px] font-semibold border-blue-500/40 text-blue-300 bg-blue-500/10 hover:bg-blue-500/20"
                      >
                        IT Support
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset(DEFAULT_DEPARTMENT_PRESETS.EmployeeStandard, 'Employee (Sales/Others)')}
                        className="h-7 text-[11px] font-semibold border-purple-500/40 text-purple-300 bg-purple-500/10 hover:bg-purple-500/20"
                      >
                        Employee (Clockin/Timesheets/Leaves)
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleTopupSubordinatesPreset}
                        className="h-7 text-[11px] font-bold border-emerald-500/50 text-emerald-300 bg-emerald-500/20 hover:bg-emerald-500/30"
                      >
                        + Top-Up Subordinates Scope
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset(DEFAULT_DEPARTMENT_PRESETS.FullAccess, 'Full Access')}
                        className="h-7 text-[11px] font-semibold border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        Full Access
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => handleApplyDeptPreset([], 'Revoke All')}
                        className="h-7 text-[11px] font-semibold text-rose-400 border-rose-500/30 hover:bg-rose-500/20"
                      >
                        Revoke All
                      </Button>
                    </div>
                  )}
                </div>

                {/* Permission Groups Category Matrix */}
                <div className="space-y-6">
                  {GRANULAR_PERMISSION_GROUPS.map((group) => {
                    const filteredActions = group.actions.filter((a) => {
                      if (!searchDeptPermQuery.trim()) return true;
                      const q = searchDeptPermQuery.toLowerCase();
                      return a.name.toLowerCase().includes(q) || a.key.toLowerCase().includes(q) || a.description.toLowerCase().includes(q);
                    });

                    if (filteredActions.length === 0) return null;

                    return (
                      <div key={group.moduleKey} className="bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                          <div>
                            <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-indigo-400" />
                              {group.moduleName}
                            </h4>
                            <p className="text-[11px] text-slate-400 mt-0.5">{group.description}</p>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {filteredActions.map((action) => {
                            const isActionGranted = selectedDeptPermissions.includes(action.key);
                            return (
                              <div
                                key={action.key}
                                onClick={() => handleToggleDepartmentPermission(action.key)}
                                className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                                  isSelectedDeptAdmin
                                    ? 'opacity-60 cursor-not-allowed bg-slate-950 border-slate-800'
                                    : isActionGranted
                                    ? 'bg-emerald-500/10 border-emerald-500/30 text-white'
                                    : 'bg-slate-950 border-slate-800/80 text-slate-400 hover:border-slate-700'
                                }`}
                              >
                                <div className="space-y-0.5 min-w-0 pr-2">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-white">{action.name}</span>
                                    <code className="text-[10px] font-mono text-indigo-400 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                                      {action.key}
                                    </code>
                                  </div>
                                  <p className="text-[11px] text-slate-400 truncate">{action.description}</p>
                                </div>

                                <div className="shrink-0">
                                  {isActionGranted ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                                      <CheckCircle2 className="h-3 w-3" /> Granted
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full border border-slate-700">
                                      <Lock className="h-3 w-3" /> Restricted
                                    </span>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {!isSelectedDeptAdmin && (
                  <div className="flex items-center justify-end pt-4">
                    <Button
                      type="submit"
                      disabled={isSavingDeptPerms}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2 min-h-[42px] px-6 rounded-xl shadow-lg"
                    >
                      <Save className="h-4 w-4" />
                      {isSavingDeptPerms ? 'Saving Permissions...' : `Save Department Permissions (${selectedDeptPermissions.length})`}
                    </Button>
                  </div>
                )}
              </form>
            ) : (
              <div className="p-12 text-center bg-slate-900 border border-slate-800 rounded-3xl text-slate-400 text-xs">
                Select a department from the left sidebar to configure its permissions.
              </div>
            )}
          </div>
        </div>

        {/* Add Department Modal */}
        {isAddDeptModalOpen && (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 w-full max-w-md space-y-6 shadow-2xl animate-in zoom-in-95 duration-150">
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-indigo-400" />
                  Add New Department Unit
                </h3>
                <button onClick={() => setIsAddDeptModalOpen(false)} className="text-slate-400 hover:text-white p-1 rounded-lg">
                  <X className="h-4 w-4" />
                </button>
              </div>

              <form onSubmit={handleCreateDepartmentSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block font-bold text-slate-300 mb-1">Department Name</label>
                  <Input
                    placeholder="e.g. Sales & Business Operations"
                    value={newDeptName}
                    onChange={(e) => setNewDeptName(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-white text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Department Code</label>
                  <Input
                    placeholder="e.g. SALES-OPS"
                    value={newDeptCode}
                    onChange={(e) => setNewDeptCode(e.target.value.toUpperCase())}
                    className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-300 mb-1">Cost Center (Optional)</label>
                  <Input
                    placeholder="e.g. CC-401"
                    value={newDeptCostCenter}
                    onChange={(e) => setNewDeptCostCenter(e.target.value)}
                    className="bg-slate-950 border-slate-800 text-white text-xs font-mono"
                  />
                </div>

                <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                  <Button type="button" variant="outline" onClick={() => setIsAddDeptModalOpen(false)} className="border-slate-800 text-xs">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={isCreatingDept} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs">
                    {isCreatingDept ? 'Creating...' : 'Create Department'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </HasPermission>
  );
}

export default function PermissionsMatrixPage() {
  return (
    <Suspense
      fallback={
        <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
          <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
          <p>Loading Permissions Matrix...</p>
        </div>
      }
    >
      <PermissionsMatrixContent />
    </Suspense>
  );
}
