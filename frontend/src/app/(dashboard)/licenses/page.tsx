'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { DrawerForm } from '@/components/shared/DrawerForm';
import { usePlans, useUpdatePlanMutation } from '@/hooks/queries';
import { LicensePlan, LicenseService } from '@/services/LicenseService';
import { useQueryClient } from '@tanstack/react-query';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Check, Edit2, Plus, Sparkles, Layers } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';

export default function LicensesPage() {
  const addToast = useNotificationStore((state) => state.addToast);
  const queryClient = useQueryClient();

  const { data: plans = [], isLoading } = usePlans();
  const updatePlan = useUpdatePlanMutation();

  // Drawer Edit state
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<LicensePlan | null>(null);
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('');
  const [formUsersLimit, setFormUsersLimit] = useState<number>(50);
  const [formStorageLimit, setFormStorageLimit] = useState<number>(50);
  const [formFeatures, setFormFeatures] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const handleOpenCreate = () => {
    setEditingPlan(null);
    setFormName('');
    setFormPrice('$99/mo');
    setFormUsersLimit(50);
    setFormStorageLimit(50);
    setFormFeatures('Basic HR Modules\nEmail Support\nStandard Reports');
    setIsDrawerOpen(true);
  };

  const handleOpenEdit = (plan: LicensePlan) => {
    setEditingPlan(plan);
    setFormName(plan.name);
    setFormPrice(plan.price);
    setFormUsersLimit(plan.maxUsers);
    setFormStorageLimit(plan.maxStorageGb);
    setFormFeatures((plan.features || []).join('\n'));
    setIsDrawerOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName || !formPrice) return;

    setIsSaving(true);
    const parsedFeatures = formFeatures.split('\n').map((f) => f.trim()).filter(Boolean);

    try {
      if (editingPlan) {
        await updatePlan.mutateAsync({
          id: editingPlan.id,
          updates: {
            name: formName,
            price: formPrice,
            maxUsers: Number(formUsersLimit),
            maxStorageGb: Number(formStorageLimit),
            features: parsedFeatures,
          },
        });
        addToast({ type: 'success', title: 'Plan Updated', message: `${formName} limits modified.` });
      } else {
        await LicenseService.createCustomPlan({
          name: formName,
          price: formPrice,
          maxTenants: 10,
          maxUsers: Number(formUsersLimit),
          maxStorageGb: Number(formStorageLimit),
          features: parsedFeatures,
        });
        await queryClient.invalidateQueries({ queryKey: ['plans'] });
        addToast({ type: 'success', title: 'Plan Created', message: `${formName} profile created.` });
      }
      setIsDrawerOpen(false);
    } catch (err: any) {
      addToast({ type: 'error', title: 'Save Failed', message: err.message });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-slate-200 dark:bg-slate-800 animate-pulse rounded" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-72 bg-slate-200 dark:bg-slate-800 animate-pulse rounded-lg" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="License & Plan Settings"
        description="Define standard subscription tiers, adjust database size limits, and update included feature permissions."
        actions={
          <Button onClick={handleOpenCreate}>
            <Plus className="mr-2 h-4 w-4" />
            Create Custom Plan
          </Button>
        }
      />

      {/* Plans list */}
      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((plan) => (
          <Card key={plan.id} className="flex flex-col border-border bg-card shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="pb-4">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg font-bold text-foreground">{plan.name}</CardTitle>
                <Badge variant="outline" className="flex items-center gap-1">
                  <Layers className="h-3 w-3" />
                  {plan.activeTenants} Tenants
                </Badge>
              </div>
              <CardDescription className="text-3xl font-extrabold text-primary mt-2">
                {plan.price}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-4 pt-2">
              <div className="space-y-2 text-xs border-b border-border pb-4">
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Max Users Bound</span>
                  <span className="font-semibold text-foreground">{plan.maxUsers}</span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-muted-foreground">Storage Capability</span>
                  <span className="font-semibold text-foreground">{plan.maxStorageGb} GB</span>
                </div>
              </div>
              <div className="space-y-2 pt-2 text-xs">
                <p className="font-bold text-foreground uppercase tracking-wider text-[10px]">Bundled Features</p>
                <ul className="space-y-1.5">
                  {(plan.features || []).map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-muted-foreground">
                      <Check className="h-4 w-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </CardContent>
            <CardFooter className="border-t border-border pt-4 shrink-0 bg-slate-50 dark:bg-slate-900/20">
              <Button variant="outline" className="w-full text-xs font-bold" onClick={() => handleOpenEdit(plan)}>
                <Edit2 className="mr-1.5 h-3.5 w-3.5" />
                Adjust Limits & Scopes
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* Drawer Editor Panel */}
      <DrawerForm
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title={editingPlan ? `Adjust ${formName}` : 'Create Custom License Plan'}
        description={editingPlan ? 'Modify plan constraints and price bounds.' : 'Define standard quotas for provisioning new nodes.'}
        footer={
          <>
            <Button variant="outline" size="sm" onClick={() => setIsDrawerOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleSavePlan} disabled={isSaving || !formName}>
              {isSaving ? 'Applying modifications...' : 'Apply settings'}
            </Button>
          </>
        }
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Plan Title</label>
              <Input
                placeholder="e.g. Premium"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Price/Period</label>
              <Input
                placeholder="e.g. $499/mo"
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Max Users Capacity</label>
              <Input
                placeholder="e.g. 500"
                type="number"
                value={formUsersLimit}
                onChange={(e) => setFormUsersLimit(Number(e.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Storage Capacity (GB)</label>
              <Input
                placeholder="e.g. 500"
                type="number"
                value={formStorageLimit}
                onChange={(e) => setFormStorageLimit(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1">
              Bundled Features
              <span className="text-[10px] text-slate-400 font-normal normal-case">(One feature per line)</span>
            </label>
            <textarea
              placeholder="e.g. SSO Integration"
              value={formFeatures}
              onChange={(e) => setFormFeatures(e.target.value)}
              rows={6}
              className="w-full text-sm bg-card border border-border rounded-lg p-3 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
            />
          </div>

          <div className="p-4 rounded-xl border border-dashed border-border bg-slate-50 dark:bg-slate-900/40 flex items-center gap-3">
            <Sparkles className="h-6 w-6 text-primary shrink-0" />
            <div className="text-[10px] text-muted-foreground leading-relaxed">
              Updates to pricing or user/storage limits will instantly apply to all future signups under this plan tier. Existing tenants will preserve their parameters until customized or upgraded manually.
            </div>
          </div>

        </div>
      </DrawerForm>

    </div>
  );
}
