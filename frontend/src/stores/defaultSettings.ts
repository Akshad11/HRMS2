import { PlatformSettings } from '../types/settings';

export const DEFAULT_SETTINGS: PlatformSettings = {
  branding: {
    appName: 'Rostryx Admin',
    appLogo: '🛡️',
    favicon: '🛡️',
    primaryColor: '#4f46e5', // Indigo 600
    secondaryColor: '#0f172a', // Slate 900
    accentColor: '#06b6d4', // Cyan 500
    sidebarLogo: '🛡️',
    sidebarWidth: 260,
    companyName: 'Rostryx',
    supportEmail: 'support@rostryx.in',
    footerText: '© 2026 Rostryx. All rights reserved.',
    loginBackground: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
    loginLogo: '🛡️',
    dashboardLogo: '🛡️',
    typography: 'Inter',
    borderRadius: 'lg',
    buttonStyle: 'rounded',
    loaderStyle: 'pulse',
  },
  security: {
    mfaRequired: false,
    sessionTimeout: 30,
    passwordMinLength: 8,
    passwordRequireSpecial: true,
    failedAttemptsLockout: 5,
    ipAllowlist: [],
    encryptionAlgorithm: 'AES-256-GCM',
    keyRotationIntervalDays: 90,
    lastRotationDate: '2026-06-01',
  },
  storage: {
    provider: 'local',
    bucketName: 'rostryx-hrms-storage',
    region: 'us-east-1',
    endpoint: 'http://localhost:9000',
    maxUploadSizeMb: 50,
  },
  monitoring: {
    logRetentionDays: 30,
    metricsIntervalSeconds: 5,
    sentryDsn: '',
    prometheusEnabled: false,
  },
  notifications: {
    emailNotifications: true,
    slackNotifications: false,
    webhookUrl: '',
    systemAlertsEmail: 'alerts@rostryx.in',
  },
  mail: {
    smtpHost: 'smtp.mailtrap.io',
    smtpPort: 2525,
    smtpUser: 'rostryx_smtp',
    smtpSender: 'noreply@rostryx.in',
  },
  licenseDefaults: {
    defaultPlan: 'Starter',
    maxTenantsLimit: 100,
    trialDurationDays: 14,
  },
  localization: {
    language: 'en-US',
    timezone: 'UTC',
    currency: 'USD',
    dateFormat: 'yyyy-MM-dd',
  },
  featureFlags: {
    enableMfa: true,
    enableSso: false,
    enableAuditLogs: true,
    enableStorageLimits: true,
    enableAdvancedReporting: false,
  },
};
