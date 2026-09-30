import { Module, Global } from '@nestjs/common';
import { LocalStorageProvider } from './local-storage.provider';
import { S3StorageProvider } from './s3-storage.provider';
import { StorageProviderFactory, STORAGE_PROVIDER_TOKEN } from './storage-provider.factory';
import { FilesController } from './files.controller';

@Global()
@Module({
  controllers: [FilesController],
  providers: [
    LocalStorageProvider,
    S3StorageProvider,
    StorageProviderFactory,
    {
      provide: STORAGE_PROVIDER_TOKEN,
      useFactory: (factory: StorageProviderFactory) => factory.getProvider(),
      inject: [StorageProviderFactory],
    },
  ],
  exports: [STORAGE_PROVIDER_TOKEN],
})
export class StorageModule {}
