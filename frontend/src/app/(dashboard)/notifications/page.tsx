'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Save, Bell, MessageSquare, Mail, Webhook } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

export default function NotificationsPage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const addToast = useNotificationStore((state) => state.addToast);

  const notifications = settings?.notifications || DEFAULT_SETTINGS.notifications;

  const [emailNotifications, setEmailNotifications] = useState(notifications.emailNotifications ?? DEFAULT_SETTINGS.notifications.emailNotifications);
  const [slackNotifications, setSlackNotifications] = useState(notifications.slackNotifications ?? DEFAULT_SETTINGS.notifications.slackNotifications);
  const [webhookUrl, setWebhookUrl] = useState(notifications.webhookUrl ?? DEFAULT_SETTINGS.notifications.webhookUrl);
  const [systemAlertsEmail, setSystemAlertsEmail] = useState(notifications.systemAlertsEmail ?? DEFAULT_SETTINGS.notifications.systemAlertsEmail);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const n = settings?.notifications || DEFAULT_SETTINGS.notifications;
    setEmailNotifications(n.emailNotifications ?? DEFAULT_SETTINGS.notifications.emailNotifications);
    setSlackNotifications(n.slackNotifications ?? DEFAULT_SETTINGS.notifications.slackNotifications);
    setWebhookUrl(n.webhookUrl ?? DEFAULT_SETTINGS.notifications.webhookUrl);
    setSystemAlertsEmail(n.systemAlertsEmail ?? DEFAULT_SETTINGS.notifications.systemAlertsEmail);
  }, [settings]);

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    const updates = {
      emailNotifications,
      slackNotifications,
      webhookUrl,
      systemAlertsEmail,
    };

    setTimeout(() => {
      const oldVal = settings.notifications;
      updateSettingGroup('notifications', updates);

      AuditService.logEvent({
        action: 'NOTIFICATION_SETTINGS_UPDATED',
        user: 'admin@system.com',
        target: 'Global Alert Dispatcher',
        oldValues: JSON.stringify(oldVal),
        newValues: JSON.stringify(updates),
      });

      addToast({
        type: 'success',
        title: 'Dispatch Rules Applied',
        message: 'Notification filters and webhooks updated successfully.',
      });
      setIsSaving(false);
    }, 400);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Alerts & Notifications"
        description="Establish global system-wide warning logs routing, hook in Slack webhooks, and map administrator emails."
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left config form */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleSaveNotifications}>
            <Card className="border-border bg-card shadow-sm">
              <CardHeader>
                <CardTitle className="text-sm font-bold uppercase tracking-wider flex items-center gap-1.5 text-foreground">
                  <Bell className="h-4.5 w-4.5 text-primary" />
                  Global Warning Dispatcher
                </CardTitle>
                <CardDescription>Determine alert filters and active recipient addresses.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5 text-xs">
                
                {/* Checkboxes */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-border rounded-xl">
                    <div className="flex items-center gap-3">
                      <Mail className="h-5 w-5 text-slate-400 shrink-0" />
                      <div>
                        <p className="font-bold text-foreground">Enable Automated System Emails</p>
                        <p className="text-muted-foreground text-[10px]">Dispatch security failure warnings directly to system administrators.</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={emailNotifications}
                      onChange={(e) => setEmailNotifications(e.target.checked)}
                      className="rounded border-slate-350 text-primary focus:ring-primary h-4.5 w-4.5 shrink-0 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-border rounded-xl">
                    <div className="flex items-center gap-3">
                      <MessageSquare className="h-5 w-5 text-slate-400 shrink-0" />
                      <div>
                        <p className="font-bold text-foreground">Enable Slack Integration Alerts</p>
                        <p className="text-muted-foreground text-[10px]">Push high-risk alerts directly to Slack support channels.</p>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={slackNotifications}
                      onChange={(e) => setSlackNotifications(e.target.checked)}
                      className="rounded border-slate-350 text-primary focus:ring-primary h-4.5 w-4.5 shrink-0 cursor-pointer"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-border pt-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground">Admin Alert Recipient Email</label>
                    <Input
                      type="email"
                      value={systemAlertsEmail}
                      onChange={(e) => setSystemAlertsEmail(e.target.value)}
                      required
                      className="bg-card border-border text-sm"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="font-bold text-muted-foreground flex items-center gap-1">
                      <Webhook className="h-3.5 w-3.5" />
                      Slack Webhook Endpoint URL
                    </label>
                    <Input
                      placeholder="https://hooks.slack.com/services/..."
                      value={webhookUrl}
                      onChange={(e) => setWebhookUrl(e.target.value)}
                      className="bg-card border-border text-sm font-mono"
                    />
                  </div>
                </div>

              </CardContent>
              <CardFooter className="border-t border-border pt-4 flex justify-end shrink-0">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? 'Applying dispatch settings...' : 'Apply rules'}
                </Button>
              </CardFooter>
            </Card>
          </form>
        </div>

        {/* Right Info Pane */}
        <div className="space-y-6">
          <Card className="border-border bg-card">
            <CardHeader>
              <CardTitle className="text-sm font-bold uppercase tracking-wider">Alert Triggers</CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground space-y-3 leading-relaxed">
              <p>
                Notifications are generated automatically upon critical platform actions.
              </p>
              <p>
                <strong>High Priority Alerts:</strong> MFA disablement, database backup failures, root key rotations, and server resource warnings (CPU &gt; 90%).
              </p>
            </CardContent>
          </Card>
        </div>

      </div>

    </div>
  );
}
