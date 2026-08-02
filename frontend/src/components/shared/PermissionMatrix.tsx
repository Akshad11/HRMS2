'use client';

import React, { useState, useMemo } from 'react';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Search, Building2, Shield, Sliders, Activity, CheckCircle2, Circle, Users, Calendar, DollarSign, FileText, Settings } from 'lucide-react';

export interface PermissionDefinition {
  code: string;
  name: string;
  description: string;
}

export interface PermissionGroup {
  category: string;
  iconName: string;
  items: PermissionDefinition[];
}

export const permissionSchema: PermissionGroup[] = [
  // ── Super Admin Level Permissions (platform-wide, cross-tenant) ──────────
  {
    category: 'Tenants & Workspaces',
    iconName: 'Building2',
    items: [
      { code: 'tenant.view', name: 'View Tenants', description: '[Super Admin] View organization list, workspace parameters, and tenant configurations.' },
      { code: 'tenant.create', name: 'Provision Tenants', description: '[Super Admin] Provision new workspace nodes and set up routing endpoints.' },
      { code: 'tenant.update', name: 'Update Tenants', description: '[Super Admin] Modify tenant domain bindings, names, and active status.' },
      { code: 'tenant.delete', name: 'Delete Tenants', description: '[Super Admin] Permanently remove tenant nodes and associated data.' },
    ],
  },
  {
    category: 'Roles & Access Controls',
    iconName: 'Shield',
    items: [
      { code: 'role.manage', name: 'Manage Roles & Scopes', description: '[Super Admin] Define custom access roles, permissions mapping, and clone role templates.' },
    ],
  },
  {
    category: 'System & Platform Settings',
    iconName: 'Sliders',
    items: [
      { code: 'settings.update', name: 'System Settings & Security', description: '[Super Admin] Update platform branding, API keys, and trigger system backups.' },
      { code: 'license.manage', name: 'Manage Plans & Licenses', description: '[Super Admin] Configure custom plan limits, quotas, and licensing ceilings.' },
    ],
  },
  {
    category: 'Audit & Telemetry Monitoring',
    iconName: 'Activity',
    items: [
      { code: 'audit.export', name: 'Export Audit Logs', description: '[Super Admin] Access platform security log timelines and export audit activity.' },
      { code: 'monitoring.read', name: 'System Metrics & Health', description: '[Super Admin] Inspect CPU/RAM diagnostics, cluster health, and live telemetry.' },
    ],
  },

  // ── Tenant Admin Level Permissions (scoped to assigned tenant only) ──────
  {
    category: 'User Management (Tenant Scope)',
    iconName: 'Users',
    items: [
      { code: 'tenant.users.view', name: 'View Employees', description: '[Admin] View employee profiles, org chart, and directory within the assigned tenant.' },
      { code: 'tenant.users.create', name: 'Onboard Employees', description: '[Admin] Create new employee records and send onboarding invitations.' },
      { code: 'tenant.users.update', name: 'Edit Employees', description: '[Admin] Update employee details, roles, departments, and reporting lines.' },
      { code: 'tenant.users.delete', name: 'Offboard Employees', description: '[Admin] Deactivate and archive employee accounts within the tenant.' },
    ],
  },
  {
    category: 'Leave & Attendance (Tenant Scope)',
    iconName: 'Calendar',
    items: [
      { code: 'tenant.leave.view', name: 'View Leave Records', description: '[Admin] View leave applications, balances, and history for all tenant employees.' },
      { code: 'tenant.leave.approve', name: 'Approve / Reject Leave', description: '[Admin] Approve or reject leave requests within the assigned tenant.' },
      { code: 'tenant.leave.manage', name: 'Manage Leave Policies', description: '[Admin] Configure leave types, accrual rules, and holiday calendars.' },
      { code: 'tenant.attendance.view', name: 'View Attendance', description: '[Admin] View attendance logs, check-in/out records, and timesheet summaries.' },
      { code: 'tenant.attendance.manage', name: 'Manage Attendance', description: '[Admin] Edit attendance records, correct anomalies, and configure shift patterns.' },
    ],
  },
  {
    category: 'Payroll (Tenant Scope)',
    iconName: 'DollarSign',
    items: [
      { code: 'tenant.payroll.view', name: 'View Payroll', description: '[Admin] View payroll runs, salary slips, and compensation data for tenant employees.' },
      { code: 'tenant.payroll.run', name: 'Run Payroll', description: '[Admin] Initiate and process monthly payroll cycles within the tenant.' },
      { code: 'tenant.payroll.manage', name: 'Manage Payroll Settings', description: '[Admin] Configure salary structures, deductions, bonuses, and tax rules.' },
    ],
  },
  {
    category: 'Documents & Reports (Tenant Scope)',
    iconName: 'FileText',
    items: [
      { code: 'tenant.documents.view', name: 'View Documents', description: '[Admin] Access and download tenant-scoped documents and employee files.' },
      { code: 'tenant.documents.upload', name: 'Upload Documents', description: '[Admin] Upload company policies, contracts, and HR documents.' },
      { code: 'tenant.documents.delete', name: 'Delete Documents', description: '[Admin] Remove outdated or incorrect documents from the tenant vault.' },
      { code: 'tenant.reports.view', name: 'View Reports', description: '[Admin] Access HR analytics, headcount, and workforce reports for the tenant.' },
      { code: 'tenant.reports.export', name: 'Export Reports', description: '[Admin] Download and export reports in CSV/PDF format.' },
    ],
  },
  {
    category: 'Tenant Settings & Announcements (Tenant Scope)',
    iconName: 'Settings',
    items: [
      { code: 'tenant.settings.view', name: 'View Tenant Settings', description: '[Admin] View tenant-level configuration, branding, and integrations.' },
      { code: 'tenant.settings.update', name: 'Update Tenant Settings', description: '[Admin] Modify tenant configuration, logos, and module preferences.' },
      { code: 'tenant.announcements.manage', name: 'Manage Announcements', description: '[Admin] Create, edit, and publish company-wide announcements within the tenant.' },
    ],
  },
];

