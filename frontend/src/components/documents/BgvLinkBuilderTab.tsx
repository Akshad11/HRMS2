'use client';

import React, { useState, useEffect } from 'react';
import { CompanyApiService } from '@/services/CompanyApiService';
import apiClient from '@/lib/api-client';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { resolveFileUrl } from '@/lib/file-url';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Link2,
  Plus,
  Copy,
  Mail,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  FileText,
  ExternalLink,
  X,
  Ban,
  FolderPlus,
  History,
  AlertTriangle,
  Download,
} from 'lucide-react';

interface BgvFieldDef {
  key: string;
  label: string;
  type: 'text' | 'date' | 'file';
  section: string;
  required: boolean;
  active: boolean;
}

const PRESET_INDIA_KYC: BgvFieldDef[] = [
  { key: 'full_name', label: 'Full Legal Name (as per Aadhaar/PAN)', type: 'text', section: 'Identity', required: true, active: true },
  { key: 'dob', label: 'Date of Birth', type: 'date', section: 'Identity', required: true, active: true },
  { key: 'pan_number', label: 'PAN Number', type: 'text', section: 'Identity', required: true, active: true },
  { key: 'pan_card_file', label: 'PAN Card Scan (PDF/Image)', type: 'file', section: 'Identity', required: true, active: true },
  { key: 'aadhaar_file', label: 'Aadhaar Card Masked Copy (PDF/Image)', type: 'file', section: 'Identity', required: true, active: true },
  { key: 'current_address', label: 'Current Residential Address', type: 'text', section: 'Address', required: true, active: true },
  { key: 'degree_certificate', label: 'Highest Education Degree / Marksheet', type: 'file', section: 'Education', required: true, active: true },
  { key: 'prev_company_name', label: 'Previous Employer Name', type: 'text', section: 'Employment', required: false, active: true },
  { key: 'relieving_letter', label: 'Previous Relieving / Experience Letter', type: 'file', section: 'Employment', required: false, active: true },
  { key: 'bank_passbook', label: 'Cancelled Cheque / Bank Passbook', type: 'file', section: 'Bank', required: true, active: true },
];

