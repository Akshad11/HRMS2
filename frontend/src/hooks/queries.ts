import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { TenantService } from '@/services/TenantService';
import { RoleService } from '@/services/RoleService';
import { PermissionService } from '@/services/PermissionService';
import { LicenseService } from '@/services/LicenseService';
import { AuditService } from '@/services/AuditService';
import { BackupService } from '@/services/BackupService';
import { ApiKeyService } from '@/services/ApiKeyService';
import { SettingsService } from '@/services/SettingsService';

// 1. Tenants Queries
export function useTenants() {
  return useQuery({
    queryKey: ['tenants'],
    queryFn: TenantService.getTenants,
  });
}

export function useTenant(id: string) {
  return useQuery({
    queryKey: ['tenant', id],
    queryFn: () => TenantService.getTenant(id),
    enabled: !!id,
  });
}

export function useCreateTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: TenantService.createTenant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}

export function useUpdateTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) => TenantService.updateTenant(id, updates),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant', variables.id] });
    },
  });
}

export function useDeleteTenantMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: TenantService.deleteTenant,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
    },
  });
}

export function useCreateTenantAdminMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tenantId, adminData }: { tenantId: string; adminData: { email: string; password?: string } }) =>
      TenantService.createTenantAdmin(tenantId, adminData),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant', variables.tenantId] });
    },
  });
}

export function useResetTenantAdminPasswordMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      tenantId,
      data,
    }: {
      tenantId: string;
      data: { userId?: string; email?: string; password?: string };
    }) => TenantService.resetTenantAdminPassword(tenantId, data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tenants'] });
      queryClient.invalidateQueries({ queryKey: ['tenant', variables.tenantId] });
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
  });
}

// 2. Roles Queries
export function useRoles() {
  return useQuery({
    queryKey: ['roles'],
    queryFn: RoleService.getRoles,
  });
}

export function useCreateRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: RoleService.createRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useUpdateRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) => RoleService.updateRole(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useDeleteRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: RoleService.deleteRole,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

export function useCloneRoleMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, name, code, tenantId }: { id: string; name: string; code: string; tenantId: string }) =>
      RoleService.cloneRole(id, name, code, tenantId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['roles'] });
    },
  });
}

// 3. Permissions Queries
export function usePermissions() {
  return useQuery({
    queryKey: ['permissions'],
    queryFn: PermissionService.getPermissions,
  });
}

// 4. Plans Queries
export function usePlans() {
  return useQuery({
    queryKey: ['plans'],
    queryFn: LicenseService.getPlans,
  });
}

export function useUpdatePlanMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, updates }: { id: string; updates: any }) => LicenseService.updatePlanLimits(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['plans'] });
    },
  });
}

// 5. Backups Queries
export function useBackups() {
  return useQuery({
    queryKey: ['backups'],
    queryFn: BackupService.getBackups,
  });
}

export function useTriggerBackupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: BackupService.triggerBackup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
    },
  });
}

export function useDeleteBackupMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: BackupService.deleteBackup,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['backups'] });
    },
  });
}

// 6. API Keys Queries
export function useApiKeys() {
  return useQuery({
    queryKey: ['api-keys'],
    queryFn: ApiKeyService.getKeys,
  });
}

export function useCreateApiKeyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ name, scopes }: { name: string; scopes: string[] }) => ApiKeyService.createKey(name, scopes),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });
}

export function useRevokeApiKeyMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ApiKeyService.revokeKey,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['api-keys'] });
    },
  });
}

// 7. Audit Logs Queries
export function useAuditLogs() {
  return useQuery({
    queryKey: ['audit-logs'],
    queryFn: AuditService.getLogs,
  });
}

export function useClearAuditLogsMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: AuditService.clearLogs,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['audit-logs'] });
    },
  });
}