interface PermissionMatrixProps {
  selectedPermissions: string[];
  onChange: (updatedPermissions: string[]) => void;
  readOnly?: boolean;
}

export function PermissionMatrix({
  selectedPermissions = [],
  onChange,
  readOnly = false,
}: PermissionMatrixProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const allSystemCodes = useMemo(
    () => permissionSchema.flatMap((g) => g.items.map((i) => i.code)),
    []
  );

  const hasAllGlobal = useMemo(
    () => allSystemCodes.length > 0 && allSystemCodes.every((c) => selectedPermissions.includes(c)),
    [allSystemCodes, selectedPermissions]
  );

  const filteredSchema = useMemo(() => {
    if (!searchQuery.trim()) return permissionSchema;

    const query = searchQuery.toLowerCase();
    return permissionSchema
      .map((group) => {
        const matchingItems = group.items.filter(
          (item) =>
            item.name.toLowerCase().includes(query) ||
            item.description.toLowerCase().includes(query) ||
            item.code.toLowerCase().includes(query)
        );
        return { ...group, items: matchingItems };
      })
      .filter((group) => group.items.length > 0);
  }, [searchQuery]);

  const handleToggleItem = (code: string) => {
    if (readOnly) return;
    if (selectedPermissions.includes(code)) {
      onChange(selectedPermissions.filter((p) => p !== code));
    } else {
      onChange([...selectedPermissions, code]);
    }
  };

  const handleToggleGroup = (groupItems: PermissionDefinition[]) => {
    if (readOnly) return;
    const groupCodes = groupItems.map((i) => i.code);
    const hasAllInGroup = groupCodes.every((c) => selectedPermissions.includes(c));

    if (hasAllInGroup) {
      onChange(selectedPermissions.filter((p) => !groupCodes.includes(p)));
    } else {
      const toAdd = groupCodes.filter((c) => !selectedPermissions.includes(c));
      onChange([...selectedPermissions, ...toAdd]);
    }
  };

  const handleToggleAllGlobal = () => {
    if (readOnly) return;
    if (hasAllGlobal) {
      onChange([]);
    } else {
      onChange(allSystemCodes);
    }
  };

  const renderGroupIcon = (iconName: string) => {
    switch (iconName) {
      case 'Building2':   return <Building2  className="h-4 w-4 text-primary" />;
      case 'Shield':      return <Shield     className="h-4 w-4 text-emerald-500" />;
      case 'Sliders':     return <Sliders    className="h-4 w-4 text-blue-500" />;
      case 'Activity':    return <Activity   className="h-4 w-4 text-amber-500" />;
      case 'Users':       return <Users      className="h-4 w-4 text-violet-500" />;
      case 'Calendar':    return <Calendar   className="h-4 w-4 text-teal-500" />;
      case 'DollarSign':  return <DollarSign className="h-4 w-4 text-green-500" />;
      case 'FileText':    return <FileText   className="h-4 w-4 text-orange-500" />;
      case 'Settings':    return <Settings   className="h-4 w-4 text-slate-500" />;
      default:            return <Shield     className="h-4 w-4 text-primary" />;
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Global Quick Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-slate-50 dark:bg-slate-900/60 p-3 rounded-xl border border-border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search permissions by name, code, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-xs bg-card border-border h-9"
          />
        </div>

        {!readOnly && (
          <button
            type="button"
            onClick={handleToggleAllGlobal}
            className="text-xs font-bold px-3 py-1.5 rounded-lg border border-primary/30 text-primary hover:bg-primary/10 transition-colors flex items-center justify-center gap-1.5 select-none"
          >
            {hasAllGlobal ? (
              <>
                <Circle className="h-3.5 w-3.5" />
                Deselect All
              </>
            ) : (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Grant All Permissions
              </>
            )}
          </button>
        )}
      </div>

      {/* Grouped Permission Category Cards */}
      <div className="space-y-4">
        {filteredSchema.length > 0 ? (
          filteredSchema.map((group) => {
            const groupCodes = group.items.map((i) => i.code);
            const activeGroupCount = groupCodes.filter((c) => selectedPermissions.includes(c)).length;
            const hasAllInGroup = groupCodes.length > 0 && activeGroupCount === groupCodes.length;

            return (
              <div
                key={group.category}
                className="bg-card border border-border rounded-xl shadow-xs overflow-hidden transition-all duration-200"
              >
                {/* Category Header */}
                <div className="flex items-center justify-between px-4 py-3 bg-slate-100/60 dark:bg-slate-800/40 border-b border-border/80">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-card border border-border/60 shadow-2xs">
                      {renderGroupIcon(group.iconName)}
                    </div>
                    <span className="text-xs font-bold text-foreground uppercase tracking-wider">
                      {group.category}
                    </span>
                    <Badge variant={activeGroupCount > 0 ? 'default' : 'secondary'} className="text-[10px] ml-1">
                      {activeGroupCount} / {group.items.length} Enabled
                    </Badge>
                  </div>

                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => handleToggleGroup(group.items)}
                      className="text-[11px] font-bold text-muted-foreground hover:text-primary transition-colors select-none"
                    >
                      {hasAllInGroup ? 'Clear group' : 'Select all group'}
                    </button>
                  )}
                </div>

                {/* Category Items Grid */}
                <div className="p-3 grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {group.items.map((item) => {
                    const isChecked = selectedPermissions.includes(item.code);
                    return (
                      <div
                        key={item.code}
                        onClick={() => handleToggleItem(item.code)}
                        className={`p-3 rounded-lg border transition-all duration-150 cursor-pointer select-none flex items-start justify-between gap-3 ${
                          isChecked
                            ? 'bg-primary/5 dark:bg-primary/10 border-primary/40 shadow-2xs'
                            : 'bg-card border-border hover:border-slate-350 dark:hover:border-slate-700'
                        } ${readOnly ? 'cursor-default' : ''}`}
                      >
                        <div className="space-y-1 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-foreground">{item.name}</span>
                            <code className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-muted-foreground border border-border">
                              {item.code}
                            </code>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        {/* Interactive Toggle Switch */}
                        <div className="pt-0.5 shrink-0">
                          <div
                            className={`w-9 h-5 flex items-center rounded-full p-0.5 transition-colors duration-200 ${
                              isChecked ? 'bg-primary justify-end' : 'bg-slate-300 dark:bg-slate-700 justify-start'
                            }`}
                          >
                            <div className="w-4 h-4 rounded-full bg-white shadow-md transform transition-transform duration-200" />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center bg-card border border-border rounded-xl text-muted-foreground text-xs">
            No permissions matching "{searchQuery}" found.
          </div>
        )}
      </div>
    </div>
  );
}
