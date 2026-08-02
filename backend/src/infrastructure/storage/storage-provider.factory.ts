import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageInterface } from './storage.interface';
import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';

@Injectable()
export class StorageProviderFactory {
  constructor(
    private readonly config: ConfigService,
    private readonly localStorage: LocalStorageProvider,
    private readonly s3Storage: S3StorageProvider,
  ) {}

  getProvider(): StorageInterface {
    const provider = this.config.get<string>('storage.provider', 'local');
    switch (provider) {
      case 'local':
        return this.localStorage;
      case 's3':
      case 'minio':
      case 'r2':
        return this.s3Storage;
      default:
        throw new Error(`Unsupported storage provider configuration: ${provider}`);
    }
  }
}
export const STORAGE_PROVIDER_TOKEN = 'StorageInterface';
