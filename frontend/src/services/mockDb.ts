export interface Tenant {
  id: string;
  name: string;
  subdomain: string;
  plan: 'Starter' | 'Professional' | 'Enterprise';
  status: 'Active' | 'Trial' | 'Suspended';
  users: number;
  storage: string;
  storageUsedGb: number;
  storageLimitGb: number;
  created: string;
  companyEmail: string;
  domain?: string;
  licenseExpiry: string;
}

export interface Role {
  id: string;
  name: string;
  users: number;
  description: string;
  type: 'System' | 'Tenant Default' | 'Custom';
  permissions: string[];
}

export interface AuditLog {
  id: string;
  action: string;
  user: string;
  target: string;
  date: string;
  ip: string;
  browser: string;
  device: string;
  oldValues?: string;
  newValues?: string;
}

export interface LicensePlan {
  id: string;
  name: string;
  price: string;
  usersLimit: string | number;
  storageLimit: string;
  features: string[];
  activeTenants: number;
}

export interface SystemBackup {
  id: string;
  fileName: string;
  size: string;
  status: 'Success' | 'Running' | 'Failed';
  type: 'Scheduled' | 'Manual';
  createdAt: string;
}

export interface ApiKey {
  id: string;
  name: string;
  prefix: string;
  secretMask: string;
  scopes: string[];
  status: 'Active' | 'Revoked';
  createdAt: string;
}

const seedTenants: Tenant[] = [
  { id: 'tn_1', name: 'Acme Corp', subdomain: 'acme', plan: 'Enterprise', status: 'Active', users: 1250, storage: '450 GB', storageUsedGb: 450, storageLimitGb: 1000, created: '2023-01-15', companyEmail: 'contact@acme.com', domain: 'acme.com', licenseExpiry: '2027-01-15' },
  { id: 'tn_2', name: 'Globex', subdomain: 'globex', plan: 'Professional', status: 'Active', users: 340, storage: '120 GB', storageUsedGb: 120, storageLimitGb: 200, created: '2023-03-22', companyEmail: 'info@globex.com', domain: 'globex.io', licenseExpiry: '2026-12-31' },
  { id: 'tn_3', name: 'Soylent', subdomain: 'soylent', plan: 'Starter', status: 'Trial', users: 15, storage: '5 GB', storageUsedGb: 5, storageLimitGb: 50, created: '2026-05-10', companyEmail: 'hr@soylent.com', domain: '', licenseExpiry: '2026-08-10' },
  { id: 'tn_4', name: 'Initech', subdomain: 'initech', plan: 'Enterprise', status: 'Suspended', users: 890, storage: '310 GB', storageUsedGb: 310, storageLimitGb: 1000, created: '2022-11-05', companyEmail: 'billing@initech.com', domain: 'initech.com', licenseExpiry: '2026-05-01' },
  { id: 'tn_5', name: 'Umbrella Corp', subdomain: 'umbrella', plan: 'Enterprise', status: 'Active', users: 5000, storage: '910 GB', storageUsedGb: 910, storageLimitGb: 2000, created: '2021-08-19', companyEmail: 'admin@umbrella.com', domain: 'umbrella.org', licenseExpiry: '2028-09-24' },
  { id: 'tn_6', name: 'Massive Dynamic', subdomain: 'massive', plan: 'Professional', status: 'Active', users: 450, storage: '180 GB', storageUsedGb: 180, storageLimitGb: 200, created: '2023-09-01', companyEmail: 'corp@massive.com', domain: 'massivedynamic.com', licenseExpiry: '2027-02-18' },
];

