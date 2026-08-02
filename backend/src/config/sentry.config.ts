import { registerAs } from '@nestjs/config';

export interface SentryConfig {
  dsn?: string;
  enabled: boolean;
}

export default registerAs('sentry', (): SentryConfig => ({
  dsn: process.env.SENTRY_DSN || undefined,
  enabled: process.env.SENTRY_ENABLED === 'true',
}));
