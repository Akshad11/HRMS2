'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/stores/useUserStore';

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useUserStore();

  useEffect(() => {
    if (!isAuthenticated || !user) {
      router.replace('/login');
      return;
    }

    const role = (user.role || '').toLowerCase();
    if (role === 'super_admin') {
      router.replace('/super-admin');
    } else if (role === 'admin') {
      router.replace('/company');
    } else {
      router.replace('/portal');
    }
  }, [isAuthenticated, user, router]);

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Redirecting to portal...</p>
      </div>
    </div>
  );
}