const seedRoles: Role[] = [
  { id: 'rl_1', name: 'Super Admin', users: 5, description: 'Full access to all platform settings, database controls, encryption keys, and system diagnostics. Operates at global level across all tenants.', type: 'System', permissions: ['all'] },
  { id: 'rl_2', name: 'Support Agent', users: 12, description: 'Read-only access to tenants overview, user list, and system-wide security audit logs.', type: 'System', permissions: ['tenant.view', 'user.read', 'audit.read'] },
  { id: 'rl_3', name: 'Billing Admin', users: 3, description: 'Manage billing options, subscription plans, limit defaults, and license renewals.', type: 'System', permissions: ['billing.read', 'billing.write', 'tenant.view'] },
  { id: 'rl_4', name: 'Admin', users: 87, description: 'Full administrative rights within their assigned tenant only. No super admin or cross-tenant access. Manages employees, leave, payroll, documents, email automation, and all tenant-level operations.', type: 'Tenant Default', permissions: ['tenant.users.view', 'tenant.users.create', 'tenant.users.update', 'tenant.users.delete', 'tenant.leave.view', 'tenant.leave.approve', 'tenant.leave.manage', 'tenant.payroll.view', 'tenant.payroll.run', 'tenant.payroll.manage', 'tenant.documents.view', 'tenant.documents.upload', 'tenant.documents.delete', 'tenant.reports.view', 'tenant.reports.export', 'tenant.settings.view', 'tenant.settings.update', 'tenant.attendance.view', 'tenant.attendance.manage', 'tenant.announcements.manage', 'email.templates', 'email.workflows', 'email.broadcast', 'email.manage'] },
  { id: 'rl_5', name: 'Tenant Admin', users: 2350, description: 'Legacy tenant administrator role with scoped access inside a specific tenant organization boundary.', type: 'Tenant Default', permissions: ['tenant.users.view', 'tenant.users.create', 'tenant.users.update', 'tenant.leave.view', 'tenant.leave.approve', 'tenant.payroll.view', 'tenant.documents.view', 'tenant.documents.upload', 'tenant.reports.view', 'tenant.attendance.view', 'email.templates', 'email.workflows', 'email.broadcast'] },
  { id: 'rl_6', name: 'Tenant User', users: 12234, description: 'Standard employee dashboard access inside a specific tenant organization scope.', type: 'Tenant Default', permissions: ['tenant.users.view', 'tenant.leave.view', 'tenant.payroll.view', 'tenant.documents.view', 'tenant.attendance.view'] },
];

const seedAuditLogs = (): AuditLog[] => [
  { id: 'aud_1', action: 'TENANT_CREATED', user: 'admin@system.com', target: 'Acme Corp', date: new Date().toISOString(), ip: '192.168.1.102', browser: 'Chrome 122.0.0', device: 'macOS Desktop' },
  { id: 'aud_2', action: 'ROLE_UPDATED', user: 'admin@system.com', target: 'Support Agent', date: new Date(Date.now() - 3600000).toISOString(), ip: '192.168.1.102', browser: 'Chrome 122.0.0', device: 'macOS Desktop', oldValues: '{"permissions":["tenant.read"]}', newValues: '{"permissions":["tenant.read","user.read","audit.read"]}' },
  { id: 'aud_3', action: 'LICENSE_RENEWED', user: 'billing@system.com', target: 'Globex', date: new Date(Date.now() - 86400000).toISOString(), ip: '10.0.4.15', browser: 'Safari 17.2', device: 'iPad' },
  { id: 'aud_4', action: 'FEATURE_FLAG_TOGGLED', user: 'admin@system.com', target: 'BETA_DASHBOARD', date: new Date(Date.now() - 172800000).toISOString(), ip: '192.168.1.102', browser: 'Firefox 121.0', device: 'Windows Desktop' },
  { id: 'aud_5', action: 'TENANT_SUSPENDED', user: 'admin@system.com', target: 'Initech', date: new Date(Date.now() - 259200000).toISOString(), ip: '192.168.1.102', browser: 'Chrome 122.0.0', device: 'macOS Desktop' },
  { id: 'aud_6', action: 'ENCRYPTION_KEY_ROTATED', user: 'security@system.com', target: 'AES-256 Primary Key', date: new Date(Date.now() - 345600000).toISOString(), ip: '172.16.89.4', browser: 'Edge 120.0', device: 'Windows Desktop' },
  { id: 'aud_7', action: 'BACKUP_TRIGGERED', user: 'system-cron', target: 'Automatic Database Backup', date: new Date(Date.now() - 432000000).toISOString(), ip: '127.0.0.1', browser: 'System Service', device: 'AWS Node' },
];

