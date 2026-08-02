export const PermissionRegistry = {
  USERS: {
    READ: 'users:read',
    WRITE: 'users:write',
  },
  ROLES: {
    READ: 'roles:read',
    WRITE: 'roles:write',
  },
  AUDIT_LOGS: {
    READ: 'audit_logs:read',
  },
};

export type SystemPermission =
  | 'users:read'
  | 'users:write'
  | 'roles:read'
  | 'roles:write'
  | 'audit_logs:read';
