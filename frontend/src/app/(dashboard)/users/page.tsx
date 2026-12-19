'use client';

import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { UserService, SuperAdminUser } from '@/services/UserService';
import { TenantService, Tenant } from '@/services/TenantService';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, UserPlus, Shield, Lock, CheckCircle2, Ban, KeyRound } from 'lucide-react';

const SUPER_ADMIN_TAB_PERMISSIONS = [
  { key: 'tenant.view', label: 'Tenants (View)' },
  { key: 'tenant.create', label: 'Tenants (Create)' },
  { key: 'tenant.update', label: 'Tenants (Update)' },
  { key: 'role.manage', label: 'Roles & Permissions' },
  { key: 'user.manage', label: 'Users Management' },
  { key: 'license.manage', label: 'Licenses' },
  { key: 'audit.export', label: 'Audit Logs & Reports' },
  { key: 'monitoring.read', label: 'Monitoring' },
  { key: 'settings.update', label: 'Platform Settings, Backups & Security' },
];

const TENANT_TAB_PERMISSIONS = [
  { key: 'hr.manage', label: 'HR Operations Hub' },
  { key: 'employees.view_all', label: 'Employees Directory' },
  { key: 'employees.edit', label: 'Edit Employees' },
  { key: 'attendance.view_all', label: 'Attendance (All)' },
  { key: 'leave.view_all', label: 'Leave (All)' },
  { key: 'payroll.view_all', label: 'Payroll (View)' },
  { key: 'payroll.process', label: 'Payroll (Run)' },
  { key: 'legal.contracts', label: 'Legal Contracts' },
  { key: 'legal.manage', label: 'Legal Vault & Manage' },
  { key: 'documents.view', label: 'Documents (View)' },
  { key: 'settings.update', label: 'Company Settings' },
];

