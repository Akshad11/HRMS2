import { registerAs } from '@nestjs/config';

export interface StorageConfig {
  provider: 'local' | 's3' | 'r2' | 'minio';
  localPath: string;
  publicUrl?: string;
  s3: {
    bucket: string;
    region: string;
    endpoint?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
  };
}

export default registerAs('storage', (): StorageConfig => ({
  provider: (process.env.STORAGE_PROVIDER as any) || 'local',
  localPath: process.env.STORAGE_LOCAL_PATH || './uploads',
  publicUrl:
    process.env.STORAGE_PUBLIC_URL ||
    process.env.APP_URL ||
    process.env.BACKEND_URL ||
    process.env.PUBLIC_URL ||
    undefined,
  s3: {
    bucket: process.env.STORAGE_S3_BUCKET || '',
    region: process.env.STORAGE_S3_REGION || 'us-east-1',
    endpoint: process.env.STORAGE_S3_ENDPOINT || undefined,
    accessKeyId: process.env.STORAGE_S3_ACCESS_KEY_ID || undefined,
    secretAccessKey: process.env.STORAGE_S3_SECRET_ACCESS_KEY || undefined,
  },
}));
