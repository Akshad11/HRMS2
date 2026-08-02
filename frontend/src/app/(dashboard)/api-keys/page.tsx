'use client';

import React, { useState } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { ConfirmationDialog } from '@/components/shared/ConfirmationDialog';
import { useApiKeys, useCreateApiKeyMutation, useRevokeApiKeyMutation } from '@/hooks/queries';
import { ApiKey } from '@/services/ApiKeyService';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Key, Plus, Trash2, ShieldAlert, Copy, Check, EyeOff } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

export default function ApiKeysPage() {
  const addToast = useNotificationStore((state) => state.addToast);

  const { data: keys = [], isLoading } = useApiKeys();
  const createApiKey = useCreateApiKeyMutation();
  const revokeApiKey = useRevokeApiKeyMutation();

  // Create state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [selectedScopes, setSelectedScopes] = useState<string[]>(['monitoring.read']);
  const [newlyCreatedKey, setNewlyCreatedKey] = useState<string | null>(null);
  const [hasCopied, setHasCopied] = useState(false);

  // Revoke state
  const [isRevokeOpen, setIsRevokeOpen] = useState(false);
  const [revokingKey, setRevokingKey] = useState<ApiKey | null>(null);

  const handleGenerateKey = async () => {
    if (!keyName) return;
    try {
      const result = await createApiKey.mutateAsync({ name: keyName, scopes: selectedScopes });
      setNewlyCreatedKey(result.rawKey || result.secretMask);
      setKeyName('');
      setSelectedScopes(['monitoring.read']);
      addToast({
        type: 'success',
        title: 'Key Generated',
        message: 'The new API key has been securely created.',
      });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Generation Failed', message: err.message });
    }
  };

  const handleRevokeKey = async () => {
    if (!revokingKey) return;
    try {
      await revokeApiKey.mutateAsync(revokingKey.id);
      addToast({
        type: 'success',
        title: 'Key Revoked',
        message: `API token for "${revokingKey.name}" is now inactive.`,
      });
      setIsRevokeOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Revocation Failed', message: err.message });
    }
  };

  const handleCopyKey = () => {
    if (!newlyCreatedKey) return;
    navigator.clipboard.writeText(newlyCreatedKey);
    setHasCopied(true);
    addToast({ type: 'info', title: 'Copied to Clipboard', message: 'API key copied.' });
    setTimeout(() => setHasCopied(false), 2000);
  };

  const toggleScope = (scope: string) => {
    if (selectedScopes.includes(scope)) {
      setSelectedScopes(selectedScopes.filter((s) => s !== scope));
    } else {
      setSelectedScopes([...selectedScopes, scope]);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
        <div className="h-96 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-lg" />
      </div>
    );
  }

  const availableScopes = ['monitoring.read', 'tenant.read', 'tenant.write', 'system.health', 'audit.read'];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Developer API Credentials"
        description="Provision platform access keys, assign granular access scopes, and revoke active developer tokens."
        actions={
          <Button onClick={() => { setNewlyCreatedKey(null); setIsCreateOpen(true); }}>
            <Plus className="mr-2 h-4 w-4" />
            Provision API Key
          </Button>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left keys list */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border bg-card p-6 shadow-sm">
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="min-w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-900/50 text-slate-500 font-bold uppercase tracking-wider border-b border-border">
                  <tr>
                    <th className="p-3 w-1/3">Client Description Name</th>
                    <th className="p-3">Secret Mask</th>
                    <th className="p-3">Scopes Granted</th>
                    <th className="p-3">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border text-slate-800 dark:text-slate-200">
                  {keys.map((key) => (
                    <tr key={key.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20">
                      <td className="p-3 font-bold flex items-center gap-2">
                        <Key className="h-4 w-4 text-slate-400 shrink-0" />
                        {key.name}
                      </td>
                      <td className="p-3 font-mono text-muted-foreground">{key.secretMask}</td>
                      <td className="p-3">
                        <div className="flex gap-1 flex-wrap">
                          {key.scopes.map((scope) => (
                            <Badge key={scope} variant="outline" className="text-[9px]">
                              {scope}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant={key.status === 'Active' ? 'success' : 'secondary'}>{key.status}</Badge>
                      </td>
                      <td className="p-3 text-right">
                        {key.status === 'Active' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                            onClick={() => {
                              setRevokingKey(key);
                              setIsRevokeOpen(true);
                            }}
                            title="Revoke Key"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        {/* Right Info panels */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                <ShieldAlert className="h-4.5 w-4.5 text-red-500" />
                API Security Policies
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                API keys possess system and tenant levels authorization depending on their assigned scopes matrix.
              </p>
              <p>
                Always treat these keys as sensitive password credentials. Avoid committing raw strings to repositories.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Create Key Modal */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm" onClick={() => setIsCreateOpen(false)} />
          <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-xl z-10 p-6 space-y-4 animate-in fade-in zoom-in-95 duration-150 text-xs text-foreground">
            <div className="space-y-1">
              <h3 className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="h-4.5 w-4.5 text-primary" />
                Provision Access Key
              </h3>
              <p className="text-xs text-muted-foreground">Assign scopes limits to client token.</p>
            </div>

            {newlyCreatedKey ? (
              <div className="space-y-4 pt-2">
                <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-250 dark:border-amber-900/40 rounded-lg flex gap-2.5 text-amber-800 dark:text-amber-400">
                  <EyeOff className="h-5 w-5 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Save this credential key!</span>
                    For security reasons, it cannot be displayed again.
                  </div>
                </div>

                <div className="flex gap-2 items-center">
                  <Input
                    value={newlyCreatedKey}
                    readOnly
                    className="font-mono text-sm bg-slate-50 dark:bg-slate-900 border-border select-all pr-10 text-foreground"
                  />
                  <Button variant="outline" size="icon" onClick={handleCopyKey} title="Copy key">
                    {hasCopied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  </Button>
                </div>

                <div className="flex justify-end pt-2">
                  <Button size="sm" onClick={() => setIsCreateOpen(false)}>
                    Close
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase">Key Identifier Name</label>
                  <Input
                    placeholder="e.g. Datadog Analytics Integration"
                    value={keyName}
                    onChange={(e) => setKeyName(e.target.value)}
                    required
                    className="text-sm bg-card border-border"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground uppercase">Permissions Scopes Matrix</label>
                  <div className="grid grid-cols-2 gap-2 mt-1">
                    {availableScopes.map((scope) => (
                      <label key={scope} className="flex items-center gap-2 cursor-pointer py-1 select-none">
                        <input
                          type="checkbox"
                          checked={selectedScopes.includes(scope)}
                          onChange={() => toggleScope(scope)}
                          className="rounded border-slate-350 text-primary focus:ring-primary h-4 w-4 shrink-0"
                        />
                        <span className="font-mono text-[10px] text-muted-foreground">{scope}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <Button variant="outline" size="sm" onClick={() => setIsCreateOpen(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" onClick={handleGenerateKey} disabled={!keyName}>
                    Generate Token
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Revoke confirmation */}
      <ConfirmationDialog
        isOpen={isRevokeOpen}
        onClose={() => setIsRevokeOpen(false)}
        onConfirm={handleRevokeKey}
        title="Revoke API Key"
        description={`Are you absolutely sure you want to revoke access credentials for "${revokingKey?.name}"? External client systems using this key will immediately receive HTTP 401 Unauthorized errors.`}
        confirmText="Revoke Access Key"
        type="danger"
      />
    </div>
  );
}
