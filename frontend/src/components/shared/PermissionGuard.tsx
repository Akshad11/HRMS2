'use client';

import React from 'react';
import { usePermissions } from '@/hooks/usePermissions';

interface HasPermissionProps {
  permission?: string;
  anyPermission?: string[];
  allPermissions?: string[];
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * HasPermission wrapper component.
 * Dynamically renders children ONLY if authenticated user has required permission(s).
 */
export function HasPermission({
  permission,
  anyPermission,
  allPermissions,
  children,
  fallback = null,
}: HasPermissionProps) {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermissions();

  if (permission && !hasPermission(permission)) {
    return <>{fallback}</>;
  }

  if (anyPermission && anyPermission.length > 0 && !hasAnyPermission(anyPermission)) {
    return <>{fallback}</>;
  }

  if (allPermissions && allPermissions.length > 0 && !hasAllPermissions(allPermissions)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
