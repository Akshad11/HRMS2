'use client';

import React from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShieldAlert, ArrowLeft, Lock, Home, LogOut } from 'lucide-react';
import { useUserStore } from '@/stores/useUserStore';

export default function UnauthorizedPage() {
  const router = useRouter();
  const { user, logout } = useUserStore();

  const handleLogout = () => {
    const role = user?.role;
    logout();
    if (role === 'SUPER_ADMIN') {
      router.push('/super-login');
    } else if (role === 'COMPANY_ADMIN' || role === 'TENANT_ADMIN' || role === 'ADMIN') {
      router.push('/admin/login');
    } else {
      router.push('/login');
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 sm:p-6 text-slate-100 select-none">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 text-center space-y-6 shadow-2xl animate-in fade-in zoom-in-95 duration-200">
        
        {/* Security Shield Icon */}
        <div className="mx-auto w-16 h-16 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
          <ShieldAlert className="w-8 h-8" />
        </div>

        {/* Title & Message */}
        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-500/10 border border-red-500/30 text-xs font-bold text-red-400 uppercase tracking-widest">
            <Lock className="w-3 h-3" />
            403 • Access Denied
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
            Restricted Authorization Area
          </h1>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Your current account role <span className="text-amber-400 font-bold uppercase">({user?.role || 'User'})</span> does not possess the permissions required to view this protected resource.
          </p>
        </div>

        {/* User Context Details */}
        {user && (
          <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3 text-left space-y-1 text-xs">
            <div className="flex justify-between text-slate-400">
              <span>Account:</span>
              <span className="font-semibold text-slate-200 truncate max-w-[200px]">{user.email}</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Security Scope:</span>
              <span className="font-semibold text-slate-200">Isolated Route Guard</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Link
            href={(user?.role || '').toLowerCase() === 'super_admin' ? '/' : (user?.role || '').toLowerCase() === 'admin' ? '/company' : '/portal'}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl bg-primary text-primary-foreground font-semibold text-xs hover:bg-primary/90 transition-all shadow-lg cursor-pointer"
          >
            <Home className="w-4 h-4" />
            Dashboard
          </Link>
          <button
            onClick={() => router.back()}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-slate-800 bg-slate-900 hover:bg-slate-800 text-slate-300 font-semibold text-xs transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Go Back
          </button>
          <button
            onClick={handleLogout}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 font-semibold text-xs transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            Log Out
          </button>
        </div>

      </div>
    </div>
  );
}

