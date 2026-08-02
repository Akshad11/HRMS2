'use client';

import React, { useState, useEffect } from 'react';
import { PageHeader } from '@/components/shared/PageHeader';
import { Tabs } from '@/components/shared/Tabs';
import { useSettingsStore } from '@/stores/useSettingsStore';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Paintbrush, Globe, Mail, Flag, Server, Save, RotateCcw } from 'lucide-react';
import { useNotificationStore } from '@/stores/useNotificationStore';
import { AuditService } from '@/services/AuditService';

import { DEFAULT_SETTINGS } from '@/stores/defaultSettings';

export default function SettingsPage() {
  const settings = useSettingsStore((state) => state.settings);
  const updateSettingGroup = useSettingsStore((state) => state.updateSettingGroup);
  const resetSettings = useSettingsStore((state) => state.resetSettings);
  const addToast = useNotificationStore((state) => state.addToast);

  const [activeTab, setActiveTab] = useState('branding');
  const [isSaving, setIsSaving] = useState(false);

  // local form states
  const [appName, setAppName] = useState('');
  const [appLogo, setAppLogo] = useState('');
  const [primaryColor, setPrimaryColor] = useState('');
  const [secondaryColor, setSecondaryColor] = useState('');
  const [accentColor, setAccentColor] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [footerText, setFooterText] = useState('');
  const [borderRadius, setBorderRadius] = useState<'none' | 'sm' | 'md' | 'lg' | 'full'>('md');
  const [typography, setTypography] = useState<'Inter' | 'Outfit' | 'Roboto' | 'system'>('Inter');

  const [smtpHost, setSmtpHost] = useState('');
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState('');
  const [smtpSender, setSmtpSender] = useState('');

  const [language, setLanguage] = useState('en-US');
  const [timezone, setTimezone] = useState('UTC');
  const [currency, setCurrency] = useState('USD');
  const [dateFormat, setDateFormat] = useState('yyyy-MM-dd');

  const [featureFlags, setFeatureFlags] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const b = settings?.branding || DEFAULT_SETTINGS.branding;
    const m = settings?.mail || DEFAULT_SETTINGS.mail;
    const l = settings?.localization || DEFAULT_SETTINGS.localization;
    const f = settings?.featureFlags || DEFAULT_SETTINGS.featureFlags;

    setAppName(b.appName ?? DEFAULT_SETTINGS.branding.appName);
    setAppLogo(b.appLogo ?? DEFAULT_SETTINGS.branding.appLogo);
    setPrimaryColor(b.primaryColor ?? DEFAULT_SETTINGS.branding.primaryColor);
    setSecondaryColor(b.secondaryColor ?? DEFAULT_SETTINGS.branding.secondaryColor);
    setAccentColor(b.accentColor ?? DEFAULT_SETTINGS.branding.accentColor);
    setCompanyName(b.companyName ?? DEFAULT_SETTINGS.branding.companyName);
    setSupportEmail(b.supportEmail ?? DEFAULT_SETTINGS.branding.supportEmail);
    setFooterText(b.footerText ?? DEFAULT_SETTINGS.branding.footerText);
    setBorderRadius(b.borderRadius ?? DEFAULT_SETTINGS.branding.borderRadius);
    setTypography(b.typography ?? DEFAULT_SETTINGS.branding.typography);

    setSmtpHost(m.smtpHost ?? DEFAULT_SETTINGS.mail.smtpHost);
    setSmtpPort(m.smtpPort ?? DEFAULT_SETTINGS.mail.smtpPort);
    setSmtpUser(m.smtpUser ?? DEFAULT_SETTINGS.mail.smtpUser);
    setSmtpSender(m.smtpSender ?? DEFAULT_SETTINGS.mail.smtpSender);

    setLanguage(l.language ?? DEFAULT_SETTINGS.localization.language);
    setTimezone(l.timezone ?? DEFAULT_SETTINGS.localization.timezone);
    setCurrency(l.currency ?? DEFAULT_SETTINGS.localization.currency);
    setDateFormat(l.dateFormat ?? DEFAULT_SETTINGS.localization.dateFormat);

    setFeatureFlags(f ?? DEFAULT_SETTINGS.featureFlags);
  }, [settings]);

  const handleSaveGroup = async (group: string, updates: any) => {
    setIsSaving(true);
    try {
      await updateSettingGroup(group as any, updates);
      addToast({
        type: 'success',
        title: 'Settings Saved',
        message: `Platform configurations for ${group} saved successfully.`,
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Save Failed',
        message: err.message || 'Failed to save settings group.',
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetSettings = async () => {
    try {
      await resetSettings();
      addToast({
        type: 'info',
        title: 'Settings Reset',
        message: 'Platform configurations reverted to system defaults.',
      });
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Reset Failed',
        message: err.message || 'Failed to reset settings to default.',
      });
    }
  };

  const handleFeatureFlagToggle = (key: string) => {
    const updated = { ...featureFlags, [key]: !featureFlags[key] };
    setFeatureFlags(updated);
    handleSaveGroup('featureFlags', updated);
  };

  const tabList = [
    { id: 'branding', label: 'Branding & Aesthetics', icon: Paintbrush },
    { id: 'localization', label: 'Localization Settings', icon: Globe },
    { id: 'smtp', label: 'SMTP Mail Configurations', icon: Mail },
    { id: 'featureflags', label: 'Feature Flags Center', icon: Flag },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Platform Configuration"
        description="Establish platform-wide limits, modify themes, enable backend feature toggles, and align SMTP servers."
        actions={
          <Button variant="outline" size="sm" onClick={handleResetSettings} className="text-xs font-bold text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Reset Defaults
          </Button>
        }
      />

      <Tabs tabs={tabList} activeTab={activeTab} onChange={setActiveTab} />

      {activeTab === 'branding' && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase tracking-wider">Console Branding parameters</CardTitle>
            <CardDescription>Changes apply instantly to headers, sidebar, titles, and logo indicators.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveGroup('branding', {
                  appName,
                  appLogo,
                  primaryColor,
                  secondaryColor,
                  accentColor,
                  companyName,
                  supportEmail,
                  footerText,
                  borderRadius,
                  typography,
                });
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Application Title</label>
                  <Input value={appName} onChange={(e) => setAppName(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">App Brand Icon / Emoji</label>
                  <Input value={appLogo} onChange={(e) => setAppLogo(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Primary Accent Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="h-9 w-10 border border-border rounded cursor-pointer" />
                    <Input value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} required className="bg-card border-border font-mono text-sm" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Secondary Header Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} className="h-9 w-10 border border-border rounded cursor-pointer" />
                    <Input value={secondaryColor} onChange={(e) => setSecondaryColor(e.target.value)} required className="bg-card border-border font-mono text-sm" />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Vibrant Highlight Color</label>
                  <div className="flex gap-2 items-center">
                    <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="h-9 w-10 border border-border rounded cursor-pointer" />
                    <Input value={accentColor} onChange={(e) => setAccentColor(e.target.value)} required className="bg-card border-border font-mono text-sm" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Global Typography Style</label>
                  <select
                    value={typography}
                    onChange={(e: any) => setTypography(e.target.value)}
                    className="w-full text-sm bg-card border border-border rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  >
                    <option value="Inter">Inter (Sleek Professional)</option>
                    <option value="Outfit">Outfit (Modern Clean)</option>
                    <option value="Roboto">Roboto (Technical Standard)</option>
                    <option value="system">System (Default system-ui)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Button Radius Trim</label>
                  <select
                    value={borderRadius}
                    onChange={(e: any) => setBorderRadius(e.target.value)}
                    className="w-full text-sm bg-card border border-border rounded-lg p-2.5 focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                  >
                    <option value="none">None (Angular Slate)</option>
                    <option value="sm">Small (2px Trim)</option>
                    <option value="md">Medium (4px Trim)</option>
                    <option value="lg">Large (8px Standard)</option>
                    <option value="full">Full (Round pill)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-border pt-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Registered Company Name</label>
                  <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">General Support Mail</label>
                  <Input value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Footer Copyright Notice</label>
                  <Input value={footerText} onChange={(e) => setFooterText(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  <Save className="mr-1.5 h-4 w-4" />
                  {isSaving ? 'Applying branding adjustments...' : 'Save aesthetics'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'localization' && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase tracking-wider font-extrabold">Regional & Locale parameters</CardTitle>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveGroup('localization', { language, timezone, currency, dateFormat });
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Standard Language / Translation</label>
                  <select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-full text-sm bg-card border border-border rounded-lg p-2.5 text-foreground">
                    <option value="en-US">English (United States)</option>
                    <option value="es-ES">Spanish (Spain)</option>
                    <option value="fr-FR">French (France)</option>
                    <option value="de-DE">German (Germany)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Global System Timezone</label>
                  <select value={timezone} onChange={(e) => setTimezone(e.target.value)} className="w-full text-sm bg-card border border-border rounded-lg p-2.5 text-foreground">
                    <option value="UTC">Coordinated Universal Time (UTC)</option>
                    <option value="America/New_York">Eastern Standard Time (EST)</option>
                    <option value="Europe/London">Greenwich Mean Time (GMT)</option>
                    <option value="Asia/Kolkata">Indian Standard Time (IST)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">Default Currency Unit</label>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full text-sm bg-card border border-border rounded-lg p-2.5 text-foreground">
                    <option value="USD">United States Dollar ($)</option>
                    <option value="EUR">Euro (€)</option>
                    <option value="GBP">Pound Sterling (£)</option>
                    <option value="INR">Indian Rupee (₹)</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground block mb-1.5">System Date Format</label>
                  <select value={dateFormat} onChange={(e) => setDateFormat(e.target.value)} className="w-full text-sm bg-card border border-border rounded-lg p-2.5 text-foreground">
                    <option value="yyyy-MM-dd">YYYY-MM-DD (Standard)</option>
                    <option value="dd-MM-yyyy">DD-MM-YYYY</option>
                    <option value="MM/dd/yyyy">MM/DD/YYYY</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  <Save className="mr-1.5 h-4 w-4" />
                  Save locale settings
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'smtp' && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase tracking-wider">SMTP Server Settings</CardTitle>
            <CardDescription>Setup details to execute system triggers and automated password reset workflows.</CardDescription>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSaveGroup('mail', { smtpHost, smtpPort: Number(smtpPort), smtpUser, smtpSender });
              }}
              className="space-y-4 text-xs"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">SMTP Host Server Address</label>
                  <Input value={smtpHost} onChange={(e) => setSmtpHost(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">SMTP Server Port</label>
                  <Input type="number" value={smtpPort} onChange={(e) => setSmtpPort(Number(e.target.value))} required className="bg-card border-border text-sm" />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">SMTP Username / API Key</label>
                  <Input value={smtpUser} onChange={(e) => setSmtpUser(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
                <div className="space-y-1.5">
                  <label className="font-bold text-muted-foreground">Default Sender Email</label>
                  <Input type="email" value={smtpSender} onChange={(e) => setSmtpSender(e.target.value)} required className="bg-card border-border text-sm" />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button type="submit" disabled={isSaving} className="font-bold">
                  <Save className="mr-1.5 h-4 w-4" />
                  Save SMTP profile
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {activeTab === 'featureflags' && (
        <Card className="border-border bg-card shadow-sm">
          <CardHeader>
            <CardTitle className="text-sm font-bold uppercase tracking-wider">Feature Flags Center</CardTitle>
            <CardDescription>Toggle beta capabilities or license restriction filters across standard templates.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 text-xs select-none">
            {Object.keys(featureFlags).map((flag) => (
              <div key={flag} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900 border border-border rounded-xl">
                <div>
                  <p className="font-bold text-foreground font-mono">{flag}</p>
                  <p className="text-muted-foreground text-[10px]">
                    {flag === 'enableMfa' ? 'Enable Multi-Factor authentications across all nodes.' :
                     flag === 'enableSso' ? 'Active SSO/SAML workspace overrides.' :
                     flag === 'enableAuditLogs' ? 'Record timeline events across platform controllers.' :
                     flag === 'enableStorageLimits' ? 'Enforce limits on files uploading sizes.' :
                     'Toggle advanced telemetry modules in dashboard panels.'}
                  </p>
                </div>
                <button
                  onClick={() => handleFeatureFlagToggle(flag)}
                  className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 ${
                    featureFlags[flag] ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                      featureFlags[flag] ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

    </div>
  );
}
