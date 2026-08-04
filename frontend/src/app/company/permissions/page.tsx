'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { CompanyApiService, Department } from '@/services/CompanyApiService';
import {
  GRANULAR_PERMISSION_GROUPS,
  ALL_ACTION_KEYS,
  DEFAULT_DEPARTMENT_PRESETS,
  ModulePermissionGroup,
  ActionPermission,
} from '@/lib/permissions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  ShieldCheck,
  Building2,
  CheckCircle2,
  Circle,
  Save,
  Sparkles,
  Search,
  CheckSquare,
  Square,
  SlidersHorizontal,
  Calendar,
  Lock,
  Layers,
  Info,
} from 'lucide-react';

export default function DepartmentPermissionsPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadDepartments();
  }, []);

  async function loadDepartments() {
    setIsLoading(true);
    try {
      const list = await CompanyApiService.getDepartments();
      setDepartments(list);
      if (list.length > 0) {
        setSelectedDeptId(list[0].id);
        setSelectedPermissions(list[0].permissions || ALL_ACTION_KEYS);
      }
    } catch (err: any) {
      console.error(err);
      addToast({ type: 'error', title: 'Data Error', message: 'Failed to load company departments.' });
    } finally {
      setIsLoading(false);
    }
  }

  const selectedDept = departments.find((d) => d.id === selectedDeptId);

  const handleSelectDepartment = (dept: Department) => {
    setSelectedDeptId(dept.id);
    setSelectedPermissions(dept.permissions || ALL_ACTION_KEYS);
  };

  const handleTogglePermission = (key: string) => {
    setSelectedPermissions((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleToggleModuleAll = (group: ModulePermissionGroup) => {
    const groupKeys = group.actions.map((a) => a.key);
    const allSelected = groupKeys.every((k) => selectedPermissions.includes(k));

    if (allSelected) {
      // Remove all group keys
      setSelectedPermissions((prev) => prev.filter((k) => !groupKeys.includes(k)));
    } else {
      // Add all missing group keys
      const newKeys = Array.from(new Set([...selectedPermissions, ...groupKeys]));
      setSelectedPermissions(newKeys);
    }
  };

  const handleApplyPreset = (presetKeys: string[], presetName: string) => {
    setSelectedPermissions(presetKeys);
    addToast({
      type: 'info',
      title: `${presetName} Applied`,
      message: 'Permission selection updated. Click Save to apply changes.',
    });
  };

  const handleTopupSubordinatesPreset = () => {
    const topupKeys = DEFAULT_DEPARTMENT_PRESETS.SubordinatesTopUp || [];
    const merged = Array.from(new Set([...selectedPermissions, ...topupKeys]));
    setSelectedPermissions(merged);
    addToast({
      type: 'info',
      title: 'Subordinates Scope Top-Up Applied',
      message: 'Subordinates scope added on top of existing permissions.',
    });
  };

  const handleSavePermissions = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDeptId) return;

    setIsSaving(true);
    try {
      const updated = await CompanyApiService.updateDepartmentPermissions(selectedDeptId, selectedPermissions);

      // Update local state list
      setDepartments((prev) =>
        prev.map((d) => (d.id === selectedDeptId ? { ...d, permissions: selectedPermissions } : d))
      );

      addToast({
        type: 'success',
        title: 'Permissions Saved',
        message: `Granular action permissions updated for ${updated.name || selectedDept?.name}.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.response?.data?.message || err.message || 'Could not update department permissions.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const getBadgeVariant = (badgeType: ActionPermission['badge']) => {
    switch (badgeType) {
      case 'SCOPE':
        return 'bg-purple-100 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800 font-bold';
      case 'APPROVE':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'CONFIG':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'CREATE':
        return 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 border-indigo-300 dark:border-indigo-800';
      case 'EDIT':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      case 'DELETE':
        return 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-300 dark:border-red-800';
      default:
        return 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-300 dark:border-slate-700';
    }
  };

  const filteredGroups = GRANULAR_PERMISSION_GROUPS.map((group) => {
    if (!searchQuery.trim()) return group;
    const q = searchQuery.toLowerCase();
    const matchingActions = group.actions.filter(
      (a) => a.name.toLowerCase().includes(q) || a.key.toLowerCase().includes(q) || a.description.toLowerCase().includes(q)
    );
    return { ...group, actions: matchingActions };
  }).filter((group) => group.actions.length > 0);

  if (isLoading) {
    return (
      <div className="p-12 text-center text-muted-foreground space-y-3">
        <div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-medium">Loading organization departments and granular permission matrices...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Department Feature Permissions"
        description="Configure fine-grained action permissions for each department. Disconnect policy creation (Leaves Setter) from approval actions (Accepting Leaves) to enforce compliance."
      />

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Column: Department List Sidebar */}
        <div className="lg:col-span-1 bg-card border border-border rounded-2xl p-4 space-y-3 shadow-xs">
          <div className="flex items-center gap-2 pb-3 border-b border-border text-foreground font-bold text-xs">
            <Building2 className="h-4 w-4 text-indigo-500" />
            <span>Select Department ({departments.length})</span>
          </div>

          <div className="space-y-1">
            {departments.map((dept) => {
              const isSelected = dept.id === selectedDeptId;
              const permCount = (dept.permissions && dept.permissions.length > 0)
                ? dept.permissions.length
                : ALL_ACTION_KEYS.length;

              return (
                <button
                  key={dept.id}
                  onClick={() => handleSelectDepartment(dept)}
                  className={`w-full text-left p-3 rounded-xl border transition-all flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500/50 text-indigo-700 dark:text-indigo-300 font-bold shadow-xs'
                      : 'border-transparent hover:bg-muted/60 text-foreground font-medium'
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-xs truncate">{dept.name}</p>
                    <p className="text-[10px] text-muted-foreground font-mono">{dept.code}</p>
                  </div>
                  <Badge variant={isSelected ? 'default' : 'secondary'} className="text-[9px] font-mono shrink-0">
                    {permCount}/{ALL_ACTION_KEYS.length}
                  </Badge>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Granular Control Matrix */}
        <div className="lg:col-span-3 space-y-6">
          {selectedDept ? (
            <form onSubmit={handleSavePermissions} className="space-y-6">
              {/* Department Header & Presets */}
              <div className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 font-bold flex items-center justify-center text-base shrink-0">
                      <ShieldCheck className="h-6 w-6" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-base font-extrabold text-foreground">{selectedDept.name}</h2>
                        <Badge variant="outline" className="text-[10px] font-mono font-bold">
                          {selectedDept.code}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        Cost Center: <span className="font-mono text-foreground font-semibold">{selectedDept.costCenter || 'CC-STD'}</span> • Employees Assigned: <span className="font-bold text-foreground">{selectedDept._count?.employees || 0}</span>
                      </p>
                    </div>
                  </div>

                  {/* Search Filter */}
                  <div className="relative w-full sm:w-64">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search permission actions..."
                      className="pl-9 h-9 text-xs"
                    />
                  </div>
                </div>

                {/* Quick Presets Bar */}
                <div className="pt-3 border-t border-border flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase mr-1 flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-indigo-500" /> Presets:
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.HROps, 'HR Operations')}
                    className="h-7 text-[11px] font-semibold border-indigo-300 dark:border-indigo-800 text-indigo-700 dark:text-indigo-300 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100"
                  >
                    HR
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.Legal, 'Legal')}
                    className="h-7 text-[11px] font-semibold border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-100"
                  >
                    Legal
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.ITSupport, 'IT Support')}
                    className="h-7 text-[11px] font-semibold border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100"
                  >
                    IT Support
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.EmployeeStandard, 'Employee (Sales/Others)')}
                    className="h-7 text-[11px] font-semibold border-purple-300 dark:border-purple-800 text-purple-700 dark:text-purple-300 bg-purple-50/50 dark:bg-purple-950/30 hover:bg-purple-100"
                  >
                    Employee (Clockin / Timesheets / Leaves)
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleTopupSubordinatesPreset}
                    className="h-7 text-[11px] font-bold border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-100"
                  >
                    + Top-Up Subordinates Scope
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.TeamManager, 'Team Manager')}
                    className="h-7 text-[11px] font-semibold border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100"
                  >
                    Team Manager
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset(DEFAULT_DEPARTMENT_PRESETS.FullAccess, 'Full Access')}
                    className="h-7 text-[11px] font-semibold hover:bg-indigo-50 dark:hover:bg-indigo-950"
                  >
                    Full Access
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleApplyPreset([], 'Revoke All')}
                    className="h-7 text-[11px] font-semibold text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                  >
                    Revoke All
                  </Button>
                </div>
              </div>

              {/* Granular Module Permission Groups */}
              <div className="space-y-6">
                {filteredGroups.map((group) => {
                  const groupKeys = group.actions.map((a) => a.key);
                  const selectedCount = groupKeys.filter((k) => selectedPermissions.includes(k)).length;
                  const isAllSelected = selectedCount === groupKeys.length;
                  const isSomeSelected = selectedCount > 0 && selectedCount < groupKeys.length;

                  return (
                    <div key={group.moduleKey} className="bg-card border border-border rounded-2xl p-6 shadow-xs space-y-4">
                      {/* Module Header */}
                      <div className="flex items-center justify-between pb-3 border-b border-border">
                        <div>
                          <div className="flex items-center gap-2">
                            <h3 className="font-extrabold text-sm text-foreground">{group.moduleName}</h3>
                            <Badge variant="secondary" className="text-[9px] font-mono">
                              {group.category}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-0.5">{group.description}</p>
                        </div>

                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleModuleAll(group)}
                          className="h-7 text-xs font-semibold gap-1.5 hover:bg-indigo-50 dark:hover:bg-indigo-950 text-indigo-600 dark:text-indigo-400"
                        >
                          {isAllSelected ? <CheckSquare className="h-3.5 w-3.5" /> : <Square className="h-3.5 w-3.5" />}
                          {isAllSelected ? 'Deselect Module' : 'Select All Module Actions'}
                        </Button>
                      </div>

                      {/* Action Cards List */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                        {group.actions.map((action) => {
                          const isGranted = selectedPermissions.includes(action.key);

                          return (
                            <div
                              key={action.key}
                              onClick={() => handleTogglePermission(action.key)}
                              className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                                isGranted
                                  ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800/80 shadow-xs'
                                  : 'bg-card border-border hover:bg-muted/40 opacity-70'
                              }`}
                            >
                              <div className="pt-0.5 shrink-0">
                                {isGranted ? (
                                  <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                ) : (
                                  <Circle className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>

                              <div className="space-y-1 min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-xs text-foreground truncate">{action.name}</span>
                                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getBadgeVariant(action.badge)}`}>
                                    {action.badge}
                                  </span>
                                </div>
                                <p className="text-[11px] text-muted-foreground leading-relaxed">{action.description}</p>
                                <p className="text-[9px] text-muted-foreground font-mono">Key: {action.key}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Save Bar */}
              <div className="flex items-center justify-between p-4 bg-card border border-border rounded-2xl shadow-xs">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  <span>Configured for <strong>{selectedDept.name}</strong> • Real-time action-level authorization</span>
                </div>

                <Button
                  type="submit"
                  disabled={isSaving}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold gap-2 min-h-[40px] px-6 shadow-md"
                >
                  <Save className="h-4 w-4" />
                  {isSaving ? 'Saving Permissions...' : 'Save Granular Permissions'}
                </Button>
              </div>
            </form>
          ) : (
            <div className="p-12 bg-card border border-border rounded-2xl text-center text-muted-foreground space-y-2">
              <Building2 className="h-8 w-8 mx-auto text-muted-foreground opacity-50" />
              <p className="text-xs font-medium">Select a department from the left sidebar to configure action-level feature access controls.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
