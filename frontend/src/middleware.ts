import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const MANAGEMENT_PREFIXES = [
  '/login',
  '/super-login',
  '/login-admin',
  '/admin',
  '/portal',
  '/company',
  '/super-admin',
  '/tenants',
  '/roles',
  '/permissions',
  '/users',
  '/licenses',
  '/encryption',
  '/storage',
  '/audit',
  '/monitoring',
  '/security',
  '/notifications',
  '/api-keys',
  '/feature-flags',
  '/backups',
  '/reports',
  '/settings',
];

export function middleware(request: NextRequest) {
  const host = (request.headers.get('host') || '').toLowerCase();
  const { pathname, search } = request.nextUrl;

  // On rostryx.<domain>, keep only the public landing page and redirect management/login paths to hrms.<domain>
  if (host.startsWith('rostryx.')) {
    const isManagementPath = MANAGEMENT_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    );
    if (isManagementPath) {
      const targetHost = host.replace(/^rostryx\./, 'hrms.');
      const url = request.nextUrl.clone();
      url.host = targetHost;
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