export default function SuperAdminUsersPage() {
  const currentUser = useUserStore((s) => s.user);
  const addToast = useNotificationStore((s) => s.addToast);

  const [activeTab, setActiveTab] = useState<'super_admins' | 'tenant_users'>('super_admins');
  const [superAdmins, setSuperAdmins] = useState<SuperAdminUser[]>([]);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState('');
  const [tenantUsers, setTenantUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Super Admin form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPerms, setNewPerms] = useState<string[]>(['monitoring.read', 'tenant.view']);

  // Permission editor modal
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editingMode, setEditingMode] = useState<'super_admin' | 'tenant'>('super_admin');
  const [editingPerms, setEditingPerms] = useState<string[]>([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [saList, tList] = await Promise.all([
        UserService.listSuperAdmins(),
        TenantService.getTenants(),
      ]);
      setSuperAdmins(saList);
      setTenants(tList);
      if (!selectedTenantId && tList.length > 0) {
        setSelectedTenantId(tList[0].id);
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', message: err?.message || 'Unable to load users.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (activeTab === 'tenant_users' && selectedTenantId) {
      UserService.listTenantUsers(selectedTenantId)
        .then(setTenantUsers)
        .catch(() => setTenantUsers([]));
    }
  }, [activeTab, selectedTenantId]);

  const handleCreateSuperAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      addToast({ type: 'error', title: 'Validation Error', message: 'Valid email and 6+ char password required.' });
      return;
    }
    try {
      await UserService.createSuperAdmin({
        email: email.trim(),
        password,
        customPermissions: newPerms,
      });
      setEmail('');
      setPassword('');
      addToast({ type: 'success', title: 'Super Admin Created', message: 'New Super Admin account provisioned.' });
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Create Failed', message: err?.message || 'Could not create user.' });
    }
  };

  const handleToggleStatus = async (u: SuperAdminUser) => {
    if (u.isRootSeed) return;
    try {
      await UserService.updateUserStatus(u.id, !u.isActive);
      addToast({
        type: 'success',
        title: u.isActive ? 'User Deactivated' : 'User Activated',
        message: `${u.email} is now ${u.isActive ? 'inactive' : 'active'}.`,
      });
      loadData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Update Failed', message: err?.message || 'Cannot update user status.' });
    }
  };

  const openPermissionEditor = (u: any, mode: 'super_admin' | 'tenant') => {
    setEditingUser(u);
    setEditingMode(mode);
    setEditingPerms(Array.isArray(u.customPermissions) ? u.customPermissions : []);
  };

  const handleSavePermissions = async () => {
    if (!editingUser) return;
    try {
      await UserService.updateUserPermissions(editingUser.id, editingPerms);
      addToast({ type: 'success', title: 'Permissions Updated', message: `Saved tab permissions for ${editingUser.email}.` });
      setEditingUser(null);
      loadData();
      if (activeTab === 'tenant_users' && selectedTenantId) {
        UserService.listTenantUsers(selectedTenantId).then(setTenantUsers).catch(() => {});
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err?.message || 'Failed to update permissions.' });
    }
  };

  const togglePermInList = (list: string[], setList: (v: string[]) => void, key: string) => {
    setList(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Users & Access Control"
        description="Manage Super Admin accounts, protect the root seed user, and configure tab/feature permissions."
      />

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Button
          variant={activeTab === 'super_admins' ? 'default' : 'outline'}
          onClick={() => setActiveTab('super_admins')}
          className="text-xs font-bold gap-1.5"
        >
          <Shield className="h-4 w-4" /> Super Admins ({superAdmins.length})
        </Button>
        <Button
          variant={activeTab === 'tenant_users' ? 'default' : 'outline'}
          onClick={() => setActiveTab('tenant_users')}
          className="text-xs font-bold gap-1.5"
        >
          <Users className="h-4 w-4" /> Tenant User Permissions
        </Button>
      </div>

      {activeTab === 'super_admins' && (
        <div className="space-y-6">
          {/* Create Super Admin */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold flex items-center gap-2">
                <UserPlus className="h-4 w-4 text-indigo-500" /> Create Super Admin Account
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleCreateSuperAdmin} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <Input
                    type="email"
                    placeholder="superadmin@rostryx.in"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                  <Input
                    type="password"
                    placeholder="Password (min 6 chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <Button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                    Create Super Admin
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUPER_ADMIN_TAB_PERMISSIONS.map((p) => (
                    <button
                      type="button"
                      key={p.key}
                      onClick={() => togglePermInList(newPerms, setNewPerms, p.key)}
                      className={`text-[11px] font-semibold px-2.5 py-1 rounded-lg border cursor-pointer ${
                        newPerms.includes(p.key)
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-muted/40 text-muted-foreground border-border'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </form>
            </CardContent>
          </Card>

          {/* Super Admin List */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-bold">Super Admin Accounts (Only Super Admins)</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {loading ? (
                <p className="text-xs text-muted-foreground">Loading Super Admins...</p>
              ) : (
                superAdmins.map((u) => (
                  <div
                    key={u.id}
                    className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{u.email}</span>
                        {u.isRootSeed && (
                          <Badge className="bg-amber-500/15 text-amber-500 border-amber-500/30 text-[10px] gap-1">
                            <Lock className="h-3 w-3" /> Main Seed (Protected)
                          </Badge>
                        )}
                        <Badge variant={u.isActive ? 'success' : 'destructive'} className="text-[10px]">
                          {u.isActive ? 'Active' : 'Deactivated'}
                        </Badge>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {u.isRootSeed
                          ? 'Full unrestricted access + Tenant Impersonation + All Super Admin Audit Logs'
                          : `Allowed Permissions: ${(u.customPermissions || []).join(', ') || 'Default Role'}`}
                      </p>
                    </div>
                    {!u.isRootSeed && (
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => openPermissionEditor(u, 'super_admin')}
                          className="text-xs font-bold gap-1"
                        >
                          <KeyRound className="h-3.5 w-3.5" /> Tab Permissions
                        </Button>
                        <Button
                          variant={u.isActive ? 'outline' : 'default'}
                          size="sm"
                          onClick={() => handleToggleStatus(u)}
                          className={`text-xs font-bold gap-1 ${u.isActive ? 'text-rose-500 border-rose-500/30' : ''}`}
                        >
                          {u.isActive ? <Ban className="h-3.5 w-3.5" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'tenant_users' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold">Configure Tenant User Permissions</CardTitle>
            <select
              value={selectedTenantId}
              onChange={(e) => setSelectedTenantId(e.target.value)}
              className="bg-background border border-border rounded-xl px-3 py-2 text-xs font-bold"
            >
              {tenants.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name} ({t.slug})
                </option>
              ))}
            </select>
          </CardHeader>
          <CardContent className="space-y-3">
            {tenantUsers.length === 0 ? (
              <p className="text-xs text-muted-foreground">No users found for this tenant.</p>
            ) : (
              tenantUsers.map((u) => (
                <div
                  key={u.id}
                  className="p-4 rounded-xl border border-border bg-muted/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-bold text-foreground">
                      {u.email}{' '}
                      <span className="text-xs font-normal text-muted-foreground">
                        ({u.userRoles?.map((ur: any) => ur.role?.name).join(', ') || 'Member'})
                      </span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Custom Tab Overrides: {(u.customPermissions || []).join(', ') || 'None (uses Role/Department)'}
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openPermissionEditor(u, 'tenant')}
                    className="text-xs font-bold gap-1"
                  >
                    <KeyRound className="h-3.5 w-3.5" /> Edit Permissions
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Permission Editor Modal */}
      {editingUser && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-card border border-border rounded-2xl p-6 max-w-lg w-full space-y-4 shadow-2xl">
            <h3 className="text-base font-bold text-foreground">
              Edit Allowed Tabs &amp; Permissions — {editingUser.email}
            </h3>
            <div className="flex flex-wrap gap-2">
              {(editingMode === 'super_admin' ? SUPER_ADMIN_TAB_PERMISSIONS : TENANT_TAB_PERMISSIONS).map((p) => (
                <button
                  type="button"
                  key={p.key}
                  onClick={() => togglePermInList(editingPerms, setEditingPerms, p.key)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-lg border cursor-pointer ${
                    editingPerms.includes(p.key)
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-muted/40 text-muted-foreground border-border'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingUser(null)} className="text-xs font-bold">
                Cancel
              </Button>
              <Button onClick={handleSavePermissions} className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold">
                Save Permissions
              </Button>
            </div>
          </div>
        </div>
      )}

      {!currentUser?.isRootSeed && (
        <p className="text-[11px] text-muted-foreground">
          Note: Only the primary root seed Super Admin can view all Super Admin audit logs and impersonate tenants.
        </p>
      )}
    </div>
  );
}
