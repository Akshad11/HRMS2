import { registerAs } from '@nestjs/config';

export interface EncryptionConfig {
  secretKey: string;
}

export default registerAs('encryption', (): EncryptionConfig => ({
  secretKey: process.env.ENCRYPTION_SECRET_KEY || '00112233445566778899aabbccddeeff00112233445566778899aabbccddeeff', // 64 chars hex string (32 bytes)
}));
