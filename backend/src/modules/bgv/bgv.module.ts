import { Module } from '@nestjs/common';
import { BgvController, PublicBgvController } from './bgv.controller';
import { BgvService } from './bgv.service';
import { DatabaseModule } from '../../database/database.module';
import { EncryptionModule } from '../../infrastructure/encryption/encryption.module';

@Module({
  imports: [DatabaseModule, EncryptionModule],
  controllers: [BgvController, PublicBgvController],
  providers: [BgvService],
  exports: [BgvService],
})
export class BgvModule {}
