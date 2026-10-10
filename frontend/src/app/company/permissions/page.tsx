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
  getPermissionImpact,
  PermissionImpact,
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
  Zap,
  Unlock,
  Eye,
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Check,
  HelpCircle,
  Clock,
  DollarSign,
  UserCheck,
  FileText,
  Mail,
} from 'lucide-react';

export default function DepartmentPermissionsPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedPermissions, setSelectedPermissions] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // "What Happens When Enabled" Expanded Cards
  const [expandedActionKeys, setExpandedActionKeys] = useState<string[]>([]);
  // Capability & Compliance Summary Drawer Toggle
  const [showCapabilitySummary, setShowCapabilitySummary] = useState(true);
  // Risk Level Filter
  const [riskFilter, setRiskFilter] = useState<'ALL' | PermissionImpact['riskLevel']>('ALL');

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

  const toggleActionExpand = (key: string) => {
    setExpandedActionKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleExpandAllImpacts = () => {
    if (expandedActionKeys.length > 0) {
      setExpandedActionKeys([]);
    } else {
      setExpandedActionKeys(ALL_ACTION_KEYS);
    }
  };

  const handleToggleModuleAll = (group: ModulePermissionGroup) => {
    const groupKeys = group.actions.map((a) => a.key);
    const allSelected = groupKeys.every((k) => selectedPermissions.includes(k));

    if (allSelected) {
      setSelectedPermissions((prev) => prev.filter((k) => !groupKeys.includes(k)));
    } else {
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

  const getRiskBadgeVariant = (riskLevel: PermissionImpact['riskLevel']) => {
    switch (riskLevel) {
      case 'Safe':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border-emerald-300 dark:border-emerald-800';
      case 'Operational':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-300 dark:border-blue-800';
      case 'Managerial':
        return 'bg-purple-50 text-purple-700 dark:bg-purple-950/60 dark:text-purple-300 border-purple-300 dark:border-purple-800';
      case 'Sensitive':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-800';
      case 'Admin & Policy':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border-rose-300 dark:border-rose-800 font-bold';
      case 'High-Risk':
        return 'bg-red-100 text-red-800 dark:bg-red-950/80 dark:text-red-200 border-red-400 dark:border-red-700 font-bold';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-300';
    }
  };

  const filteredGroups = GRANULAR_PERMISSION_GROUPS.map((group) => {
    const matchingActions = group.actions.filter((a) => {
      const impact = getPermissionImpact(a.key);
      if (riskFilter !== 'ALL' && impact.riskLevel !== riskFilter) {
        return false;
      }
      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      return (
        a.name.toLowerCase().includes(q) ||
        a.key.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        impact.whatHappens.toLowerCase().includes(q)
      );
    });
    return { ...group, actions: matchingActions };
  }).filter((group) => group.actions.length > 0);

  // Compute Live Capability Assessment for this department
  const hasScopeAll = selectedPermissions.includes('scope.all');
  const hasScopeDept = selectedPermissions.includes('scope.department');
  const hasScopeTeam = selectedPermissions.includes('scope.team');
  const canClock = selectedPermissions.includes('attendance.clock');
  const canApplyLeave = selectedPermissions.includes('leave.apply');
  const canApproveTeamLeave = selectedPermissions.includes('leave.approve_team') || selectedPermissions.includes('subordinates.leave');
  const canApproveAllLeave = selectedPermissions.includes('leave.approve');
  const canConfigureLeave = selectedPermissions.includes('leave.configure');
  const canViewCompanySalary = selectedPermissions.includes('payroll.view_all');
  const canProcessPayroll = selectedPermissions.includes('payroll.process');
  const canViewConfidentialDocs = selectedPermissions.includes('employee_docs.view_confidential');
  const canBroadcastEmail = selectedPermissions.includes('email.broadcast');

  // Compliance Alerts
  const complianceWarnings: string[] = [];
  if (canConfigureLeave && canApproveAllLeave) {
    complianceWarnings.push('Dual Authority: This department has both "Leave Policy Configuration" and "Global Leave Approval". Best practice is to keep policy rules separate from day-to-day approvals.');
  }
  if (canApproveTeamLeave && !hasScopeTeam && !hasScopeDept && !hasScopeAll) {
    complianceWarnings.push('Scope Warning: Team leave approvals are enabled, but neither "View Direct Subordinates" (scope.team) nor a broader visibility scope is granted.');
  }
  if (canProcessPayroll && !canViewCompanySalary) {
    complianceWarnings.push('Workflow Warning: "Process Monthly Payroll" is enabled without "View Company Salary". Payroll administrators usually require both.');
  }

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
        description="Configure fine-grained action permissions for each department. Inspect what happens when each permission is enabled to choose safe, accurate authorization boundaries for all employees."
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
                      placeholder="Search permission or effect..."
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
                    Employee (Standard Staff)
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

              {/* ─── LIVE CAPABILITY & COMPLIANCE SUMMARY ─────────────────────────── */}
              <div className="bg-card border border-border rounded-2xl p-5 shadow-xs space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-border">
                  <div className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-indigo-500" />
                    <h3 className="font-extrabold text-xs text-foreground uppercase tracking-wide">
                      What {selectedDept.name} Members Can Do Right Now ({selectedPermissions.length} Active Permissions)
                    </h3>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleExpandAllImpacts}
                      className="h-7 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 gap-1 hover:bg-indigo-50 dark:hover:bg-indigo-950"
                    >
                      <Info className="h-3 w-3" />
                      {expandedActionKeys.length > 0 ? 'Collapse All Explanations' : 'Expand All "What Happens" Guides'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setShowCapabilitySummary((prev) => !prev)}
                      className="p-1 rounded-md text-muted-foreground hover:text-foreground"
                    >
                      {showCapabilitySummary ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {showCapabilitySummary && (
                  <div className="space-y-4 text-xs animate-in fade-in duration-150">
                    {/* Live Capability Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <Eye className="h-3 w-3 text-indigo-500" /> Visibility Scope
                        </span>
                        <p className="font-bold text-foreground truncate">
                          {hasScopeAll ? 'Company-Wide' : hasScopeDept ? 'Department' : hasScopeTeam ? 'Direct Reports' : 'Self Only'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <Clock className="h-3 w-3 text-emerald-500" /> Attendance
                        </span>
                        <p className="font-bold text-foreground">
                          {canClock ? '✅ Can Clock In/Out' : '❌ No Punch Access'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-blue-500" /> Leaves
                        </span>
                        <p className="font-bold text-foreground">
                          {canApplyLeave ? '✅ Can Apply' : '❌ Cannot Apply'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <UserCheck className="h-3 w-3 text-purple-500" /> Approvals
                        </span>
                        <p className="font-bold text-foreground">
                          {canApproveAllLeave ? '✅ All Company' : canApproveTeamLeave ? '✅ Team Only' : '❌ None'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <DollarSign className="h-3 w-3 text-amber-500" /> Salary / Payroll
                        </span>
                        <p className="font-bold text-foreground">
                          {canProcessPayroll ? '⚡ Can Run Payroll' : canViewCompanySalary ? '👀 View All Salaries' : '🔒 Own Payslip Only'}
                        </p>
                      </div>

                      <div className="p-2.5 rounded-xl border border-border/80 bg-muted/20 space-y-1">
                        <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                          <Lock className="h-3 w-3 text-rose-500" /> Confidential Dossiers
                        </span>
                        <p className="font-bold text-foreground">
                          {canViewConfidentialDocs ? '⚠️ High Security' : '🔒 Standard Only'}
                        </p>
                      </div>
                    </div>

                    {/* Separation of Duty Compliance Warnings */}
                    {complianceWarnings.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-200 font-bold text-xs">
                          <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Separation of Duties & Compliance Checks:</span>
                        </div>
                        {complianceWarnings.map((warn, i) => (
                          <p key={i} className="text-[11px] text-amber-700 dark:text-amber-300 pl-5">
                            • {warn}
                          </p>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ─── RISK LEVEL FILTER BAR ────────────────────────────────────────── */}
              <div className="flex flex-wrap items-center justify-between gap-3 bg-card border border-border p-3.5 rounded-xl">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-foreground">Filter by Risk / Impact:</span>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['ALL', 'Safe', 'Operational', 'Managerial', 'Sensitive', 'Admin & Policy'] as const).map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() => setRiskFilter(lvl)}
                        className={`text-[10px] px-2.5 py-1 rounded-lg font-semibold border transition-all cursor-pointer ${
                          riskFilter === lvl
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                            : 'bg-muted/40 border-border text-muted-foreground hover:text-foreground'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>

                <span className="text-[11px] text-muted-foreground">
                  Showing {filteredGroups.reduce((acc, g) => acc + g.actions.length, 0)} actions
                </span>
              </div>

              {/* ─── GRANULAR MODULE PERMISSION GROUPS ────────────────────────────── */}
              <div className="space-y-6">
                {filteredGroups.map((group) => {
                  const groupKeys = group.actions.map((a) => a.key);
                  const selectedCount = groupKeys.filter((k) => selectedPermissions.includes(k)).length;
                  const isAllSelected = selectedCount === groupKeys.length;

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
                          const impact = getPermissionImpact(action.key);
                          const isExpanded = expandedActionKeys.includes(action.key);

                          return (
                            <div
                              key={action.key}
                              className={`p-3.5 rounded-xl border transition-all flex flex-col justify-between ${
                                isGranted
                                  ? 'bg-indigo-50/40 dark:bg-indigo-950/20 border-indigo-300 dark:border-indigo-800/80 shadow-xs'
                                  : 'bg-card border-border hover:bg-muted/30 opacity-75'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div
                                  onClick={() => handleTogglePermission(action.key)}
                                  className="pt-0.5 shrink-0 cursor-pointer"
                                  title={isGranted ? 'Click to revoke' : 'Click to grant'}
                                >
                                  {isGranted ? (
                                    <CheckCircle2 className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                                  ) : (
                                    <Circle className="h-4 w-4 text-muted-foreground" />
                                  )}
                                </div>

                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center justify-between gap-2">
                                    <span
                                      onClick={() => handleTogglePermission(action.key)}
                                      className="font-bold text-xs text-foreground truncate cursor-pointer hover:underline"
                                    >
                                      {action.name}
                                    </span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getBadgeVariant(action.badge)}`}>
                                        {action.badge}
                                      </span>
                                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${getRiskBadgeVariant(impact.riskLevel)}`}>
                                        {impact.riskLevel}
                                      </span>
                                    </div>
                                  </div>
                                  <p className="text-[11px] text-muted-foreground leading-relaxed">{action.description}</p>
                                  <div className="flex items-center justify-between pt-1">
                                    <p className="text-[9px] text-muted-foreground font-mono">Key: {action.key}</p>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleActionExpand(action.key);
                                      }}
                                      className="text-[10px] font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                                    >
                                      <Info className="h-3 w-3" />
                                      <span>{isExpanded ? 'Hide Impact' : 'What Happens If Enabled?'}</span>
                                      {isExpanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Collapsible "What Happens When Enabled" Panel */}
                              {isExpanded && (
                                <div className="mt-3 pt-3 border-t border-border/80 space-y-2.5 text-xs bg-muted/50 p-3 rounded-lg animate-in fade-in duration-150">
                                  <div>
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                      <Zap className="h-3 w-3 text-amber-500" /> What Happens When Enabled:
                                    </span>
                                    <p className="text-[11px] font-medium text-foreground mt-0.5 leading-snug">
                                      {impact.whatHappens}
                                    </p>
                                  </div>

                                  <div>
                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                                      <Unlock className="h-3 w-3 text-emerald-500" /> Unlocked Features & UI:
                                    </span>
                                    <div className="flex flex-wrap gap-1 mt-1">
                                      {impact.unlockedFeatures.map((feat, idx) => (
                                        <span
                                          key={idx}
                                          className="text-[10px] px-2 py-0.5 rounded-md bg-background border border-border font-medium text-foreground"
                                        >
                                          {feat}
                                        </span>
                                      ))}
                                    </div>
                                  </div>

                                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-border/50 text-[10px]">
                                    <div>
                                      <span className="text-muted-foreground">Data Scope: </span>
                                      <strong className="text-foreground">{impact.scope}</strong>
                                    </div>
                                    <div>
                                      <span className="text-muted-foreground">Best For: </span>
                                      <strong className="text-indigo-600 dark:text-indigo-400">{impact.recommendedFor}</strong>
                                    </div>
                                  </div>
                                </div>
                              )}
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
