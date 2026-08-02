'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { PageHeader } from '@/components/shared/PageHeader';
import { Tabs } from '@/components/shared/Tabs';
import { MetricCard } from '@/components/shared/MetricCard';
import { DataTable, ColumnDef } from '@/components/shared/DataTable';
import { useTenant, useUpdateTenantMutation, useCreateTenantAdminMutation, useAuditLogs } from '@/hooks/queries';
import { Tenant } from '@/services/TenantService';
import { AuditLog } from '@/services/AuditService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useNotificationStore } from '@/stores/useNotificationStore';
import {
  Building2,
  Users,
  UserPlus,
  HardDrive,
  Activity,
  Calendar,
  Mail,
  ArrowLeft,
  ShieldCheck,
  Ban,
  Cpu,
  Lock,
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

interface TenantUser {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'Active' | 'Inactive';
}

export default function TenantDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const addToast = useNotificationStore((state) => state.addToast);
  
  const tenantId = params.id as string;
  const { data: tenant, isLoading: isTenantLoading } = useTenant(tenantId);
  const { data: auditLogs = [], isLoading: isLogsLoading } = useAuditLogs();
  const updateTenant = useUpdateTenantMutation();
  const createTenantAdmin = useCreateTenantAdminMutation();
  
  const [activeTab, setActiveTab] = useState('overview');
  const [tenantName, setTenantName] = useState('');
  const [tenantSlug, setTenantSlug] = useState('');
  const [customDomain, setCustomDomain] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Licensing & Capacity Quota State
  const [planTier, setPlanTier] = useState('Enterprise');
  const [maxUsersQuota, setMaxUsersQuota] = useState(100);
  const [maxStorageQuota, setMaxStorageQuota] = useState(50);
  const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
  const [isSavingPlan, setIsSavingPlan] = useState(false);

  // Create Admin User Modal State
  const [isAdminModalOpen, setIsAdminModalOpen] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [isCreatingAdmin, setIsCreatingAdmin] = useState(false);

  const handleCreateAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant || !adminEmail.trim()) return;

    setIsCreatingAdmin(true);
    try {
      await createTenantAdmin.mutateAsync({
        tenantId: tenant.id,
        adminData: {
          email: adminEmail.trim(),
          password: adminPassword.trim() || undefined,
        },
      });

      addToast({
        type: 'success',
        title: 'Admin Account Provisioned',
        message: `Admin user ${adminEmail} has been provisioned and assigned the Tenant Administrator role with full admin permissions!`,
      });

      setIsAdminModalOpen(false);
      setAdminEmail('');
      setAdminPassword('');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Provisioning Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsCreatingAdmin(false);
    }
  };

  useEffect(() => {
    if (tenant) {
      setTenantName(tenant.name || '');
      setTenantSlug(tenant.slug || '');
      setCustomDomain(tenant.domain || '');
      setPlanTier(tenant.plan || 'Enterprise');
      setMaxUsersQuota(tenant.maxUsers || 100);
      setMaxStorageQuota(tenant.maxStorageGb || 50);
    }
  }, [tenant]);

  const handleSavePlanQuotas = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;

    setIsSavingPlan(true);
    try {
      await updateTenant.mutateAsync({
        id: tenant.id,
        updates: {
          plan: planTier,
          maxUsers: Number(maxUsersQuota),
          maxStorageGb: Number(maxStorageQuota),
        },
      });
      addToast({
        type: 'success',
        title: 'Plan Quotas Updated',
        message: `Subscription plan set to ${planTier} (${maxUsersQuota} max users, ${maxStorageQuota} GB storage).`,
      });
      setIsPlanModalOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsSavingPlan(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!tenant) return;
    try {
      const nextActive = !tenant.isActive;
      await updateTenant.mutateAsync({ id: tenant.id, updates: { isActive: nextActive } });
      addToast({
        type: 'success',
        title: 'Status Updated',
        message: `${tenant.name} status was toggled successfully.`,
      });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err.message });
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tenant) return;
    
    setIsSaving(true);
    try {
      await updateTenant.mutateAsync({
        id: tenant.id,
        updates: {
          name: tenantName.trim(),
          slug: tenantSlug.trim(),
          domain: customDomain.trim() || undefined,
        },
      });
      addToast({ type: 'success', title: 'Settings Saved', message: 'Workspace modifications applied successfully.' });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsSaving(false);
    }
  };

  if (isTenantLoading || !tenant) {
    return (
      <div className="space-y-6">
        <div className="h-10 w-1/3 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-lg" />
      </div>
    );
  }

  // Filter logs for this specific tenant
  const tenantLogs = auditLogs.filter((log) => log.tenantId === tenant.id);

  const tabList = [
    { id: 'overview', label: 'Overview Metrics' },
    { id: 'users', label: 'User Directory' },
    { id: 'cloud', label: 'Cloud Storage' },
    { id: 'api', label: 'API Operations' },
    { id: 'audit', label: 'Audit Log Feed' },
    { id: 'settings', label: 'Isolation Settings' },
  ];

  const userColumns: ColumnDef<TenantUser>[] = [
    {
      key: 'name',
      header: 'Full Name',
      sortable: true,
      cell: (row) => <span className="font-bold text-slate-800 dark:text-slate-100">{row.name}</span>,
    },
    {
      key: 'email',
      header: 'Email Address',
      cell: (row) => (
        <span className="text-muted-foreground flex items-center gap-1">
          <Mail className="h-3.5 w-3.5" />
          {row.email}
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Access Role',
      cell: (row) => <span className="font-semibold">{row.role}</span>,
    },
    {
      key: 'status',
      header: 'Account Status',
      cell: (row) => <Badge variant={row.status === 'Active' ? 'success' : 'secondary'}>{row.status}</Badge>,
    },
  ];

  const auditColumns: ColumnDef<AuditLog>[] = [
    {
      key: 'createdAt',
      header: 'Timestamp',
      cell: (row) => (
        <span className="text-slate-400 font-mono text-[10px]">
          {new Date(row.createdAt).toLocaleString()}
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Action performed',
      cell: (row) => <code className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs">{row.action}</code>,
    },
    {
      key: 'resource',
      header: 'Resource',
      cell: (row) => <span className="text-slate-600 dark:text-slate-350">{row.resource}</span>,
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      cell: (row) => <span className="font-mono text-slate-400">{row.ipAddress || '127.0.0.1'}</span>,
    },
  ];

  const realUsers: TenantUser[] = (tenant.usersData || []).map((u) => ({
    id: u.id,
    name: u.email.split('@')[0],
    email: u.email,
    role: u.userRoles?.[0]?.role?.name || 'Administrator',
    status: u.isActive ? 'Active' : 'Inactive',
  }));

  // Build real 7-day request counts from tenant audit logs
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const logCountsByDay: Record<string, number> = { Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0 };
  tenantLogs.forEach((log) => {
    const dayName = weekdays[new Date(log.createdAt).getDay()];
    logCountsByDay[dayName] = (logCountsByDay[dayName] || 0) + 1;
  });
  const realApiUsage = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => ({
    day,
    requests: logCountsByDay[day] || 0,
  }));

  const estimatedStorageMb = (tenantLogs.length * 0.5 + realUsers.length * 1.5).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => router.push('/tenants')} className="text-xs">
          <ArrowLeft className="mr-1.5 h-3.5 w-3.5" />
          Back to list
        </Button>
      </div>

      <PageHeader
        title={tenant.name}
        description={`Tenant workspace ID: ${tenant.id}`}
        actions={
          <div className="flex items-center gap-2">
            <Button
              onClick={() => setIsAdminModalOpen(true)}
              className="font-bold bg-indigo-600 hover:bg-indigo-700 text-white flex items-center gap-1.5"
            >
              <UserPlus className="h-4 w-4" />
              Provision Admin User
            </Button>

            <Button
              variant={tenant.isActive ? 'outline' : 'default'}
              onClick={handleToggleStatus}
              className={`font-bold flex items-center gap-1.5 ${
                tenant.isActive
                  ? 'text-red-500 hover:text-red-650 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200'
                  : ''
              }`}
            >
              {tenant.isActive ? (
                <>
                  <Ban className="h-4 w-4" />
                  Suspend workspace
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Activate workspace
                </>
              )}
            </Button>
          </div>
        }
      />

      <Tabs tabs={tabList} activeTab={activeTab} onChange={setActiveTab} />

      {/* Tabs panels */}
      <div className="space-y-6">
        
        {/* OVERVIEW PANEL */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            
            {/* Licensing & Capacity Overview Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              
              {/* Licensing Plan Card */}
              <Card className="border-border bg-card shadow-xs">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      Subscription Plan
                    </CardTitle>
                    <Badge variant="default" className="text-[10px] bg-indigo-600 text-white">
                      {tenant.plan || 'Enterprise'}
                    </Badge>
                  </div>
                  <div className="mt-1 flex items-baseline justify-between">
                    <span className="text-2xl font-extrabold text-foreground">{tenant.plan || 'Enterprise'} Tier</span>
                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Active</span>
                  </div>
                </CardHeader>
                <CardContent className="pt-2 text-xs text-muted-foreground space-y-3">
                  <div className="flex justify-between border-t border-border pt-2">
                    <span>User Capacity:</span>
                    <span className="font-bold text-foreground">{tenant.maxUsers || 100} Max Users</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Storage Ceiling:</span>
                    <span className="font-bold text-foreground">{tenant.maxStorageGb || 50} GB Data</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full mt-2 text-xs font-bold"
                    onClick={() => setIsPlanModalOpen(true)}
                  >
                    Adjust Plan Quotas
                  </Button>
                </CardContent>
              </Card>

              {/* User Capacity Quota Card (Includes Admins + Employees) */}
              <MetricCard
                title="Total Users Quota (Admins + Employees)"
                value={`${realUsers.length} / ${tenant.maxUsers || 100} Users`}
                limitLabel={`(${((realUsers.length / (tenant.maxUsers || 100)) * 100).toFixed(1)}% Capacity)`}
                progress={Math.min(100, Math.round((realUsers.length / (tenant.maxUsers || 100)) * 100))}
              />

              {/* Storage & Data Usage Quota Card */}
              <MetricCard
                title="Storage & Data Usage"
                value={`${(parseFloat(estimatedStorageMb) / 1000).toFixed(2)} GB`}
                limitLabel={`/ ${tenant.maxStorageGb || 50} GB Capacity`}
                progress={Math.min(100, Math.round(((parseFloat(estimatedStorageMb) / 1000) / (tenant.maxStorageGb || 50)) * 100))}
              />
            </div>

            {/* User Capacity Breakdown Banner */}
            <Card className="border-border bg-card p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-foreground">
                  User Seat Allocation Breakdown
                </h4>
                <p className="text-xs text-muted-foreground">
                  All created accounts (Tenant Admins & Members) count towards the total subscription limit.
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                <Badge variant="secondary" className="bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-300 border-purple-200">
                  👑 {tenant.adminCount || 0} Admin Accounts
                </Badge>
                <Badge variant="secondary" className="bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-300 border-blue-200">
                  👥 {tenant.employeeCount || 0} Member Accounts
                </Badge>
                <Badge variant="outline" className="font-bold">
                  🟢 {(tenant.maxUsers || 100) - realUsers.length} Remaining Seats
                </Badge>
              </div>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <Card className="lg:col-span-2 border-border bg-card">
                <CardHeader>
                  <CardTitle className="text-sm font-bold uppercase tracking-wider">Tenant Profile Info</CardTitle>
                </CardHeader>
                <CardContent className="text-xs space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-muted-foreground block font-bold">Workspace Name</span>
                      <span className="text-foreground text-sm font-semibold">{tenant.name}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block font-bold">Subdomain Key</span>
                      <span className="text-foreground font-mono text-sm">{tenant.slug}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
                    <div>
                      <span className="text-muted-foreground block font-bold">Custom Domain</span>
                      <span className="text-foreground font-mono">{tenant.domain || 'Not configured'}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block font-bold">Licensing Tier</span>
                      <span className="text-foreground font-semibold">{tenant.plan || 'Enterprise'} Tier</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* USERS PANEL */}
        {activeTab === 'users' && (
          <Card className="border-border bg-card p-6">
            <DataTable
              data={realUsers}
              columns={userColumns}
              searchKey="name"
              searchPlaceholder="Search workspace members..."
              pageSize={5}
              emptyStateTitle="No workspace users found for this tenant"
            />
          </Card>
        )}

        {/* CLOUD STORAGE */}
        {activeTab === 'cloud' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-border bg-card p-6 flex flex-col gap-4">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider">Storage Capacity Quota</h3>
                <p className="text-xs text-muted-foreground">Aggregated storage bounds assigned to S3 partition bucket.</p>
              </div>
              <div className="space-y-4 text-xs mt-2">
                <div className="flex justify-between items-center">
                  <span>Quota size limit</span>
                  <span className="font-bold">50.00 GB</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Actual volume occupied</span>
                  <span className="font-bold text-primary">{estimatedStorageMb} MB</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Audit Logs records count</span>
                  <span className="font-bold">{tenantLogs.length} total</span>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* API OPERATIONS */}
        {activeTab === 'api' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="border-border bg-card p-6 flex flex-col justify-between">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Total Captured API Operations</span>
                <div className="mt-4">
                  <span className="text-3xl font-extrabold text-foreground">{tenantLogs.length}</span>
                  <p className="text-[10px] text-muted-foreground mt-1">/ 1,000,000 allocated</p>
                </div>
              </Card>
            </div>

            <Card className="border-border bg-card p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider mb-4">Traffic Activity (7 Days)</h3>
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={realApiUsage}>
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <YAxis stroke="#94a3b8" fontSize={10} tickLine={false} />
                    <Tooltip />
                    <Line type="monotone" dataKey="requests" stroke="var(--color-primary-dynamic, #4f46e5)" strokeWidth={2} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </Card>
          </div>
        )}

        {/* AUDIT TIMELINE */}
        {activeTab === 'audit' && (
          <Card className="border-border bg-card p-6">
            <DataTable
              data={tenantLogs}
              columns={auditColumns}
              searchKey="action"
              searchPlaceholder="Search audit timelines..."
              pageSize={10}
              emptyStateTitle="No logs captured for this workspace"
            />
          </Card>
        )}

        {/* ISOLATION SETTINGS */}
        {activeTab === 'settings' && (
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Tenant Settings & Isolation Parameters</CardTitle>
              <CardDescription>Update workspace metadata, subdomain key, domain binding, and routing properties.</CardDescription>
            </CardHeader>
            <form onSubmit={handleSaveSettings}>
              <CardContent className="space-y-4 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground uppercase">Workspace Name</label>
                    <Input
                      placeholder="System Tenant"
                      value={tenantName}
                      onChange={(e) => setTenantName(e.target.value)}
                      className="text-sm bg-card border-border"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground uppercase">Subdomain Key (Slug)</label>
                    <Input
                      placeholder="system-tenant"
                      value={tenantSlug}
                      onChange={(e) => setTenantSlug(e.target.value)}
                      className="text-sm bg-card border-border font-mono"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground uppercase">Domain Overrides</label>
                    <Input
                      placeholder="e.g. system.localhost"
                      value={customDomain}
                      onChange={(e) => setCustomDomain(e.target.value)}
                      className="text-sm bg-card border-border"
                    />
                  </div>
                </div>
              </CardContent>
              <CardContent className="border-t border-border pt-4 flex justify-end">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  {isSaving ? 'Saving changes...' : 'Save Tenant Details'}
                </Button>
              </CardContent>
            </form>
          </Card>
        )}

      </div>

      {/* Adjust Plan & Quotas Modal */}
      {isPlanModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsPlanModalOpen(false)} />
          <div className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-xl z-10 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs text-foreground">
            <div className="space-y-1">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
                Adjust Licensing Plan & Capacity Quotas
              </h3>
              <p className="text-xs text-muted-foreground">Modify maximum user seats (Admins + Members) and storage capacity for {tenant.name}.</p>
            </div>

            <form onSubmit={handleSavePlanQuotas} className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase">Subscription Plan Tier</label>
                <select
                  value={planTier}
                  onChange={(e) => setPlanTier(e.target.value)}
                  className="w-full text-sm bg-card border border-border rounded-lg p-2 text-foreground font-semibold"
                >
                  <option value="Starter">Starter Plan (50 Users • 20 GB Storage)</option>
                  <option value="Professional">Professional Plan (100 Users • 50 GB Storage)</option>
                  <option value="Enterprise">Enterprise Plan (500 Users • 200 GB Storage)</option>
                  <option value="Custom">Custom Plan (Tailored Quotas)</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase">Max Users (Admins + Members)</label>
                  <Input
                    type="number"
                    value={maxUsersQuota}
                    onChange={(e) => setMaxUsersQuota(Number(e.target.value))}
                    min={realUsers.length}
                    required
                    className="text-sm bg-card border-border font-mono"
                  />
                  <span className="text-[10px] text-muted-foreground">Currently created: {realUsers.length} users</span>
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase">Max Storage (GB)</label>
                  <Input
                    type="number"
                    value={maxStorageQuota}
                    onChange={(e) => setMaxStorageQuota(Number(e.target.value))}
                    min={1}
                    required
                    className="text-sm bg-card border-border font-mono"
                  />
                  <span className="text-[10px] text-muted-foreground">Currently used: {(parseFloat(estimatedStorageMb) / 1000).toFixed(2)} GB</span>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsPlanModalOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={isSavingPlan} className="font-bold">
                  {isSavingPlan ? 'Saving...' : 'Apply Plan Quotas'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Provision Tenant Admin User Modal */}
      {isAdminModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsAdminModalOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-xl z-10 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs text-foreground">
            <div className="space-y-1">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <UserPlus className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                Provision Admin User for {tenant.name}
              </h3>
              <p className="text-xs text-muted-foreground">
                Provision a new administrator account. The user will automatically inherit all capabilities assigned to the Tenant Administrator role.
              </p>
            </div>

            <form onSubmit={handleCreateAdminSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase">Admin Email Address</label>
                <Input
                  type="email"
                  placeholder="admin@tenantdomain.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  required
                  className="text-sm bg-card border-border"
                />
              </div>

              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase">Password (Optional)</label>
                <Input
                  type="password"
                  placeholder="Leave empty for default Admin@123"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  className="text-sm bg-card border-border font-mono"
                />
                <span className="text-[10px] text-muted-foreground">Default temporary password if empty: <code>Admin@123</code></span>
              </div>

              <div className="p-3 rounded-lg bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900/40 text-indigo-800 dark:text-indigo-300 space-y-1 text-xs">
                <div className="font-bold flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  Role & Permissions Inheritance
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  This user will be assigned the <strong>Tenant Administrator</strong> (<code>admin</code>) role and will instantly gain all configured admin permissions.
                </p>
              </div>

              <div className="flex justify-end gap-3 pt-2 border-t border-border">
                <Button type="button" variant="outline" size="sm" onClick={() => setIsAdminModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isCreatingAdmin || !adminEmail.trim() || realUsers.length >= (tenant.maxUsers || 100)}
                  className="font-bold bg-indigo-600 hover:bg-indigo-700 text-white"
                >
                  {isCreatingAdmin ? 'Provisioning...' : 'Provision Admin'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
