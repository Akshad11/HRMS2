'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUserStore } from '@/stores/useUserStore';
import { RostryxLanding } from '@/components/landing/RostryxLanding';

export default function RootPage() {
  const router = useRouter();
  const { isAuthenticated, user } = useUserStore();
  const [showLanding, setShowLanding] = useState(false);
  const [appLoginUrl, setAppLoginUrl] = useState('/login');

  useEffect(() => {
    const host = typeof window !== 'undefined' ? window.location.hostname.toLowerCase() : '';
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const isLandingHost = host.startsWith('rostryx.') || params?.get('view') === 'landing';

    if (isLandingHost) {
      if (host.startsWith('rostryx.')) {
        const targetHost = host.replace(/^rostryx\./, 'hrms.');
        const port = window.location.port ? `:${window.location.port}` : '';
        setAppLoginUrl(`${window.location.protocol}//${targetHost}${port}/login`);
      }
      setShowLanding(true);
      return;
    }

    if (!isAuthenticated || !user) {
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
  }, [isAuthenticated, user, router]);

  if (showLanding) {
    return <RostryxLanding appUrl={appLoginUrl} />;
  }

  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent" />
        <p className="text-xs text-muted-foreground font-medium">Redirecting to Rostryx...</p>
      </div>
    </div>
  );
}
