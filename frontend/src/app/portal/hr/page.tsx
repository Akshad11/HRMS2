'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export default function HrOperationsRootPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/portal/hr/employees');
  }, [router]);

  return (
    <div className="p-12 text-center font-mono text-xs text-slate-400 space-y-3">
      <RefreshCw className="h-6 w-6 animate-spin mx-auto text-indigo-400" />
      <p>Redirecting to HR Employee Directory...</p>
    </div>
  );
}
