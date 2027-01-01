'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import apiClient from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ShieldCheck, Upload, CheckCircle2, AlertTriangle, Clock, Lock, FileCheck2 } from 'lucide-react';

export default function PublicBgvCandidatePage() {
  const params = useParams();
  const token = String(params?.token || '');

  const [formMeta, setFormMeta] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [sessionToken, setSessionToken] = useState<string>('');
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [textValues, setTextValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<Record<string, File>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!token) return;
    const saved = typeof window !== 'undefined' ? sessionStorage.getItem(`bgv_session_${token}`) || '' : '';
    if (saved) setSessionToken(saved);
    if (typeof window !== 'undefined') {
      try {
        const draft = localStorage.getItem(`bgv_draft_${token}`);
        if (draft) setTextValues(JSON.parse(draft));
      } catch {}
    }
    setLoading(true);
    apiClient
      .get(`/public/bgv/${encodeURIComponent(token)}`, {
        headers: saved ? { 'x-bgv-session': saved } : undefined,
      })
      .then((res) => {
        setFormMeta(res.data);
        setErrorMsg(null);
      })
      .catch((err) => {
        setErrorMsg(err?.response?.data?.message || 'This BGV link is invalid, expired, or revoked.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  const handleCandidateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoggingIn(true);
    setErrorMsg(null);
    try {
      const res = await apiClient.post(`/public/bgv/${encodeURIComponent(token)}/login`, {
        email: loginEmail,
        password: loginPassword,
      });
      const sess = res.data?.sessionToken || '';
      if (sess && typeof window !== 'undefined') {
        sessionStorage.setItem(`bgv_session_${token}`, sess);
      }
      setSessionToken(sess);
      setFormMeta(res.data);
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Invalid email or password.');
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fields: any[] = Array.isArray(formMeta?.fields) ? formMeta.fields : [];
    const errors: Record<string, string> = {};

    for (const field of fields) {
      if (field.type === 'file') {
        const f = files[field.key];
        if (field.required && !f) {
          errors[field.key] = `Please upload ${field.label}.`;
        } else if (f && f.size > 10 * 1024 * 1024) {
          errors[field.key] = `File exceeds 10MB limit (${(f.size / 1024 / 1024).toFixed(1)} MB).`;
        }
      } else {
        const val = (textValues[field.key] || '').trim();
        if (field.required && !val) {
          errors[field.key] = `Please enter ${field.label}.`;
        }
      }
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      const missingLabels = fields.filter((f) => errors[f.key]).map((f) => f.label);
      setErrorMsg(`Please complete ${missingLabels.length} required field(s): ${missingLabels.join(', ')}`);
      const firstKey = Object.keys(errors)[0];
      if (firstKey && typeof document !== 'undefined') {
        document.getElementById(`bgv-field-${firstKey}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setFieldErrors({});
    setIsSubmitting(true);
    setErrorMsg(null);
    try {
      const fd = new FormData();
      Object.entries(textValues).forEach(([k, v]) => {
        if (v !== undefined && v !== null && String(v).trim() !== '') {
          fd.append(k, String(v).trim());
        }
      });
      Object.entries(files).forEach(([k, file]) => fd.append(k, file));

      const res = await fetch(`/api/v1/public/bgv/${encodeURIComponent(token)}/submit`, {
        method: 'POST',
        headers: sessionToken ? { 'x-bgv-session': sessionToken } : undefined,
        body: fd,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `Upload failed (${res.status})`);
      }
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`bgv_draft_${token}`);
      }
      setSubmitted(true);
    } catch (err: any) {
      const serverMsg = err?.message || 'Submission failed.';
      setErrorMsg(Array.isArray(serverMsg) ? serverMsg.join(', ') : String(serverMsg));
      // Highlight matching field if server mentions a field label
      const matched = fields.find((f) => String(serverMsg).toLowerCase().includes(String(f.label).toLowerCase()));
      if (matched) {
        setFieldErrors({ [matched.key]: String(serverMsg) });
        document.getElementById(`bgv-field-${matched.key}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <p className="text-sm font-mono text-slate-400">Verifying secure BGV link...</p>
      </div>
    );
  }

  if (submitted || formMeta?.alreadySubmitted) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
          <h1 className="text-xl font-extrabold">
            {formMeta?.alreadySubmitted ? 'Response Already Sent' : 'BGV Submission Received'}
          </h1>
          <p className="text-xs text-slate-300 leading-relaxed">
            {formMeta?.alreadySubmitted
              ? 'Your response has already been submitted and cannot be sent again. If any changes are needed, please contact HR.'
              : `Thank you, ${formMeta?.candidateName || 'Candidate'}. Your verification details and documents have been securely uploaded to ${formMeta?.companyName || 'HR'}.`}
          </p>
        </div>
      </div>
    );
  }

  if (errorMsg && !formMeta) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-3xl p-8 text-center space-y-4 shadow-2xl">
          <AlertTriangle className="h-12 w-12 text-rose-400 mx-auto" />
          <h1 className="text-xl font-extrabold">Link Unavailable</h1>
          <p className="text-xs text-slate-300">{errorMsg}</p>
        </div>
      </div>
    );
  }

  if (formMeta?.requiresAuth) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 border-t-4 border-t-indigo-500 rounded-3xl p-7 space-y-5 shadow-2xl">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center mx-auto">
              <Lock className="h-6 w-6" />
            </div>
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">{formMeta.companyName}</Badge>
            <h1 className="text-xl font-extrabold text-white">{formMeta.formTitle}</h1>
            <p className="text-xs text-slate-400">
              Sign in with the candidate email and password sent to you by HR to unlock your verification form.
            </p>
          </div>

          <form onSubmit={handleCandidateLogin} className="space-y-3 text-xs">
            <div className="space-y-1">
              <label className="font-bold text-slate-300">Candidate Email</label>
              <Input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="candidate@example.com"
                className="bg-slate-950 border-slate-800 text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="font-bold text-slate-300">BGV Password</label>
              <Input
                type="password"
                required
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Enter password from HR email"
                className="bg-slate-950 border-slate-800 text-white"
              />
            </div>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300">{errorMsg}</div>
            )}
            <Button type="submit" disabled={isLoggingIn} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-5 rounded-xl">
              {isLoggingIn ? 'Verifying...' : 'Unlock BGV Form'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const fields: any[] = Array.isArray(formMeta?.fields) ? formMeta.fields : [];

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-slate-900 border border-slate-800 border-t-4 border-t-indigo-500 rounded-3xl p-6 space-y-3 shadow-xl">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <Badge className="bg-indigo-500/20 text-indigo-300 border-indigo-500/30">
              <ShieldCheck className="h-3.5 w-3.5 mr-1" /> {formMeta.companyName}
            </Badge>
            <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Expires {new Date(formMeta.expiresAt).toLocaleDateString()}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-white">{formMeta.formTitle}</h1>
          <p className="text-xs text-slate-400">
            Candidate: <strong className="text-slate-200">{formMeta.candidateName}</strong> ({formMeta.candidateEmail})
          </p>

          {formMeta.status === 'Partially_ReRequested' && (
            <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-200 space-y-1">
              <p className="font-bold">HR Re-Submission Request</p>
              <p>{formMeta.reRequestNote || 'Please re-submit only the requested fields below.'}</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          {fields.map((field) => {
            const hasErr = Boolean(fieldErrors[field.key]);
            return (
              <div
                key={field.key}
                id={`bgv-field-${field.key}`}
                className={`bg-slate-900 rounded-2xl p-5 space-y-2.5 border transition-colors ${
                  hasErr ? 'border-rose-500 ring-1 ring-rose-500/60 bg-rose-950/20' : 'border-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-white">
                    {field.label} {field.required && <span className="text-rose-400">*</span>}
                  </label>
                  <Badge variant="outline" className="text-[10px] border-slate-700 text-slate-400">{field.section}</Badge>
                </div>

                {field.type === 'file' ? (
                  <label
                    className={`flex items-center justify-between gap-3 p-3.5 rounded-xl border border-dashed cursor-pointer transition-colors ${
                      hasErr
                        ? 'border-rose-500 bg-rose-950/30'
                        : files[field.key]
                          ? 'border-emerald-500/60 bg-emerald-950/20'
                          : 'border-slate-700 bg-slate-950/60 hover:border-indigo-500'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 text-xs text-slate-300">
                      {files[field.key] ? (
                        <FileCheck2 className="h-4 w-4 text-emerald-400" />
                      ) : (
                        <Upload className="h-4 w-4 text-indigo-400" />
                      )}
                      <span>{files[field.key]?.name || 'Choose PDF, JPG, or PNG (Max 10MB)'}</span>
                    </div>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png,.webp"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          setFiles((prev) => ({ ...prev, [field.key]: f }));
                          setFieldErrors((prev) => {
                            const next = { ...prev };
                            delete next[field.key];
                            return next;
                          });
                        }
                      }}
                      className="hidden"
                    />
                  </label>
                ) : (
                  <Input
                    type={field.type === 'date' ? 'date' : 'text'}
                    value={textValues[field.key] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setTextValues((prev) => {
                        const next = { ...prev, [field.key]: val };
                        if (typeof window !== 'undefined') {
                          try {
                            localStorage.setItem(`bgv_draft_${token}`, JSON.stringify(next));
                          } catch {}
                        }
                        return next;
                      });
                      if (val.trim()) {
                        setFieldErrors((prev) => {
                          const next = { ...prev };
                          delete next[field.key];
                          return next;
                        });
                      }
                    }}
                    placeholder={`Enter ${field.label}`}
                    className={`bg-slate-950 text-white text-xs ${hasErr ? 'border-rose-500 focus-visible:ring-rose-500' : 'border-slate-800'}`}
                  />
                )}

                {hasErr && (
                  <p className="text-[11px] font-semibold text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {fieldErrors[field.key]}
                  </p>
                )}
              </div>
            );
          })}

          {errorMsg && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/40 text-xs text-rose-300 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="flex justify-end pt-2">
            <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-8 py-5 rounded-xl text-xs">
              {isSubmitting ? 'Uploading & Submitting...' : 'Submit BGV Details'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
