'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuthenticationService } from '@/services/AuthenticationService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock, Mail, Building, Key, ShieldCheck, UserCheck, ShieldAlert } from 'lucide-react';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const settings = useSettingsStore((state) => state.settings);
  const login = useUserStore((state) => state.login);
  const addToast = useNotificationStore((state) => state.addToast);

  const [email, setEmail] = useState('admin@acme.com');
  const [password, setPassword] = useState('Admin@123');
  const [mfaCode, setMfaCode] = useState('');
  const [showMfa, setShowMfa] = useState(false);
  const [mfaToken, setMfaToken] = useState('');
  
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      addToast({
        type: 'error',
        title: 'Validation Error',
        message: 'Please enter both email and password.',
      });
      return;
    }

    setIsLoading(true);
    try {
      const data = await AuthenticationService.login(email, password);
      
      if (data.requireMfa && data.mfaToken) {
        setShowMfa(true);
        setMfaToken(data.mfaToken);
        addToast({
          type: 'info',
          title: 'MFA Required',
          message: 'Multi-factor authentication code required to verify session.',
        });
      } else if (data.accessToken && data.refreshToken) {
        await completeLogin(data.accessToken, data.refreshToken);
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Authentication Failed',
        message: err.response?.data?.message || 'Invalid email or password credentials.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMfaVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mfaCode) return;

    setIsLoading(true);
    try {
      const data = await AuthenticationService.verifyMfa(mfaToken, mfaCode);
      await completeLogin(data.accessToken, data.refreshToken);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Verification Failed',
        message: 'Invalid MFA verification token code.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const completeLogin = async (accessToken: string, refreshToken: string) => {
    const { setAccessToken } = await import('@/lib/api-client');
    setAccessToken(accessToken);

    try {
      const profile = await AuthenticationService.getProfile();
      
      const userRole = (profile.role || '').toLowerCase();
      if (userRole !== 'admin' && userRole !== 'super_admin') {
        setAccessToken(null);
        addToast({
          type: 'error',
          title: 'Access Denied',
          message: 'Access Denied: Employees are not permitted to log in to the Admin Portal. Please use the Employee Portal.',
        });
        return;
      }

      login({
        user: {
          id: profile.id,
          email: profile.email,
          name: profile.name,
          role: profile.role,
          permissions: profile.permissions,
          tenantId: profile.tenantId || 'tn_1',
        },
        accessToken,
        refreshToken,
      });

      addToast({
        type: 'success',
        title: 'Company Admin Verified',
        message: `Welcome to Company Admin Portal, ${profile.name}!`,
      });
      
      router.push('/company');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Profile Error',
        message: 'Failed to fetch company admin permissions.',
      });
    }
  };

  if (!mounted) return null;

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white"
    >
      <div className="w-full max-w-md bg-slate-900/80 backdrop-blur-xl border border-slate-800 shadow-2xl rounded-3xl p-8 space-y-6 text-foreground transition-all duration-300">
        
        {/* Branding Header */}
        <div className="text-center space-y-3">
          <div className="inline-flex h-14 w-14 rounded-2xl bg-indigo-600 border border-indigo-400/30 items-center justify-center text-white text-2xl shadow-lg">
            <Building className="h-7 w-7" />
          </div>
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Company Admin Portal
            </h2>
            <p className="text-xs text-indigo-300 font-mono mt-1">
              Tenant & Organization Administration
            </p>
          </div>
        </div>

        {/* Demo Credentials Info */}
        {!showMfa && (
          <div className="p-3.5 rounded-2xl bg-indigo-950/60 border border-indigo-800/60 text-xs leading-relaxed text-indigo-200 select-none space-y-1.5">
            <div className="flex items-center gap-2 font-bold text-white">
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              <span>Company Admin Demo Credentials</span>
            </div>
            <p className="text-[11px] text-indigo-300">
              Email: <code className="font-mono text-white font-bold">admin@acme.com</code><br />
              Password: <code className="font-mono text-white font-bold">Admin@123</code>
            </p>
          </div>
        )}

        {showMfa ? (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                MFA Authenticator Code
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-2.5 h-4 w-4 text-indigo-400" />
                <Input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="pl-10 bg-slate-950 border-slate-800 text-white font-mono text-center tracking-widest text-lg"
                  required
                  maxLength={6}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full flex items-center justify-center font-bold bg-indigo-600 hover:bg-indigo-700 text-white min-h-[44px]"
              disabled={isLoading}
            >
              {isLoading ? 'Verifying Session...' : 'Verify Session Code'}
            </Button>

            <button
              type="button"
              onClick={() => setShowMfa(false)}
              className="w-full text-center text-xs text-indigo-400 hover:underline"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                Company Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-indigo-400" />
                <Input
                  type="email"
                  placeholder="admin@acme.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-slate-950 border-slate-800 text-white"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-indigo-400" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 bg-slate-950 border-slate-800 text-white"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full flex items-center justify-center font-bold bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg min-h-[44px]"
              disabled={isLoading}
            >
              {isLoading ? 'Signing In...' : 'Sign In to Admin Portal'}
            </Button>
          </form>
        )}

        {/* Navigation Portal Links */}
        <div className="text-center pt-3 border-t border-slate-800 text-xs text-indigo-300 space-y-2">
          <p className="font-semibold text-[11px] text-slate-400">Looking for another portal?</p>
          <div className="flex items-center justify-center gap-4 text-[12px]">
            <Link href="/login" className="text-indigo-400 hover:text-white font-medium flex items-center gap-1 hover:underline">
              <UserCheck className="h-3.5 w-3.5" /> Employee Portal
            </Link>
            <span className="text-slate-700">•</span>
            <Link href="/super-login" className="text-indigo-400 hover:text-white font-medium flex items-center gap-1 hover:underline">
              <ShieldAlert className="h-3.5 w-3.5" /> Super Admin
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
