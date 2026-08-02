import { useUserStore } from '@/stores/useUserStore';
import { checkPermission, checkAnyPermission, checkAllPermissions } from '@/lib/permissions';

export const DEFAULT_SELF_SERVICE_PERMISSIONS = [
  'employee.view',
  'attendance.view',
  'attendance.record',
  'leave.view',
  'leave.apply',
  'asset.view',
  'helpdesk.view',
  'helpdesk.create',
  'timesheet.view',
  'payroll.view',
];

export const HR_PERMISSIONS = [
  'employee.view',
  'employees.view_all',
  'employee.manage',
  'hr.manage',
  'hr.view',
];

export function usePermissions() {
  const user = useUserStore((state) => state.user);
  
  // User granted permissions list (fallback to DEFAULT_SELF_SERVICE_PERMISSIONS if unassigned)
  const rawList =
    user?.permissions && user.permissions.length > 0
      ? user.permissions
      : DEFAULT_SELF_SERVICE_PERMISSIONS;

  const permissions = Array.from(new Set(rawList.map((p) => p.replace(/^tenant\./, ''))));

  return {
    permissions,
    hasPermission: (permission: string) => checkPermission(permissions, permission),
    hasAnyPermission: (permList: string[]) => checkAnyPermission(permissions, permList),
    hasAllPermissions: (permList: string[]) => checkAllPermissions(permissions, permList),
  };
}
