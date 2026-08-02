'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DrawerForm } from '@/components/shared/DrawerForm';
import { PermissionMatrix } from '@/components/shared/PermissionMatrix';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import {
  useRoles,
  useCreateRoleMutation,
  useUpdateRoleMutation,
  useDeleteRoleMutation,
  useCloneRoleMutation,
} from '@/hooks/queries';
import { Role } from '@/services/RoleService';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Plus,
  Shield,
  Copy,
  Trash2,
  Save,
  RotateCcw,
  AlertTriangle,
  Search,
  ShieldCheck,
  Key,
  Lock,
  ChevronRight,
} from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

// ─── Loading Skeleton ────────────────────────────────────────────────────────

function RolesSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2 pb-6 border-b border-border">
        <div className="h-9 w-64 bg-muted rounded-lg" />
        <div className="h-4 w-96 bg-muted/60 rounded" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-24 bg-card border border-border rounded-2xl" />
          ))}
        </div>
        <div className="lg:col-span-8 h-[600px] bg-card border border-border rounded-2xl" />
      </div>
    </div>
  );
}

// ─── Role Type Badge ─────────────────────────────────────────────────────────

function RoleTypeBadge({ code }: { code: string }) {
  if (code === 'super_admin')
    return (
      <Badge className="text-[10px] bg-violet-100 dark:bg-violet-950/50 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800 font-bold shrink-0">
        Super Admin
      </Badge>
    );
  if (code === 'admin')
    return (
      <Badge className="text-[10px] bg-blue-100 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800 font-bold shrink-0">
        Admin
      </Badge>
    );
  return (
    <Badge variant="secondary" className="text-[10px] font-medium shrink-0">
      Custom
    </Badge>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function RolesPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const { data: roles = [], isLoading } = useRoles();
  const createRole = useCreateRoleMutation();
  const updateRole = useUpdateRoleMutation();
  const deleteRole = useDeleteRoleMutation();
  const cloneRole = useCloneRoleMutation();

  // Selection & Live Permission Editing State
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);
  const [currentPermissions, setCurrentPermissions] = useState<string[]>([]);
  const [roleSearchQuery, setRoleSearchQuery] = useState('');
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);

  // Modals / Dialogs State
  const [isConfirmSaveOpen, setIsConfirmSaveOpen] = useState(false);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isCloneOpen, setIsCloneOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const [cloningRole, setCloningRole] = useState<Role | null>(null);
  const [deletingRole, setDeletingRole] = useState<Role | null>(null);

  // Form State for Create Custom Role
  const [createName, setCreateName] = useState('');
  const [createCode, setCreateCode] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createPermissions, setCreatePermissions] = useState<string[]>([]);
  const [isCreating, setIsCreating] = useState(false);

  // Form State for Clone Role
  const [cloneName, setCloneName] = useState('');
  const [cloneCode, setCloneCode] = useState('');

  // Auto-select first role when list loads
  useEffect(() => {
    if (roles.length > 0 && !selectedRoleId) {
      setSelectedRoleId(roles[0].id);
    }
  }, [roles, selectedRoleId]);

  const selectedRole = useMemo(
    () => roles.find((r) => r.id === selectedRoleId) || roles[0] || null,
    [roles, selectedRoleId]
  );

  // Sync permissions when selected role changes
  useEffect(() => {
    if (selectedRole) {
      setCurrentPermissions(selectedRole.permissions || []);
    }
  }, [selectedRole?.id]);

  const hasUnsavedChanges = useMemo(() => {
    if (!selectedRole) return false;
    const initial = [...(selectedRole.permissions || [])].sort();
    const current = [...currentPermissions].sort();
    return JSON.stringify(initial) !== JSON.stringify(current);
  }, [selectedRole, currentPermissions]);

  const filteredRoles = useMemo(() => {
    if (!roleSearchQuery.trim()) return roles;
    const q = roleSearchQuery.toLowerCase();
    return roles.filter(
      (r) =>
        r.name.toLowerCase().includes(q) ||
        r.code.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
    );
  }, [roles, roleSearchQuery]);

  const handleResetPermissions = () => {
    if (selectedRole) {
      setCurrentPermissions(selectedRole.permissions || []);
      addToast({ type: 'info', title: 'Changes Reset', message: `Permissions for ${selectedRole.name} reverted.` });
    }
  };

  const handleConfirmSavePermissions = async () => {
    if (!selectedRole) return;
    setIsSavingPermissions(true);
    try {
      await updateRole.mutateAsync({ id: selectedRole.id, updates: { permissions: currentPermissions } });
      addToast({
        type: 'success',
        title: 'Permissions Saved',
        message: `Updated ${currentPermissions.length} permissions for ${selectedRole.name}.`,
      });
      setIsConfirmSaveOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const handleCreateRoleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createName || !createCode) return;
    setIsCreating(true);
    try {
      const newRole = await createRole.mutateAsync({
        name: createName,
        code: createCode.toLowerCase().replace(/\s+/g, '_'),
        description: createDescription,
        tenantId: localStorage.getItem('aegis-selected-tenant-id') || '',
        permissions: createPermissions,
      });
      addToast({ type: 'success', title: 'Role Created', message: `${createName} has been initialized.` });
      setIsCreateOpen(false);
      setCreateName('');
      setCreateCode('');
      setCreateDescription('');
      setCreatePermissions([]);
      if (newRole?.id) setSelectedRoleId(newRole.id);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Creation Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsCreating(false);
    }
  };

  const handleOpenClone = (e: React.MouseEvent, role: Role) => {
    e.stopPropagation();
    setCloningRole(role);
    setCloneName(`${role.name} Copy`);
    setCloneCode(`${role.code}_copy`);
    setIsCloneOpen(true);
  };

  const handleCloneRoleSubmit = async () => {
    if (!cloningRole || !cloneName || !cloneCode) return;
    try {
      const cloned = await cloneRole.mutateAsync({
        id: cloningRole.id,
        name: cloneName,
        code: cloneCode.toLowerCase().replace(/\s+/g, '_'),
        tenantId: cloningRole.tenantId,
      });
      addToast({ type: 'success', title: 'Role Duplicated', message: `${cloningRole.name} duplicated as ${cloneName}.` });
      setIsCloneOpen(false);
      if (cloned?.id) setSelectedRoleId(cloned.id);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Duplication Failed', message: err.message });
    }
  };

  const handleOpenDelete = (e: React.MouseEvent, role: Role) => {
    e.stopPropagation();
    setDeletingRole(role);
    setIsDeleteOpen(true);
  };

  const handleDeleteRoleConfirm = async () => {
    if (!deletingRole) return;
    try {
      await deleteRole.mutateAsync(deletingRole.id);
      addToast({ type: 'success', title: 'Role Deleted', message: `${deletingRole.name} has been deleted.` });
      setIsDeleteOpen(false);
      if (selectedRoleId === deletingRole.id) {
        const remaining = roles.filter((r) => r.id !== deletingRole.id);
        setSelectedRoleId(remaining[0]?.id || null);
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Delete Failed', message: err.message });
    }
  };

  if (isLoading) return <RolesSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Roles & Permissions"
        description="Configure access control definitions, select roles to edit permissions directly, and enforce security boundaries."
        actions={
          <Button onClick={() => setIsCreateOpen(true)} className="font-semibold gap-2">
            <Plus className="h-4 w-4" />
            Create Custom Role
          </Button>
        }
      />

      {/* ─── Master-Detail Layout ───────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">

        {/* LEFT: Role List ───────────────────────────────────────── */}
        <div className="lg:col-span-4 flex flex-col gap-4">
          {/* Summary banner */}
          <div className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                <ShieldCheck className="h-4 w-4 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold text-foreground">{roles.length} Roles</p>
                <p className="text-[10px] text-muted-foreground">Platform access controls</p>
              </div>
            </div>
            <Key className="h-5 w-5 text-muted-foreground/40" />
          </div>

          {/* Role cards list */}
          <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
            {/* Search header */}
            <div className="p-3 border-b border-border">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder="Filter roles..."
                  value={roleSearchQuery}
                  onChange={(e) => setRoleSearchQuery(e.target.value)}
                  className="pl-9 h-8 text-xs bg-background border-border"
                />
              </div>
            </div>

            {/* Role list */}
            <div className="max-h-[calc(100vh-340px)] overflow-y-auto divide-y divide-border">
              {filteredRoles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 gap-3 text-center px-4">
                  <Shield className="h-8 w-8 text-muted-foreground/30" />
                  <p className="text-xs text-muted-foreground">No roles match your search.</p>
                </div>
              ) : (
                filteredRoles.map((role) => {
                  const isSelected = selectedRoleId === role.id;
                  const permCount = (role.permissions || []).includes('all')
                    ? 'Full Access'
                    : `${(role.permissions || []).length} perms`;

                  return (
                    <div
                      key={role.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (hasUnsavedChanges) {
                          if (!confirm('You have unsaved permission changes. Switch role without saving?')) return;
                        }
                        setSelectedRoleId(role.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          if (hasUnsavedChanges) {
                            if (!confirm('You have unsaved permission changes. Switch role without saving?')) return;
                          }
                          setSelectedRoleId(role.id);
                        }
                      }}
                      className={`w-full text-left p-4 transition-all duration-100 group relative cursor-pointer
                        ${isSelected
                          ? 'bg-primary/8 dark:bg-primary/12'
                          : 'hover:bg-muted/40'
                        }`}
                    >
                      {/* Active indicator */}
                      {isSelected && (
                        <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-primary rounded-r-full" />
                      )}

                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0
                            ${isSelected ? 'bg-primary/15 text-primary' : 'bg-muted/60 text-muted-foreground'}`}
                          >
                            <Shield className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground truncate">{role.name}</p>
                            <p className="text-[10px] font-mono text-muted-foreground truncate">{role.code}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <RoleTypeBadge code={role.code} />
                          <ChevronRight className={`h-3.5 w-3.5 transition-colors shrink-0
                            ${isSelected ? 'text-primary' : 'text-muted-foreground/40 group-hover:text-muted-foreground'}`}
                          />
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center justify-between pl-9">
                        <span className="text-[10px] text-muted-foreground line-clamp-1">
                          {role.description || 'Custom security role.'}
                        </span>
                        <div className="flex items-center gap-1 shrink-0 ml-2">
                          <span className="text-[10px] font-semibold text-muted-foreground">{permCount}</span>
                          <button
                            type="button"
                            onClick={(e) => handleOpenClone(e, role)}
                            className="p-1 rounded-md hover:bg-muted/80 text-muted-foreground hover:text-foreground transition-colors"
                            title="Duplicate Role"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          {role.code !== 'super_admin' && role.code !== 'admin' && (
                            <button
                              type="button"
                              onClick={(e) => handleOpenDelete(e, role)}
                              className="p-1 rounded-md hover:bg-red-100 dark:hover:bg-red-950/40 text-red-400 hover:text-red-600 transition-colors"
                              title="Delete Role"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* RIGHT: Permission Editor ─────────────────────────────── */}
        <div className="lg:col-span-8">
          {selectedRole ? (
            <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
              {/* Role Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 sm:p-6 border-b border-border">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
                    <Lock className="h-4 w-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-base font-extrabold text-foreground">{selectedRole.name}</h2>
                      <code className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-muted/60 border border-border text-muted-foreground">
                        {selectedRole.code}
                      </code>
                      <RoleTypeBadge code={selectedRole.code} />
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {selectedRole.description || 'Configured access scope for this role.'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {hasUnsavedChanges && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleResetPermissions}
                      className="text-xs font-semibold h-8"
                    >
                      <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                      Discard
                    </Button>
                  )}
                  <Button
                    size="sm"
                    disabled={!hasUnsavedChanges || isSavingPermissions}
                    onClick={() => setIsConfirmSaveOpen(true)}
                    className={`h-8 font-bold transition-all duration-200 ${
                      hasUnsavedChanges ? 'shadow-md ring-2 ring-primary/30' : 'opacity-60'
                    }`}
                  >
                    <Save className="mr-1.5 h-3.5 w-3.5" />
                    {hasUnsavedChanges ? 'Save Changes' : 'No Changes'}
                  </Button>
                </div>
              </div>

              {/* Unsaved Banner */}
              {hasUnsavedChanges && (
                <div className="flex items-center justify-between px-5 sm:px-6 py-3 bg-amber-50 dark:bg-amber-950/20 border-b border-amber-200 dark:border-amber-900/40">
                  <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                    <span className="text-xs font-medium">
                      Unsaved changes for <strong>{selectedRole.name}</strong>. Click &quot;Save Changes&quot; to apply.
                    </span>
                  </div>
                  <button
                    onClick={() => setIsConfirmSaveOpen(true)}
                    className="text-xs font-bold text-amber-700 dark:text-amber-400 hover:underline shrink-0 ml-2"
                  >
                    Save now →
                  </button>
                </div>
              )}

              {/* Permission Matrix header */}
              <div className="flex items-center justify-between px-5 sm:px-6 py-4 border-b border-border">
                <div>
                  <h3 className="text-sm font-bold text-foreground">Permission Matrix</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Toggle capabilities to control what this role can access.
                  </p>
                </div>
                <Badge variant="outline" className="text-xs font-mono">
                  {currentPermissions.length} active
                </Badge>
              </div>

              {/* Super admin lock state */}
              {selectedRole.code === 'super_admin' && (
                <div className="mx-5 sm:mx-6 mt-4 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-800/50">
                  <Lock className="h-4 w-4 text-violet-500 shrink-0" />
                  <p className="text-xs text-violet-700 dark:text-violet-300">
                    <strong>Super Admin</strong> has full system access and permissions cannot be modified.
                  </p>
                </div>
              )}

              {/* Permission Matrix */}
              <div className="p-5 sm:p-6">
                <PermissionMatrix
                  selectedPermissions={currentPermissions}
                  onChange={setCurrentPermissions}
                  readOnly={selectedRole.code === 'super_admin'}
                />
              </div>

              {/* Footer save bar */}
              {hasUnsavedChanges && (
                <div className="px-5 sm:px-6 py-4 border-t border-border flex items-center justify-between bg-muted/20">
                  <span className="text-xs text-muted-foreground">
                    Click save to persist permission changes to the database.
                  </span>
                  <div className="flex items-center gap-3">
                    <Button variant="outline" size="sm" onClick={handleResetPermissions} className="h-8 text-xs">
                      Discard
                    </Button>
                    <Button
                      size="sm"
                      className="h-8 font-bold shadow-md ring-2 ring-primary/25"
                      onClick={() => setIsConfirmSaveOpen(true)}
                    >
                      <Save className="mr-1.5 h-3.5 w-3.5" />
                      Save Changes
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-card border border-border rounded-2xl p-16 flex flex-col items-center justify-center gap-4 text-center shadow-xs">
              <div className="w-16 h-16 rounded-2xl bg-muted/60 flex items-center justify-center">
                <Shield className="h-7 w-7 text-muted-foreground/40" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-foreground">No Role Selected</h3>
                <p className="text-xs text-muted-foreground max-w-xs">
                  Select a role from the list to view and modify its permission matrix.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ─── Confirmation: Save Permissions ───────────────────────── */}
      <ConfirmationDialog
        isOpen={isConfirmSaveOpen}
        onClose={() => setIsConfirmSaveOpen(false)}
        onConfirm={handleConfirmSavePermissions}
        title={`Save Permissions — ${selectedRole?.name}`}
        description={`Are you sure you want to update permissions for "${selectedRole?.name}"? All users assigned to this role will immediately receive the updated permissions.`}
        confirmText="Confirm & Save"
        type="default"
      />

      {/* ─── Drawer: Create Custom Role ───────────────────────────── */}
      <DrawerForm
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create Custom Role"
        description="Initialize a new custom access role with specific permission scopes."
      >
        <form onSubmit={handleCreateRoleSubmit} className="space-y-6 text-xs h-full flex flex-col justify-between">
          <div className="space-y-5 flex-1 overflow-y-auto pr-1">
            <div className="space-y-1.5">
              <label className="font-bold text-muted-foreground uppercase tracking-wide">
                Role Name <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="e.g. Compliance Manager"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                required
                className="text-sm bg-background border-border focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-muted-foreground uppercase tracking-wide">
                Role Code <span className="text-red-500">*</span>
              </label>
              <Input
                placeholder="e.g. compliance_manager"
                value={createCode}
                onChange={(e) => setCreateCode(e.target.value)}
                required
                className="text-sm bg-background border-border font-mono focus-visible:ring-2 focus-visible:ring-primary"
              />
              <p className="text-[10px] text-muted-foreground">
                Unique machine identifier. Lowercase with underscores.
              </p>
            </div>

            <div className="space-y-1.5">
              <label className="font-bold text-muted-foreground uppercase tracking-wide">Description</label>
              <Input
                placeholder="Brief description of role responsibilities..."
                value={createDescription}
                onChange={(e) => setCreateDescription(e.target.value)}
                className="text-sm bg-background border-border focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <div className="border-t border-border pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <label className="font-bold text-muted-foreground uppercase tracking-wide">Initial Permissions</label>
                <Badge variant="outline" className="text-[10px] font-mono">{createPermissions.length} selected</Badge>
              </div>
              <PermissionMatrix selectedPermissions={createPermissions} onChange={setCreatePermissions} />
            </div>
          </div>

          <div className="border-t border-border pt-4 flex gap-3 shrink-0">
            <Button type="button" variant="outline" className="flex-1 h-9" onClick={() => setIsCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isCreating} className="flex-1 h-9 font-bold">
              {isCreating ? 'Creating...' : 'Create Role'}
            </Button>
          </div>
        </form>
      </DrawerForm>

      {/* ─── Modal: Duplicate Role ────────────────────────────────── */}
      {isCloneOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setIsCloneOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl z-10 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            {/* Modal header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b border-border">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Copy className="h-4 w-4 text-primary" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Duplicate Role</h3>
                <p className="text-xs text-muted-foreground">Clone permissions of &ldquo;{cloningRole?.name}&rdquo;.</p>
              </div>
            </div>

            {/* Modal body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide">New Role Name</label>
                <Input
                  value={cloneName}
                  onChange={(e) => setCloneName(e.target.value)}
                  required
                  className="text-sm bg-background border-border"
                />
              </div>
              <div className="space-y-1.5">
                <label className="font-bold text-muted-foreground uppercase tracking-wide">New Role Code</label>
                <Input
                  value={cloneCode}
                  onChange={(e) => setCloneCode(e.target.value)}
                  required
                  className="text-sm bg-background border-border font-mono"
                />
              </div>
            </div>

            {/* Modal footer */}
            <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
              <Button variant="outline" size="sm" onClick={() => setIsCloneOpen(false)} className="h-8">
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleCloneRoleSubmit}
                disabled={!cloneName || !cloneCode}
                className="h-8 font-bold"
              >
                Duplicate Role
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ─── Confirmation: Delete Role ────────────────────────────── */}
      <ConfirmationDialog
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteRoleConfirm}
        title="Delete Role"
        description={`Are you sure you want to permanently delete "${deletingRole?.name}"? Users assigned to this role will lose these permissions immediately.`}
        confirmText="Delete Role"
        type="danger"
      />
    </div>
  );
}
