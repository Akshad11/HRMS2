'use client';

import React, { useState, useMemo } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DataTable, ColumnDef } from '@/components/shared/DataTable';
import { Wizard } from '@/components/shared/Wizard';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { useTenants, useCreateTenantMutation, useUpdateTenantMutation, useDeleteTenantMutation, useCreateTenantAdminMutation } from '@/hooks/queries';
import { Tenant } from '@/services/TenantService';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Plus,
  Eye,
  UserMinus,
  ShieldCheck,
  Trash2,
  Globe,
  Building2,
  CheckCircle2,
  XCircle,
  Search,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useNotificationStore } from '@/stores/useNotificationStore';

function TenantsSkeleton() {
  return (
    <div className="space-y-8 animate-pulse">
      <div className="space-y-2 pb-6 border-b border-border">
        <div className="h-9 w-64 bg-muted rounded-lg" />
        <div className="h-4 w-80 bg-muted/60 rounded" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-24 bg-card border border-border rounded-2xl" />
        ))}
      </div>
      <div className="h-96 bg-card border border-border rounded-2xl" />
    </div>
  );
}

export default function TenantsPage() {
  const router = useRouter();
  const addToast = useNotificationStore((state) => state.addToast);

  const { data: tenants = [], isLoading } = useTenants();
  const createTenant = useCreateTenantMutation();
  const updateTenant = useUpdateTenantMutation();
  const deleteTenant = useDeleteTenantMutation();
  const createTenantAdmin = useCreateTenantAdminMutation();

  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [confirmAction, setConfirmAction] = useState<'suspend' | 'activate' | 'delete'>('suspend');

  // Form State for Create Tenant Wizard
  const [formName, setFormName] = useState('');
  const [formSlug, setFormSlug] = useState('');
  const [isSlugManuallyEdited, setIsSlugManuallyEdited] = useState(false);
  const [formEmail, setFormEmail] = useState('');
  const [formDomain, setFormDomain] = useState('');

  const handleNameChange = (name: string) => {
    setFormName(name);
    if (!isSlugManuallyEdited) {
      const generatedSlug = name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
      setFormSlug(generatedSlug);
    }
  };

  const handleSlugChange = (slug: string) => {
    setIsSlugManuallyEdited(true);
    setFormSlug(slug.toLowerCase().replace(/[^a-z0-9-]/g, ''));
  };

  const handleOpenWizard = () => {
    setFormName('');
    setFormSlug('');
    setFormEmail('');
    setFormDomain('');
    setIsSlugManuallyEdited(false);
    setIsWizardOpen(true);
  };

  const activeTenants = useMemo(() => tenants.filter((t) => t.isActive).length, [tenants]);
  const suspendedTenants = tenants.length - activeTenants;

  const handleOpenConfirm = (tenant: Tenant, action: 'suspend' | 'activate' | 'delete') => {
    setSelectedTenant(tenant);
    setConfirmAction(action);
    setIsConfirmOpen(true);
  };

  const handleConfirmAction = async () => {
    if (!selectedTenant) return;
    try {
      if (confirmAction === 'delete') {
        await deleteTenant.mutateAsync(selectedTenant.id);
        addToast({
          type: 'success',
          title: 'Workspace Deleted',
          message: `${selectedTenant.name} has been permanently removed from the platform.`,
        });
      } else {
        const nextActive = confirmAction !== 'suspend';
        await updateTenant.mutateAsync({
          id: selectedTenant.id,
          updates: { isActive: nextActive },
        });
        addToast({
          type: 'success',
          title: 'Workspace Status Updated',
          message: `${selectedTenant.name} has been successfully ${confirmAction === 'suspend' ? 'suspended' : 'activated'}.`,
        });
      }
      setIsConfirmOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Action Failed', message: err.message });
    }
  };

  const handleCreateTenant = async () => {
    const cleanName = formName.trim();
    const cleanSlug = formSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    const cleanEmail = formEmail.trim();

    if (!cleanName) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Workspace / Company name is required.',
      });
      return;
    }

    if (!cleanSlug) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Subdomain / slug is required.',
      });
      return;
    }

    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter a valid administrator email address.',
      });
      return;
    }

    try {
      const newTenant = await createTenant.mutateAsync({
        name: cleanName,
        slug: cleanSlug,
        domain: formDomain.trim() || `${cleanSlug}.hrms.com`,
        isActive: true,
      });

      if (cleanEmail && newTenant?.id) {
        try {
          await createTenantAdmin.mutateAsync({
            tenantId: newTenant.id,
            adminData: { email: cleanEmail },
          });
        } catch (adminErr: any) {
          console.warn('Tenant created, admin user auto-provision notice:', adminErr);
        }
      }

      addToast({
        type: 'success',
        title: 'Workspace Created',
        message: `${cleanName} has been provisioned successfully.${cleanEmail ? ` Admin invite provisioned for ${cleanEmail}.` : ''}`,
      });
      setIsWizardOpen(false);
      setFormName('');
      setFormSlug('');
      setFormEmail('');
      setFormDomain('');
      setIsSlugManuallyEdited(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Creation Failed', message: err.response?.data?.message || err.message });
    }
  };

  const columns: ColumnDef<Tenant>[] = [
    {
      key: 'name',
      header: 'Workspace',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Building2 className="h-4 w-4 text-primary" />
          </div>
          <div className="min-w-0">
            <p className="font-bold text-sm text-foreground truncate">{row.name}</p>
            <p className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5 font-mono">
              <Globe className="h-2.5 w-2.5" />
              {row.domain}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'slug',
      header: 'Identifier',
      cell: (row) => (
        <code className="text-[11px] font-mono bg-muted/60 border border-border px-2 py-0.5 rounded-md text-muted-foreground">
          {row.slug}
        </code>
      ),
    },
    {
      key: 'isActive',
      header: 'Status',
      sortable: true,
      cell: (row) => (
        <div className="flex items-center gap-2">
          {row.isActive ? (
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
          ) : (
            <XCircle className="h-3.5 w-3.5 text-red-400 shrink-0" />
          )}
          <Badge
            variant={row.isActive ? 'success' : 'secondary'}
            className="text-[11px] font-semibold"
          >
            {row.isActive ? 'Active' : 'Suspended'}
          </Badge>
        </div>
      ),
    },
    {
      key: 'storage',
      header: 'Storage',
      cell: (row) => (
        <div className="flex flex-col gap-1 w-28">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-muted-foreground">{row.storage || '0 GB'}</span>
            <span className="text-muted-foreground">45%</span>
          </div>
          <div className="h-1.5 w-full bg-muted rounded-full overflow-hidden">
            <div className="bg-primary h-full rounded-full transition-all" style={{ width: '45%' }} />
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted/60"
            onClick={() => router.push(`/tenants/${row.id}`)}
            title="View Details"
          >
            <Eye className="h-3.5 w-3.5" />
          </Button>
          {row.isActive ? (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-amber-600 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/20"
              onClick={() => handleOpenConfirm(row, 'suspend')}
              title="Suspend Tenant"
            >
              <UserMinus className="h-3.5 w-3.5" />
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/20"
              onClick={() => handleOpenConfirm(row, 'activate')}
              title="Activate Tenant"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-lg text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
            onClick={() => handleOpenConfirm(row, 'delete')}
            title="Delete Tenant"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) return <TenantsSkeleton />;

  return (
    <div className="space-y-8">
      <PageHeader
        title="Workspaces & Tenants"
        description="Provision customer nodes, manage routing rules, suspend subdomains, and monitor allocation limits."
        actions={
          <Button onClick={handleOpenWizard} className="font-semibold gap-2">
            <Plus className="h-4 w-4" />
            Provision Tenant
          </Button>
        }
      />

      {/* ─── Summary Stats ────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <Building2 className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-foreground">{tenants.length}</p>
            <p className="text-xs text-muted-foreground">Total Workspaces</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-foreground">{activeTenants}</p>
            <p className="text-xs text-muted-foreground">Active Tenants</p>
          </div>
        </div>
        <div className="bg-card border border-border rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div className="w-11 h-11 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0">
            <XCircle className="h-5 w-5 text-red-400" />
          </div>
          <div>
            <p className="text-2xl font-extrabold text-foreground">{suspendedTenants}</p>
            <p className="text-xs text-muted-foreground">Suspended</p>
          </div>
        </div>
      </div>

      {/* ─── Data Table ───────────────────────────────────────── */}
      <div className="bg-card border border-border rounded-2xl shadow-xs overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-6 py-4 border-b border-border">
          <div>
            <h3 className="text-sm font-bold text-foreground">All Workspaces</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {tenants.length} tenant{tenants.length !== 1 ? 's' : ''} registered on this platform.
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search workspaces..."
              className="pl-9 h-8 text-xs bg-background border-border"
            />
          </div>
        </div>

        <div className="p-4 sm:p-6">
          <DataTable
            data={tenants}
            columns={columns}
            searchKey="name"
            searchPlaceholder="Search company nodes..."
            pageSize={10}
            emptyStateTitle="No workspaces mapped"
            emptyStateDescription="Provision your first tenant workspace to get started."
          />
        </div>
      </div>

      {/* ─── Provision Wizard ─────────────────────────────────── */}
      <Wizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
        title="Provision Customer Workspace"
        onComplete={handleCreateTenant}
        steps={[
          {
            title: 'Organization info',
            isValid: Boolean(formName.trim() && formSlug.trim()),
            content: (
              <div className="space-y-5 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide">
                    Company Name <span className="text-red-500">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Stark Industries"
                    value={formName}
                    onChange={(e) => handleNameChange(e.target.value)}
                    required
                    className="text-sm bg-background border-border focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  {!formName.trim() && (
                    <p className="text-[10px] text-muted-foreground">
                      Enter the official company or tenant display name.
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="font-bold text-muted-foreground uppercase tracking-wide">
                      Subdomain / Slug <span className="text-red-500">*</span>
                    </label>
                    <span className="text-[10px] text-muted-foreground">
                      Lowercase alphanumeric & hyphens only
                    </span>
                  </div>
                  <div className="flex items-center gap-0 rounded-lg border border-border overflow-hidden focus-within:ring-2 focus-within:ring-primary">
                    <span className="px-3 py-2.5 text-xs bg-muted/60 text-muted-foreground border-r border-border shrink-0 font-mono">
                      https://
                    </span>
                    <Input
                      placeholder="stark"
                      value={formSlug}
                      onChange={(e) => handleSlugChange(e.target.value)}
                      required
                      className="border-0 ring-0 focus-visible:ring-0 rounded-none font-mono text-sm bg-background flex-1"
                    />
                    <span className="px-3 py-2.5 text-xs bg-muted/60 text-muted-foreground border-l border-border shrink-0 font-mono">
                      .hrms.com
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Workspace URL preview:{' '}
                    <span className="font-mono font-medium text-foreground">
                      https://{formSlug || 'workspace'}.hrms.com
                    </span>
                  </p>
                </div>
              </div>
            ),
          },
          {
            title: 'Administrator settings',
            isValid: !formEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim()),
            content: (
              <div className="space-y-5 text-xs">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide">
                    Support Admin Email <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <Input
                    type="email"
                    placeholder="admin@stark.com"
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                    className="text-sm bg-background border-border focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Optional: Provisions an initial administrator account for this tenant workspace. You can also add administrators later.
                  </p>
                  {formEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formEmail.trim()) && (
                    <p className="text-[11px] text-red-500 font-medium">
                      Please enter a valid email address (e.g. admin@company.com).
                    </p>
                  )}
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase tracking-wide">
                    Custom Domain <span className="text-muted-foreground font-normal">(optional)</span>
                  </label>
                  <Input
                    placeholder="e.g. stark.com"
                    value={formDomain}
                    onChange={(e) => setFormDomain(e.target.value)}
                    className="text-sm bg-background border-border focus-visible:ring-2 focus-visible:ring-primary"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    Leave blank to use the default subdomain routing.
                  </p>
                </div>
              </div>
            ),
          },
          {
            title: 'Review details',
            isValid: Boolean(formName.trim() && formSlug.trim()),
            content: (
              <div className="space-y-4 text-xs">
                <div className="p-4 bg-primary/5 border border-primary/20 rounded-xl space-y-4">
                  <h4 className="font-bold text-foreground text-sm">Workspace Summary</h4>
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                    {[
                      { label: 'Company Name', value: formName || '—', mono: false },
                      { label: 'Routing Endpoint', value: `${formSlug || '—'}.hrms.com`, mono: true },
                      { label: 'Admin Email', value: formEmail || 'None (can configure later)', mono: false },
                      { label: 'Custom Domain', value: formDomain || 'Standard Subdomain', mono: false },
                    ].map(({ label, value, mono }) => (
                      <div key={label} className="space-y-1">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">{label}</span>
                        <span className={`text-sm font-semibold text-foreground ${mono ? 'font-mono' : ''}`}>{value}</span>
                      </div>
                    ))}
                  </div>
                </div>
                <p className="text-[11px] text-muted-foreground text-center">
                  Clicking <strong>Create Workspace</strong> will provision and make it active immediately.
                </p>
              </div>
            ),
          },
        ]}
      />

      {/* ─── Confirmation Dialog ──────────────────────────────── */}
      <ConfirmationDialog
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        onConfirm={handleConfirmAction}
        title={
          confirmAction === 'delete'
            ? 'Delete Workspace'
            : confirmAction === 'suspend'
            ? 'Suspend Workspace'
            : 'Activate Workspace'
        }
        description={
          confirmAction === 'delete'
            ? `Are you absolutely sure you want to permanently delete "${selectedTenant?.name}"? All data, user records, and documents will be irreversibly purged.`
            : `Are you sure you want to ${confirmAction} "${selectedTenant?.name}"? ${
                confirmAction === 'suspend' ? 'All logins will be blocked immediately.' : 'Users will be able to log in again.'
              }`
        }
        confirmText={
          confirmAction === 'delete'
            ? 'Delete Permanently'
            : confirmAction === 'suspend'
            ? 'Suspend Workspace'
            : 'Activate Workspace'
        }
        type={confirmAction === 'delete' || confirmAction === 'suspend' ? 'danger' : 'default'}
      />
    </div>
  );
}
