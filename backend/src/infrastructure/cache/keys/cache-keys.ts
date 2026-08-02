export const CacheKeys = {
  tenant: (idOrSlug: string) => `tenant:${idOrSlug}`,
  userSession: (userId: string, sessionId: string) => `user:${userId}:session:${sessionId}`,
  rolePermissions: (roleId: string) => `role:${roleId}:permissions`,
  userRoles: (userId: string) => `user:${userId}:roles`,
  mfaCode: (userId: string) => `mfa:code:${userId}`,
  rateLimit: (ip: string, key: string) => `ratelimit:${ip}:${key}`,
};
