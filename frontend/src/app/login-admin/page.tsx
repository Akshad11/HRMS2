'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginAdminRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/admin/login');
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400">
      <div className="flex items-center gap-3">
        <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
        <span className="text-sm font-medium">Redirecting to Admin Login...</span>
      </div>
    </div>
  );
}
