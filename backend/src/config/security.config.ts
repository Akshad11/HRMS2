import { registerAs } from '@nestjs/config';

export interface SecurityConfig {
  rateLimit: {
    ttl: number;
    limit: number;
  };
  helmet: {
    enabled: boolean;
  };
  csrf: {
    enabled: boolean;
  };
  cookieSecret: string;
}

export default registerAs('security', (): SecurityConfig => ({
  rateLimit: {
    ttl: parseInt(process.env.RATE_LIMIT_TTL || '60', 10),
    limit: parseInt(process.env.RATE_LIMIT_LIMIT || '100', 10),
  },
  helmet: {
    enabled: process.env.HELMET_ENABLED !== 'false',
  },
  csrf: {
    enabled: process.env.CSRF_ENABLED === 'true',
  },
  cookieSecret: process.env.COOKIE_SECRET || 'cookie-secret-phrase',
}));
