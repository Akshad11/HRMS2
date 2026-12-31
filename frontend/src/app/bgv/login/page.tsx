'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Lock, ShieldCheck } from 'lucide-react';

export default function CandidateBgvStandaloneLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.post('/public/bgv/login', { email, password });
      const { token, sessionToken } = res.data || {};
      if (!token) throw new Error('BGV link token missing');
      if (sessionToken && typeof window !== 'undefined') {
        sessionStorage.setItem(`bgv_session_${token}`, sessionToken);
      }
      router.push(`/bgv/${encodeURIComponent(token)}`);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Invalid BGV email or password, or link expired.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 border-t-4 border-t-indigo-500 rounded-3xl p-7 space-y-5 shadow-2xl">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
            <Lock className="h-6 w-6" />
          </div>
          <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
            <ShieldCheck className="h-3.5 w-3.5 mr-1" /> Candidate BGV Portal
          </Badge>
          <h1 className="text-xl font-extrabold text-white">Candidate Background Verification Login</h1>
          <p className="text-xs text-slate-400">
            Sign in using the temporary BGV email and password provided by HR. This is separate from employee logins.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div className="space-y-1">
            <label className="font-bold text-slate-300">Candidate Email</label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="candidate@example.com"
              className="bg-slate-950 border-slate-800 text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="font-bold text-slate-300">BGV Password</label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password from HR email"
              className="bg-slate-950 border-slate-800 text-white"
            />
          </div>
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">{errorMsg}</div>
          )}
          <Button type="submit" disabled={isLoading} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-5 rounded-xl">
            {isLoading ? 'Signing in...' : 'Open My BGV Form'}
          </Button>
        </form>
      </div>
    </div>
  );
}
