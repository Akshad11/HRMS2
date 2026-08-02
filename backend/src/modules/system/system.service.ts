import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class SystemService {
  private readonly dataDir = path.join(process.cwd(), 'data');
  private readonly settingsFile = path.join(this.dataDir, 'settings.json');
  private readonly apiKeysFile = path.join(this.dataDir, 'api-keys.json');
  private readonly backupsFile = path.join(this.dataDir, 'backups.json');
  private readonly plansFile = path.join(this.dataDir, 'plans.json');

  constructor() {
    this.ensureDirectoryAndFilesExist();
  }

  private ensureDirectoryAndFilesExist() {
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }

    // Default settings
    if (!fs.existsSync(this.settingsFile)) {
      const defaultSettings = {
        branding: {
          appName: 'Aegis Admin Console',
          companyName: 'Aegis Platforms Group',
          appLogo: '🛡️',
          footerText: '© 2026 Aegis Platforms Group. All rights reserved.',
          supportEmail: 'support@aegis.com',
          primaryColor: '#4f46e5',
          secondaryColor: '#0f172a',
          accentColor: '#f59e0b',
          radius: '0.5rem',
          sidebarWidth: 260,
        },
        smtp: {
          host: 'smtp.mailtrap.io',
          port: 2525,
          user: 'smtp_user',
          secure: false,
        },
        notifications: {
          emailNotifications: true,
          slackNotifications: false,
          webhookUrl: '',
          systemAlertsEmail: 'alerts@aegis.com',
        },
        storage: {
          provider: 'local',
          bucketName: 'aegis-tenant-vault',
          region: 'us-east-1',
          endpoint: '',
          maxUploadSizeMb: 50,
        },
        featureFlags: {
          enableMfa: true,
          enableSso: false,
          enableAuditLogs: true,
          enableStorageLimits: true,
          enableReports: true,
        },
      };
      fs.writeFileSync(this.settingsFile, JSON.stringify(defaultSettings, null, 2));
    }

    // Default API keys
    if (!fs.existsSync(this.apiKeysFile)) {
      const defaultKeys = [
        {
          id: 'key_1',
          name: 'Prometheus Telemetry Client',
          secretMask: 'aegis_live_****3u8x',
          scopes: ['monitoring.read', 'system.health'],
          status: 'Active',
          createdAt: new Date().toISOString(),
        },
        {
          id: 'key_2',
          name: 'Vercel Deployment Webhook',
          secretMask: 'aegis_live_****m491',
          scopes: ['tenant.read'],
          status: 'Active',
          createdAt: new Date().toISOString(),
        },
      ];
      fs.writeFileSync(this.apiKeysFile, JSON.stringify(defaultKeys, null, 2));
    }

    // Default backups
    if (!fs.existsSync(this.backupsFile)) {
      const defaultBackups = [
        {
          id: 'bk_1',
          fileName: 'backup_prod_db_v1.0.sql',
          size: '124.5 MB',
          type: 'Automated',
          status: 'Success',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          id: 'bk_2',
          fileName: 'backup_prod_db_v1.1.sql',
          size: '125.8 MB',
          type: 'Automated',
          status: 'Success',
          createdAt: new Date().toISOString(),
        },
      ];
      fs.writeFileSync(this.backupsFile, JSON.stringify(defaultBackups, null, 2));
    }

    // Default plans
    if (!fs.existsSync(this.plansFile)) {
      const defaultPlans = [
        { id: 'starter', name: 'Starter Plan', price: '$49/mo', maxTenants: 5, maxUsers: 10, maxStorageGb: 10, features: ['MFA Auth', 'Base Support'], activeTenants: 45 },
        { id: 'professional', name: 'Professional Plan', price: '$199/mo', maxTenants: 50, maxUsers: 100, maxStorageGb: 500, features: ['MFA Auth', 'SSO Access', 'API Access'], activeTenants: 120 },
        { id: 'enterprise', name: 'Enterprise Plan', price: 'Custom', maxTenants: 500, maxUsers: 1000, maxStorageGb: 5000, features: ['All Features', 'Premium Support', 'Audit Exports'], activeTenants: 85 }
      ];
      fs.writeFileSync(this.plansFile, JSON.stringify(defaultPlans, null, 2));
    }
  }

  // 1. Settings Methods
  getSettings() {
    return JSON.parse(fs.readFileSync(this.settingsFile, 'utf-8'));
  }

  updateSettings(data: any) {
    const current = this.getSettings();
    const updated = {
      ...current,
      ...data,
      branding: { ...current.branding, ...data.branding },
      smtp: { ...current.smtp, ...data.smtp },
      notifications: { ...current.notifications, ...data.notifications },
      storage: { ...current.storage, ...data.storage },
      featureFlags: { ...current.featureFlags, ...data.featureFlags },
    };
    fs.writeFileSync(this.settingsFile, JSON.stringify(updated, null, 2));
    return updated;
  }

  // 2. API Keys Methods
  getApiKeys() {
    return JSON.parse(fs.readFileSync(this.apiKeysFile, 'utf-8'));
  }

  createApiKey(name: string, scopes: string[]) {
    const keys = this.getApiKeys();
    const newKeyString = 'aegis_live_' + Math.random().toString(36).substring(2) + Math.random().toString(36).substring(2);
    const masked = `aegis_live_****${newKeyString.substring(newKeyString.length - 4)}`;
    
    const newKeyObj = {
      id: 'key_' + Math.random().toString(36).substring(2, 9),
      name,
      secretMask: newKeyString, // For mock compatibility we display the key on first copy
      scopes,
      status: 'Active',
      createdAt: new Date().toISOString(),
    };

    keys.push(newKeyObj);
    fs.writeFileSync(this.apiKeysFile, JSON.stringify(keys, null, 2));

    return { ...newKeyObj, secretMask: newKeyString }; // Return raw secret once
  }

  revokeApiKey(id: string) {
    const keys = this.getApiKeys();
    const updated = keys.map((k: any) => {
      if (k.id === id) {
        return { ...k, status: 'Revoked' };
      }
      return k;
    });
    fs.writeFileSync(this.apiKeysFile, JSON.stringify(updated, null, 2));
    return true;
  }

  // 3. Backups Methods
  getBackups() {
    return JSON.parse(fs.readFileSync(this.backupsFile, 'utf-8'));
  }

  triggerBackup(type: string = 'Manual') {
    const backups = this.getBackups();
    const newBackup = {
      id: 'bk_' + Math.random().toString(36).substring(2, 9),
      fileName: `backup_manual_db_${Date.now()}.sql`,
      size: `${(Math.random() * 5 + 120).toFixed(1)} MB`,
      type,
      status: 'Success',
      createdAt: new Date().toISOString(),
    };
    backups.push(newBackup);
    fs.writeFileSync(this.backupsFile, JSON.stringify(backups, null, 2));
    return newBackup;
  }

  deleteBackup(id: string) {
    const backups = this.getBackups();
    const filtered = backups.filter((b: any) => b.id !== id);
    fs.writeFileSync(this.backupsFile, JSON.stringify(filtered, null, 2));
    return true;
  }

  // 4. Monitoring Metrics
  getMonitoringMetrics() {
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const cpu = Math.floor(Math.random() * 25) + 10; // 10-35%
    const ram = Math.floor(Math.random() * 10) + 60; // 60-70%
    const dbPool = Math.floor(Math.random() * 8) + 15; // 15-23 connections
    const redisLatency = Math.floor(Math.random() * 4) + 1; // 1-5ms

    return {
      time,
      cpu,
      ram,
      dbPool,
      redisLatency,
    };
  }

  // 5. License Plans Methods
  getPlans() {
    return JSON.parse(fs.readFileSync(this.plansFile, 'utf-8'));
  }

  updatePlanLimits(id: string, updates: any) {
    const plans = this.getPlans();
    const updated = plans.map((p: any) => {
      if (p.id === id) {
        return { ...p, ...updates };
      }
      return p;
    });
    fs.writeFileSync(this.plansFile, JSON.stringify(updated, null, 2));
    return updated.find((p: any) => p.id === id);
  }

  createCustomPlan(planData: any) {
    const plans = this.getPlans();
    const newPlan = {
      ...planData,
      id: 'pl_' + Math.random().toString(36).substring(2, 9),
      activeTenants: 0,
    };
    plans.push(newPlan);
    fs.writeFileSync(this.plansFile, JSON.stringify(plans, null, 2));
    return newPlan;
  }
}