export function BgvLinkBuilderTab() {
  const addToast = useNotificationStore((state) => state.addToast);
  const [links, setLinks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);

  // Builder state
  const [candidateName, setCandidateName] = useState('');
  const [candidateEmail, setCandidateEmail] = useState('');
  const [candidatePassword, setCandidatePassword] = useState('');
  const [createdCreds, setCreatedCreds] = useState<{ url: string; email: string; password: string } | null>(null);
  const [formTitle, setFormTitle] = useState('Background Verification & KYC Form');
  const [expiresInDays, setExpiresInDays] = useState(7);
  const [sendEmail, setSendEmail] = useState(true);
  const [fields, setFields] = useState<BgvFieldDef[]>(PRESET_INDIA_KYC);
  const [customField, setCustomField] = useState({ label: '', type: 'file' as 'text' | 'date' | 'file', section: 'Custom', required: true });
  const [isCreating, setIsCreating] = useState(false);

  // Review / Submissions Modal state
  const [reviewData, setReviewData] = useState<any>(null);
  const [activeVersion, setActiveVersion] = useState<number | null>(null);
  const [selectedReRequestKeys, setSelectedReRequestKeys] = useState<string[]>([]);
  const [reRequestNote, setReRequestNote] = useState('');
  const [isReRequesting, setIsReRequesting] = useState(false);
  const [isSavingVault, setIsSavingVault] = useState(false);
  const [docPreview, setDocPreview] = useState<{
    url?: string;
    fileName: string;
    mimeType: string;
    error?: string;
    loading?: boolean;
  } | null>(null);

  const closeDocPreview = () => {
    if (docPreview?.url) URL.revokeObjectURL(docPreview.url);
    setDocPreview(null);
  };

  const handleOpenDocument = async (sub: any) => {
    const resolved = resolveFileUrl(sub.fileUrl);
    setDocPreview({
      fileName: sub.fileName || 'BGV Document',
      mimeType: sub.mimeType || 'application/octet-stream',
      loading: true,
    });
    try {
      // Strip leading /api/v1 if apiClient baseURL already includes /api/v1
      const reqPath = resolved.startsWith('/api/v1/') ? resolved.replace(/^\/api\/v1/, '') : resolved;
      const res = await apiClient.get(reqPath, { responseType: 'blob' });
      const blob = res.data as Blob;
      const mime = sub.mimeType || blob.type || 'application/octet-stream';
      const blobUrl = URL.createObjectURL(new Blob([blob], { type: mime }));
      setDocPreview({
        url: blobUrl,
        fileName: sub.fileName || 'BGV Document',
        mimeType: mime,
        loading: false,
      });
    } catch (err: any) {
      let errText = err?.response?.data?.message || err?.message || 'Unable to load document.';
      if (err?.response?.data instanceof Blob) {
        try {
          const parsed = JSON.parse(await err.response.data.text());
          errText = parsed?.message || errText;
        } catch {}
      }
      setDocPreview({
        fileName: sub.fileName || 'BGV Document',
        mimeType: sub.mimeType || '',
        error: errText,
        loading: false,
      });
    }
  };

  const loadLinks = async () => {
    setLoading(true);
    try {
      const data = await CompanyApiService.getBgvLinks();
      setLinks(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLinks();
  }, []);

  const handleAddCustomField = () => {
    if (!customField.label.trim()) return;
    const key = customField.label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') + '_' + Date.now().toString().slice(-3);
    setFields([...fields, { key, label: customField.label.trim(), type: customField.type, section: customField.section || 'Custom', required: customField.required, active: true }]);
    setCustomField({ label: '', type: 'file', section: 'Custom', required: true });
  };

  const handleCreateLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await CompanyApiService.createBgvLink({
        candidateName,
        candidateEmail,
        candidatePassword: candidatePassword.trim() || undefined,
        formTitle,
        formSchema: fields.filter((f) => f.active),
        expiresInDays,
        sendEmail,
        appOrigin: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      addToast({
        type: 'success',
        title: 'BGV Link Created',
        message: res.emailSent ? `Link & password emailed to ${candidateEmail}.` : `Link & password generated! Copy credentials below.`,
      });
      if (res.candidateUrl && res.candidatePassword) {
        setCreatedCreds({ url: res.candidateUrl, email: candidateEmail, password: res.candidatePassword });
      }
      setIsBuilderOpen(false);
      setCandidateName('');
      setCandidateEmail('');
      setCandidatePassword('');
      loadLinks();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Creation Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsCreating(false);
    }
  };

  const openSubmissions = async (linkId: string) => {
    try {
      const data = await CompanyApiService.getBgvSubmissions(linkId);
      setReviewData(data);
      const latestVer = data?.versions?.[0]?.version ?? null;
      setActiveVersion(latestVer);
      setSelectedReRequestKeys([]);
      setReRequestNote('');
    } catch (err: any) {
      addToast({ type: 'error', title: 'Load Failed', message: err.response?.data?.message || err.message });
    }
  };

  const handleReRequest = async () => {
    if (!reviewData?.link?.id || selectedReRequestKeys.length === 0) return;
    setIsReRequesting(true);
    try {
      const res = await CompanyApiService.reRequestBgvFields(reviewData.link.id, {
        fieldKeys: selectedReRequestKeys,
        reason: reRequestNote || 'Please re-submit clearer details/documents for the selected fields.',
        extendDays: 5,
      });
      addToast({
        type: 'success',
        title: 'Re-Request Sent',
        message: `Requested ${selectedReRequestKeys.length} field(s) again.${res.emailSent ? ' Email dispatched to candidate.' : ' Copy link from table to share.'}`,
      });
      await openSubmissions(reviewData.link.id);
      loadLinks();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Re-Request Failed', message: err.response?.data?.message || err.message });
    } finally {
      setIsReRequesting(false);
    }
  };

  const handleSaveToVault = async (subId?: string) => {
    if (!reviewData?.link?.id) return;
    setIsSavingVault(true);
    try {
      const res = await CompanyApiService.saveBgvToVault(reviewData.link.id, subId);
      addToast({
        type: 'success',
        title: 'Saved to Document Vault',
        message: `${res.savedCount} BGV document(s) saved under "BGV Candidate Verification Docs" in the Document Vault.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save to Vault Failed',
        message: err.response?.data?.message || err.message,
      });
    } finally {
      setIsSavingVault(false);
    }
  };

  const displayedSubmissions =
    reviewData?.versions?.find((v: any) => v.version === activeVersion)?.items ||
    reviewData?.submissions ||
    [];

  return (
    <div className="space-y-6 text-foreground">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border border-border rounded-2xl p-5 shadow-xs">
        <div>
          <h3 className="text-base font-extrabold text-foreground flex items-center gap-2">
            <Link2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400" /> Customized BGV Link Builder (HR Operations)
          </h3>
          <p className="text-xs text-muted-foreground mt-0.5">
            Create Google-Forms-style BGV & KYC links, email candidates, manage expiries/documents, view multi-version responses, and save verified docs to the Document Vault.
          </p>
        </div>
        <Button onClick={() => setIsBuilderOpen(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs gap-2">
          <Plus className="h-4 w-4" /> Create BGV Link
        </Button>
      </div>

      {/* Generated Credentials Banner */}
      {createdCreds && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-300 dark:border-emerald-500/30 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="space-y-0.5">
            <p className="font-bold text-emerald-700 dark:text-emerald-400">Candidate BGV Credentials Ready</p>
            <p className="font-mono text-foreground break-all">
              URL: {createdCreds.url} • Email: {createdCreds.email} • Password: <strong>{createdCreds.password}</strong>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                navigator.clipboard?.writeText(`BGV Link: ${createdCreds.url}\nEmail: ${createdCreds.email}\nPassword: ${createdCreds.password}`);
                addToast({ type: 'success', title: 'Copied', message: 'Link & credentials copied.' });
              }}
              className="h-8 text-xs font-bold gap-1 text-foreground"
            >
              <Copy className="h-3.5 w-3.5" /> Copy All
            </Button>
            <button onClick={() => setCreatedCreds(null)} className="text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          </div>
        </div>
      )}

      {/* Links List */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-muted text-muted-foreground uppercase text-[10px] font-bold">
              <tr>
                <th className="p-3.5">Candidate</th>
                <th className="p-3.5">Form & Fields</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5">Expires</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {loading ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">Loading BGV links...</td></tr>
              ) : links.length === 0 ? (
                <tr><td colSpan={5} className="p-8 text-center text-muted-foreground">No BGV links created yet. Click &ldquo;Create BGV Link&rdquo; to invite a candidate.</td></tr>
              ) : (
                links.map((l) => (
                  <tr key={l.id} className="hover:bg-muted/40">
                    <td className="p-3.5">
                      <p className="font-bold text-foreground">{l.candidateName}</p>
                      <p className="text-[11px] font-mono text-muted-foreground">{l.candidateEmail}</p>
                      {l.candidatePassword && (
                        <p className="text-[10px] font-mono text-indigo-600 dark:text-indigo-400 font-semibold">Pass: {l.candidatePassword}</p>
                      )}
                    </td>
                    <td className="p-3.5">
                      <p className="font-semibold text-foreground">{l.formTitle}</p>
                      <p className="text-[10px] text-muted-foreground">
                        {Array.isArray(l.formSchema) ? l.formSchema.length : 0} fields • {l.submissionsCount} submitted ({l.verifiedCount} verified)
                      </p>
                    </td>
                    <td className="p-3.5">
                      <Badge className={
                        l.status === 'Completed' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300 border-none' :
                        l.status === 'Submitted' ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300 border-none' :
                        l.status === 'Partially_ReRequested' ? 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300 border-none' :
                        l.status === 'Revoked' || l.status === 'Expired' ? 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-300 border-none' :
                        'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300 border-none'
                      }>
                        {l.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="p-3.5 font-mono text-[11px] text-muted-foreground">
                      {new Date(l.expiresAt).toLocaleDateString()}
                    </td>
                    <td className="p-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5 flex-wrap">
                        {l.candidateUrl && (
                          <Button
                            size="sm"
                            variant="outline"
                            title="Copy Candidate Link"
                            onClick={() => {
                              navigator.clipboard?.writeText(l.candidateUrl);
                              addToast({ type: 'success', title: 'Copied', message: 'Candidate BGV link copied to clipboard.' });
                            }}
                            className="h-7 px-2 text-[11px] text-foreground"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          title="Resend Email & Unlock Re-Submission"
                          onClick={async () => {
                            const r = await CompanyApiService.sendBgvLinkEmail(l.id);
                            addToast({
                              type: r.emailSent ? 'success' : 'info',
                              title: r.emailSent ? 'Email Resent & Link Unlocked' : 'Link Unlocked for Re-Submission',
                              message: r.emailSent ? `Resent to ${l.candidateEmail}. Candidate can submit a new version.` : `${r.reason} Link is unlocked for re-submission.`,
                            });
                            loadLinks();
                          }}
                          className="h-7 px-2 text-[11px] text-foreground"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          title="Extend Expiry +7 Days"
                          onClick={async () => {
                            await CompanyApiService.updateBgvLink(l.id, { extendDays: 7 });
                            addToast({ type: 'success', title: 'Extended', message: 'Link expiry extended by 7 days.' });
                            loadLinks();
                          }}
                          className="h-7 px-2 text-[11px] gap-1 text-foreground"
                        >
                          <Clock className="h-3 w-3" /> +7d
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => openSubmissions(l.id)}
                          className="h-7 px-2.5 text-[11px] bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                        >
                          Review ({l.submissionsCount})
                        </Button>
                        {l.status !== 'Revoked' && (
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Revoke Link"
                            onClick={async () => {
                              await CompanyApiService.updateBgvLink(l.id, { status: 'Revoked' });
                              loadLinks();
                            }}
                            className="h-7 px-2 text-amber-600 dark:text-amber-400"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          title="Delete Link"
                          onClick={async () => {
                            if (!confirm(`Delete BGV link for ${l.candidateName}?`)) return;
                            await CompanyApiService.deleteBgvLink(l.id);
                            loadLinks();
                          }}
                          className="h-7 px-2 text-rose-600 dark:text-rose-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE LINK BUILDER MODAL */}
      {isBuilderOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card text-foreground border border-border rounded-3xl p-6 w-full max-w-2xl space-y-5 shadow-2xl my-8">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-extrabold text-foreground">Create Customized BGV Candidate Link</h3>
              <button onClick={() => setIsBuilderOpen(false)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
            </div>

            <form onSubmit={handleCreateLink} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Candidate Full Name *</label>
                  <Input value={candidateName} onChange={(e) => setCandidateName(e.target.value)} placeholder="Priya Sharma" className="bg-background text-foreground" required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Candidate Email *</label>
                  <Input type="email" value={candidateEmail} onChange={(e) => setCandidateEmail(e.target.value)} placeholder="priya@example.com" className="bg-background text-foreground" required />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Login Password (Optional)</label>
                  <Input value={candidatePassword} onChange={(e) => setCandidatePassword(e.target.value)} placeholder="Leave blank to auto-generate" className="bg-background text-foreground" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Form Title</label>
                  <Input value={formTitle} onChange={(e) => setFormTitle(e.target.value)} className="bg-background text-foreground" />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-foreground">Link Expiry (Days)</label>
                  <select
                    value={expiresInDays}
                    onChange={(e) => setExpiresInDays(Number(e.target.value))}
                    className="w-full h-10 rounded-md border border-border bg-background text-foreground px-3 text-xs"
                  >
                    <option value={3}>3 Days</option>
                    <option value={7}>7 Days (Recommended)</option>
                    <option value={14}>14 Days</option>
                    <option value={30}>30 Days</option>
                  </select>
                </div>
              </div>

              {/* Field Customizer */}
              <div className="space-y-2">
                <label className="font-bold text-foreground block">Customize Form Fields & Documents ({fields.filter((f) => f.active).length} selected)</label>
                <div className="max-h-52 overflow-y-auto border border-border rounded-xl p-3 space-y-2 bg-muted/30">
                  {fields.map((f, idx) => (
                    <div key={f.key} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-card border border-border/60">
                      <label className="flex items-center gap-2 cursor-pointer flex-1">
                        <input
                          type="checkbox"
                          checked={f.active}
                          onChange={(e) => {
                            const copy = [...fields];
                            copy[idx] = { ...f, active: e.target.checked };
                            setFields(copy);
                          }}
                        />
                        <span className="font-semibold text-foreground">{f.label}</span>
                        <Badge variant="outline" className="text-[10px] text-foreground">{f.type}</Badge>
                      </label>
                      <label className="flex items-center gap-1 text-[11px] text-muted-foreground cursor-pointer">
                        <input
                          type="checkbox"
                          checked={f.required}
                          onChange={(e) => {
                            const copy = [...fields];
                            copy[idx] = { ...f, required: e.target.checked };
                            setFields(copy);
                          }}
                        />
                        Required
                      </label>
                    </div>
                  ))}
                </div>

                {/* Add Custom Field */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <Input
                    value={customField.label}
                    onChange={(e) => setCustomField({ ...customField, label: e.target.value })}
                    placeholder="Add custom field (e.g. UAN Passbook)"
                    className="flex-1 min-w-[180px] bg-background text-foreground"
                  />
                  <select
                    value={customField.type}
                    onChange={(e) => setCustomField({ ...customField, type: e.target.value as any })}
                    className="h-10 rounded-md border border-border bg-background text-foreground px-2 text-xs"
                  >
                    <option value="file">File Upload</option>
                    <option value="text">Text Input</option>
                    <option value="date">Date</option>
                  </select>
                  <Button type="button" variant="outline" onClick={handleAddCustomField} className="font-bold text-foreground">
                    + Add Field
                  </Button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} />
                <span className="font-semibold text-foreground">Send invitation email to candidate immediately (via Tenant SMTP)</span>
              </label>

              <div className="flex justify-end gap-2 pt-3 border-t border-border">
                <Button type="button" variant="outline" onClick={() => setIsBuilderOpen(false)} className="text-foreground">Cancel</Button>
                <Button type="submit" disabled={isCreating} className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold px-6">
                  {isCreating ? 'Creating...' : 'Create & Generate Link'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SUBMISSIONS REVIEW, MULTI-VERSION HISTORY & SAVE TO VAULT MODAL */}
      {reviewData && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-card text-foreground border border-border rounded-3xl p-6 w-full max-w-3xl space-y-5 shadow-2xl my-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
              <div>
                <h3 className="text-base font-extrabold text-foreground">BGV Submissions — {reviewData.link.candidateName}</h3>
                <p className="text-xs text-muted-foreground">{reviewData.link.candidateEmail} • Status: {reviewData.link.status}</p>
              </div>
              <div className="flex items-center gap-2">
                {displayedSubmissions.some((s: any) => s.fieldType === 'file' && s.fileUrl) && (
                  <Button
                    size="sm"
                    disabled={isSavingVault}
                    onClick={() => handleSaveToVault()}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold gap-1.5"
                  >
                    <FolderPlus className="h-3.5 w-3.5" /> {isSavingVault ? 'Saving...' : 'Save All Docs to Vault'}
                  </Button>
                )}
                <button onClick={() => setReviewData(null)} className="text-muted-foreground hover:text-foreground"><X className="h-5 w-5" /></button>
              </div>
            </div>

            {/* Multi-Version Selector */}
            {Array.isArray(reviewData.versions) && reviewData.versions.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                  <History className="h-3.5 w-3.5" /> Submission Versions:
                </span>
                {reviewData.versions.map((v: any, idx: number) => (
                  <button
                    key={v.version}
                    type="button"
                    onClick={() => setActiveVersion(v.version)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition-colors ${
                      activeVersion === v.version
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-muted/50 text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    v{v.version}{idx === 0 ? ' (Latest)' : ''} • {new Date(v.submittedAt).toLocaleString()}
                  </button>
                ))}
              </div>
            )}

            <div className="max-h-96 overflow-y-auto space-y-2.5 text-xs">
              {displayedSubmissions.length === 0 ? (
                <p className="p-8 text-center text-muted-foreground">Candidate has not submitted details yet.</p>
              ) : (
                displayedSubmissions.map((sub: any) => (
                  <div key={sub.id} className="p-3.5 rounded-xl border border-border bg-muted/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        title="Select for Re-Request"
                        checked={selectedReRequestKeys.includes(sub.fieldKey)}
                        onChange={(e) => {
                          setSelectedReRequestKeys((prev) =>
                            e.target.checked ? [...prev, sub.fieldKey] : prev.filter((k) => k !== sub.fieldKey),
                          );
                        }}
                        className="mt-1"
                      />
                      <div>
                        <p className="font-bold text-foreground flex items-center gap-2">
                          {sub.fieldLabel}
                          <Badge variant="outline" className="text-[10px] text-foreground">{sub.reviewStatus}</Badge>
                        </p>
                        {sub.fieldType === 'file' && sub.fileUrl ? (
                          <div className="flex items-center gap-3 mt-1">
                            <button
                              type="button"
                              onClick={() => handleOpenDocument(sub)}
                              className="text-indigo-600 dark:text-indigo-400 hover:underline font-mono text-[11px] flex items-center gap-1 font-semibold"
                            >
                              <FileText className="h-3.5 w-3.5" /> {sub.fileName || 'View Document'} <ExternalLink className="h-3 w-3" />
                            </button>
                            <button
                              type="button"
                              disabled={isSavingVault}
                              onClick={() => handleSaveToVault(sub.id)}
                              className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline flex items-center gap-1"
                            >
                              <FolderPlus className="h-3 w-3" /> Save to Vault
                            </button>
                          </div>
                        ) : (
                          <p className="font-mono text-foreground mt-1">{sub.textValue || '—'}</p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await CompanyApiService.verifyBgvSubmission(sub.id, 'Verified');
                          await openSubmissions(reviewData.link.id);
                          loadLinks();
                        }}
                        className="h-7 px-2 text-[11px] text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Verify
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          await CompanyApiService.verifyBgvSubmission(sub.id, 'Rejected', 'Document unclear or invalid');
                          await openSubmissions(reviewData.link.id);
                          loadLinks();
                        }}
                        className="h-7 px-2 text-[11px] text-amber-600 dark:text-amber-400 border-amber-500/30"
                      >
                        <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Delete Document / Submission"
                        onClick={async () => {
                          await CompanyApiService.deleteBgvSubmission(sub.id);
                          addToast({ type: 'info', title: 'Deleted', message: `${sub.fieldLabel} removed.` });
                          await openSubmissions(reviewData.link.id);
                          loadLinks();
                        }}
                        className="h-7 px-2 text-rose-600 dark:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Selective 1-2 Field Re-Request Bar */}
            {displayedSubmissions.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-500/10 border border-amber-300 dark:border-amber-500/30 space-y-3 text-xs">
                <p className="font-bold text-amber-800 dark:text-amber-300">
                  Selective Re-Request ({selectedReRequestKeys.length} field(s) checked above)
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <Input
                    value={reRequestNote}
                    onChange={(e) => setReRequestNote(e.target.value)}
                    placeholder="Reason (e.g. PAN scan is blurry, please re-upload clear PDF)"
                    className="flex-1 bg-background text-foreground"
                  />
                  <Button
                    disabled={selectedReRequestKeys.length === 0 || isReRequesting}
                    onClick={handleReRequest}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {isReRequesting ? 'Sending...' : `Re-Request Selected (${selectedReRequestKeys.length})`}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* DOCUMENT PREVIEW & ERROR MODAL */}
      {docPreview && (
        <div className="fixed inset-0 z-[60] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-card text-foreground border border-border rounded-3xl p-6 w-full max-w-3xl space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="h-5 w-5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <h3 className="text-sm font-extrabold text-foreground truncate">{docPreview.fileName}</h3>
              </div>
              <div className="flex items-center gap-2">
                {docPreview.url && (
                  <a
                    href={docPreview.url}
                    download={docPreview.fileName}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                  >
                    <Download className="h-3.5 w-3.5" /> Download
                  </a>
                )}
                <button onClick={closeDocPreview} className="text-muted-foreground hover:text-foreground">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {docPreview.loading && (
              <div className="p-12 text-center text-xs text-muted-foreground font-mono">
                Loading encrypted document securely...
              </div>
            )}

            {docPreview.error && (
              <div className="p-6 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 text-center space-y-3">
                <AlertTriangle className="h-10 w-10 text-rose-600 dark:text-rose-400 mx-auto" />
                <p className="text-sm font-bold text-rose-800 dark:text-rose-300">Unable to Open Document</p>
                <p className="text-xs text-rose-700 dark:text-rose-200">{docPreview.error}</p>
                <Button size="sm" variant="outline" onClick={closeDocPreview} className="text-foreground">
                  Close
                </Button>
              </div>
            )}

            {docPreview.url && !docPreview.loading && !docPreview.error && (
              <div className="rounded-2xl overflow-hidden border border-border bg-muted/20 flex items-center justify-center max-h-[70vh]">
                {docPreview.mimeType.startsWith('image/') ? (
                  <img src={docPreview.url} alt={docPreview.fileName} className="max-h-[68vh] w-auto object-contain" />
                ) : (
                  <iframe src={docPreview.url} title={docPreview.fileName} className="w-full h-[68vh]" />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
