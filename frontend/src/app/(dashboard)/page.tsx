'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/stores/useUserStore';
import { getAccessToken } from '@/lib/api-client';

export default function RootLandingPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useUserStore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) {
      const refreshToken = typeof window !== 'undefined' ? localStorage.getItem('rostryx-refresh-token') : null;
      const hasAuth = isAuthenticated && user && (getAccessToken() || refreshToken);

      if (!hasAuth) {
        router.replace('/login');
        return;
      }

      const role = (user.role || '').toLowerCase();
      if (role === 'super_admin') {
        router.replace('/super-admin');
      } else if (role === 'admin' || role === 'tenant_admin' || role === 'company_admin') {
        router.replace('/company');
      } else {
        router.replace('/portal');
      }
    }
  }, [mounted, isAuthenticated, user, router]);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
      <div className="flex flex-col items-center gap-3">
        <div className="w-9 h-9 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-xs text-slate-400 font-medium">Navigating to your workspace portal...</p>
      </div>
    </div>
  );
}