const seedPlans: LicensePlan[] = [
  { id: 'pl_1', name: 'Starter', price: '$99/mo', usersLimit: 50, storageLimit: '50 GB', features: ['Core HR Management', 'Leave & Attendance Tracking', 'Email Support', 'Basic Document Vault'], activeTenants: 45 },
  { id: 'pl_2', name: 'Professional', price: '$299/mo', usersLimit: 250, storageLimit: '200 GB', features: ['Everything in Starter', 'Priority Support SLA', 'Custom Workflow Automation', 'Employee Self Service Portal', 'Advanced Report Engine'], activeTenants: 120 },
  { id: 'pl_3', name: 'Enterprise', price: '$999/mo', usersLimit: 'Unlimited', storageLimit: '1 TB', features: ['Everything in Professional', 'SAML & SSO Integration', 'API Developer Center', 'Realtime Audits & Timelines', 'Dedicated Support Manager', 'Field-Level Data Encryption'], activeTenants: 85 },
];

const seedBackups: SystemBackup[] = [
  { id: 'bk_1', fileName: 'backup_prod_20260724_020000.sql.gz', size: '2.45 GB', status: 'Success', type: 'Scheduled', createdAt: '2026-07-24T02:00:00Z' },
  { id: 'bk_2', fileName: 'backup_prod_20260723_020000.sql.gz', size: '2.44 GB', status: 'Success', type: 'Scheduled', createdAt: '2026-07-23T02:00:00Z' },
  { id: 'bk_3', fileName: 'backup_manual_pre_migration.sql.gz', size: '2.43 GB', status: 'Success', type: 'Manual', createdAt: '2026-07-22T14:35:10Z' },
  { id: 'bk_4', fileName: 'backup_prod_20260722_020000.sql.gz', size: '2.42 GB', status: 'Failed', type: 'Scheduled', createdAt: '2026-07-22T02:00:00Z' },
];

const seedApiKeys: ApiKey[] = [
  { id: 'key_1', name: 'Prometheus Monitoring Service', prefix: 'ag_live_', secretMask: 'ag_live_••••••••••••••••••••3a9b', scopes: ['monitoring.read', 'system.health'], status: 'Active', createdAt: '2026-01-10T11:42:00Z' },
  { id: 'key_2', name: 'Internal Zapier Webhooks', prefix: 'ag_live_', secretMask: 'ag_live_••••••••••••••••••••9c8e', scopes: ['tenant.read', 'tenant.write'], status: 'Active', createdAt: '2026-03-15T08:19:11Z' },
  { id: 'key_3', name: 'Legacy Report Connector', prefix: 'ag_live_', secretMask: 'ag_live_••••••••••••••••••••f2d1', scopes: ['audit.read'], status: 'Revoked', createdAt: '2025-08-20T16:05:00Z' },
];

export const initializeMockDb = () => {
  if (typeof window === 'undefined') return;

  if (!localStorage.getItem('rostryx_tenants')) {
    localStorage.setItem('rostryx_tenants', JSON.stringify(seedTenants));
  }
  if (!localStorage.getItem('rostryx_roles')) {
    localStorage.setItem('rostryx_roles', JSON.stringify(seedRoles));
  }
  if (!localStorage.getItem('rostryx_audit')) {
    localStorage.setItem('rostryx_audit', JSON.stringify(seedAuditLogs()));
  }
  if (!localStorage.getItem('rostryx_plans')) {
    localStorage.setItem('rostryx_plans', JSON.stringify(seedPlans));
  }
  if (!localStorage.getItem('rostryx_backups')) {
    localStorage.setItem('rostryx_backups', JSON.stringify(seedBackups));
  }
  if (!localStorage.getItem('rostryx_apikeys')) {
    localStorage.setItem('rostryx_apikeys', JSON.stringify(seedApiKeys));
  }
};

export const getFromDb = <T>(key: string, defaultValue: T): T => {
  if (typeof window === 'undefined') return defaultValue;
  initializeMockDb();
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaultValue;
};

export const setToDb = <T>(key: string, value: T): void => {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(value));
};
