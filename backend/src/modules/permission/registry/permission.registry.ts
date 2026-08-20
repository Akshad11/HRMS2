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
  EMAIL: {
    TEMPLATES: 'email.templates',
    WORKFLOWS: 'email.workflows',
    BROADCAST: 'email.broadcast',
    MANAGE: 'email.manage',
  },
  DOCUMENTS: {
    VIEW: 'documents.view',
    UPLOAD: 'documents.upload',
    MANAGE: 'documents.manage',
    GROUPS_MANAGE: 'documents.groups.manage',
  },
};

export type SystemPermission =
  | 'users:read'
  | 'users:write'
  | 'roles:read'
  | 'roles:write'
  | 'audit_logs:read'
  | 'email.templates'
  | 'email.workflows'
  | 'email.broadcast'
  | 'email.manage'
  | 'documents.view'
  | 'documents.upload'
  | 'documents.manage'
  | 'documents.groups.manage';
