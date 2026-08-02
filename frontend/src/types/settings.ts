export interface BrandingSettings {
  appName: string;
  appLogo: string; // url or emoji
  favicon: string;
  primaryColor: string; // hex
  secondaryColor: string; // hex
  accentColor: string; // hex
  sidebarLogo: string;
  sidebarWidth: number;
  companyName: string;
  supportEmail: string;
  footerText: string;
  loginBackground: string;
  loginLogo: string;
  dashboardLogo: string;
  typography: 'Inter' | 'Outfit' | 'Roboto' | 'system';
  borderRadius: 'none' | 'sm' | 'md' | 'lg' | 'full';
  buttonStyle: 'flat' | 'rounded' | 'glass';
  loaderStyle: 'spinner' | 'bar' | 'pulse';
}

export interface SecuritySettings {
  mfaRequired: boolean;
  sessionTimeout: number; // minutes
  passwordMinLength: number;
  passwordRequireSpecial: boolean;
  failedAttemptsLockout: number;
  ipAllowlist: string[];
  encryptionAlgorithm: 'AES-256-GCM' | 'ChaCha20-Poly1305';
  keyRotationIntervalDays: number;
  lastRotationDate: string;
}

export interface StorageSettings {
  provider: 's3' | 'gcs' | 'azure' | 'local';
  bucketName: string;
  region: string;
  endpoint: string;
  maxUploadSizeMb: number;
}

export interface MonitoringSettings {
  logRetentionDays: number;
  metricsIntervalSeconds: number;
  sentryDsn: string;
  prometheusEnabled: boolean;
}

export interface NotificationsSettings {
  emailNotifications: boolean;
  slackNotifications: boolean;
  webhookUrl: string;
  systemAlertsEmail: string;
}

export interface MailSettings {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpSender: string;
}

export interface LicenseDefaults {
  defaultPlan: 'Starter' | 'Professional' | 'Enterprise';
  maxTenantsLimit: number;
  trialDurationDays: number;
}

export interface LocalizationSettings {
  language: string;
  timezone: string;
  currency: string;
  dateFormat: string;
}

export interface PlatformSettings {
  branding: BrandingSettings;
  security: SecuritySettings;
  storage: StorageSettings;
  monitoring: MonitoringSettings;
  notifications: NotificationsSettings;
  mail: MailSettings;
  licenseDefaults: LicenseDefaults;
  localization: LocalizationSettings;
  featureFlags: Record<string, boolean>;
}
