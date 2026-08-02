'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { useUserStore } from '@/stores/useUserStore';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuthenticationService } from '@/services/AuthenticationService';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Lock, Mail, ShieldAlert, Key, UserCheck, Building } from 'lucide-react';
import Link from 'next/link';

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const settings = useSettingsStore((state) => state.settings);
  const login = useUserStore((state) => state.login);
  const addToast = useNotificationStore((state) => state.addToast);

  const [email, setEmail] = useState('superadmin@system.com');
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
      if (userRole !== 'super_admin') {
        setAccessToken(null);
        addToast({
          type: 'error',
          title: 'Access Denied',
          message: 'Access Denied: Employees and Tenant Admins are not permitted to log in to the Super Admin Portal. Please use the appropriate portal.',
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
          tenantId: profile.tenantId,
        },
        accessToken,
        refreshToken,
      });

      addToast({
        type: 'success',
        title: 'Super Admin Verified',
        message: `Welcome back, ${profile.name}!`,
      });
      
      router.push('/');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Profile Error',
        message: 'Failed to fetch user permissions configuration.',
      });
    }
  };

  if (!mounted) return null;

  return (
    <div
      className="min-h-screen flex items-center justify-center p-6"
      style={{ background: settings.branding.loginBackground }}
    >
      <div className="w-full max-w-md bg-card/90 backdrop-blur-md border border-border shadow-2xl rounded-2xl p-8 space-y-6 text-foreground transition-all duration-300">
        
        {/* Branding Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-14 w-14 rounded-full bg-primary/10 border border-primary/20 items-center justify-center text-4xl shadow-inner">
            {settings.branding.loginLogo}
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
            {settings.branding.appName}
          </h2>
          <p className="text-xs text-muted-foreground font-medium">
            Super Admin Console • Platform Infrastructure
          </p>
        </div>

        {/* Demo Credentials Info */}
        {!showMfa && (
          <div className="p-3.5 rounded-xl bg-primary/5 border border-primary/15 text-xs leading-relaxed text-muted-foreground select-none space-y-1">
            <div className="flex items-center gap-2 font-bold text-foreground">
              <ShieldAlert className="h-4 w-4 text-primary" />
              <span>Super Admin Credentials</span>
            </div>
            <p className="text-[11px]">
              Email: <code className="font-mono text-foreground font-bold">superadmin@system.com</code><br />
              Password: <code className="font-mono text-foreground font-bold">Admin@123</code>
            </p>
          </div>
        )}

        {showMfa ? (
          <form onSubmit={handleMfaVerify} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                MFA Authenticator Code
              </label>
              <div className="relative">
                <Key className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="Enter 6-digit code"
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="pl-10 bg-card border-border font-mono text-center tracking-widest text-lg"
                  required
                  maxLength={6}
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full flex items-center justify-center font-bold"
              disabled={isLoading}
            >
              {isLoading ? 'Verifying...' : 'Verify Session Code'}
            </Button>

            <button
              type="button"
              onClick={() => setShowMfa(false)}
              className="w-full text-center text-xs text-muted-foreground hover:underline"
            >
              Back to Login
            </button>
          </form>
        ) : (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Super Admin Email
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="email"
                  placeholder="superadmin@system.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 bg-card border-border"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                Access Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 bg-card border-border"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              className="w-full flex items-center justify-center font-bold"
              disabled={isLoading}
            >
              {isLoading ? 'Decrypting Credentials...' : 'Access Platform Dashboard'}
            </Button>
          </form>
        )}

        {/* Navigation Portal Links */}
        <div className="text-center pt-3 border-t border-border/50 text-xs text-muted-foreground space-y-2">
          <p className="font-semibold text-[11px]">Looking for another portal?</p>
          <div className="flex items-center justify-center gap-4 text-[12px]">
            <Link href="/login" className="text-indigo-500 hover:text-indigo-400 font-medium flex items-center gap-1 hover:underline">
              <UserCheck className="h-3.5 w-3.5" /> Employee Portal
            </Link>
            <span className="text-muted-foreground/40">•</span>
            <Link href="/admin/login" className="text-indigo-500 hover:text-indigo-400 font-medium flex items-center gap-1 hover:underline">
              <Building className="h-3.5 w-3.5" /> Admin Portal
            </Link>
          </div>
        </div>

      </div>
    </div>
  );
}
