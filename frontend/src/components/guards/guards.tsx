'use client';

import React, { useEffect, useState } from 'react';
import { useUserStore } from '@/stores/useUserStore';
import { useRouter, usePathname } from 'next/navigation';
import { getAccessToken } from '@/lib/api-client';

interface GuardProps {
  children: React.ReactNode;
}

/**
 * 1. AuthGuard: Enforces authentication.
 * Prevents flash of sensitive data by suppressing content until authentication is verified.
 */
export function AuthGuard({ children }: GuardProps) {
  const { user, isAuthenticated, logout } = useUserStore();
  const router = useRouter();
  const pathname = usePathname();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted) {
      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('aegis-refresh-token') : null;
      const hasAuth = isAuthenticated && user && (getAccessToken() || refreshToken);
      const isPublicPath =
        pathname === '/' ||
        pathname === '/login' ||
        pathname === '/admin/login' ||
        pathname === '/super-login' ||
        pathname === '/login-admin' ||
        pathname === '/unauthorized';

      if (!hasAuth && !isPublicPath) {
        logout();
        if (pathname.startsWith('/company')) {
          router.push('/admin/login');
        } else if (pathname.startsWith('/portal')) {
          router.push('/login');
        } else {
          router.push('/login');
        }
      }
    }
  }, [isAuthenticated, user, isMounted, pathname, router, logout]);

  // Listen to global logout and forbidden security events
  useEffect(() => {
    const handleLogoutEvent = () => {
      logout();
      if (pathname.startsWith('/company')) {
        router.push('/admin/login');
      } else if (pathname.startsWith('/portal')) {
        router.push('/login');
      } else {
        router.push('/login');
      }
    };
    const handleForbiddenEvent = () => {
      // Don't auto-redirect to unauthorized page unless explicitly triggered
    };

    window.addEventListener('auth-logout-event', handleLogoutEvent);
    window.addEventListener('auth-forbidden-event', handleForbiddenEvent);

    return () => {
      window.removeEventListener('auth-logout-event', handleLogoutEvent);
      window.removeEventListener('auth-forbidden-event', handleForbiddenEvent);
    };
  }, [logout, router, pathname]);

  // Prevent flash of unauthenticated content during hydration/evaluation
  if (!isMounted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('aegis-refresh-token') : null;
  const hasAuth = isAuthenticated && user && (getAccessToken() || refreshToken);
  const isPublicPath =
    pathname === '/login' ||
    pathname === '/admin/login' ||
    pathname === '/super-login' ||
    pathname === '/login-admin' ||
    pathname === '/unauthorized';

  if (!hasAuth && !isPublicPath) {
    return null; // Return empty space while redirecting
  }

  return <>{children}</>;
}

// Helper: check user permissions against list
export function hasRequiredPermissions(userPerms: string[], required: string[]): boolean {
  if (required.length === 0) return true;
  return required.every((perm) => userPerms.includes(perm));
}

interface PermissionGuardProps extends GuardProps {
  permissions: string[];
  fallback?: React.ReactNode;
  redirectOnDeny?: boolean;
}

/**
 * 2. PermissionGuard: Hides elements or redirects if user lacks required permissions.
 */
export function PermissionGuard({
  children,
  permissions,
  fallback = null,
  redirectOnDeny = false,
}: PermissionGuardProps) {
  const { user } = useUserStore();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && user && redirectOnDeny) {
      const userPerms = (user as any).permissions || [];
      const allowed = hasRequiredPermissions(userPerms, permissions);
      if (!allowed) {
        router.push('/unauthorized');
      }
    }
  }, [isMounted, user, permissions, redirectOnDeny, router]);

  if (!isMounted) return null;
  if (!user) return <>{fallback}</>;

  const userPerms = (user as any).permissions || [];
  const allowed = hasRequiredPermissions(userPerms, permissions);

  if (!allowed) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

interface RoleGuardProps extends GuardProps {
  allowedRoles: string[];
  fallback?: React.ReactNode;
  redirectOnDeny?: boolean;
}

/**
 * 3. RoleGuard: Enforces user role checks.
 */
export function RoleGuard({
  children,
  allowedRoles,
  fallback = null,
  redirectOnDeny = false,
}: RoleGuardProps) {
  const { user } = useUserStore();
  const router = useRouter();
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    if (isMounted && user && redirectOnDeny) {
      if (!allowedRoles.includes(user.role)) {
        router.push('/unauthorized');
      }
    }
  }, [isMounted, user, allowedRoles, redirectOnDeny, router]);

  if (!isMounted) return null;
  if (!user) return <>{fallback}</>;

  if (!allowedRoles.includes(user.role)) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}

/**
 * 4. TenantGuard: Ensures tenant context is selected.
 */
export function TenantGuard({ children, fallback = null }: { children: React.ReactNode; fallback?: React.ReactNode }) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) return null;

  const currentTenant = typeof window !== 'undefined' ? localStorage.getItem('aegis-selected-tenant-id') : null;
  if (!currentTenant) {
    return <>{fallback}</>;
  }

  return <>{children}</>;
}
