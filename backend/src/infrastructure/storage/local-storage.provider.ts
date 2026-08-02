import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageInterface } from './storage.interface';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class LocalStorageProvider implements StorageInterface {
  private readonly baseUploadPath: string;

  constructor(private readonly config: ConfigService) {
    this.baseUploadPath = path.resolve(this.config.get<string>('storage.localPath', './uploads'));
  }

  async uploadFile(fileBuffer: Buffer, filePath: string, mimeType: string): Promise<string> {
    const fullPath = path.join(this.baseUploadPath, filePath);
    const directory = path.dirname(fullPath);
    
    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(fullPath, fileBuffer);
    
    return filePath;
  }

  async downloadFile(filePath: string): Promise<Buffer> {
    const fullPath = path.join(this.baseUploadPath, filePath);
    return fs.readFile(fullPath);
  }

  async deleteFile(filePath: string): Promise<void> {
    const fullPath = path.join(this.baseUploadPath, filePath);
    try {
      await fs.unlink(fullPath);
    } catch (e: any) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
  }

  async getPresignedUrl(filePath: string, expirySeconds = 3600): Promise<string> {
    // For local storage, returns an internal static URL route
    const port = this.config.get<number>('app.port', 5000);
    const prefix = this.config.get<string>('app.apiPrefix', 'api/v1');
    return `http://localhost:${port}/${prefix}/files/download/${filePath}`;
  }
}
