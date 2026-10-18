import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageInterface } from './storage.interface';
import * as fs from 'fs/promises';
import * as path from 'path';

@Injectable()
export class LocalStorageProvider implements StorageInterface {
  private readonly logger = new Logger(LocalStorageProvider.name);
  private readonly baseUploadPath: string;

  constructor(private readonly config: ConfigService) {
    const rawPath =
      this.config.get<string>('storage.localPath') ||
      process.env.STORAGE_LOCAL_PATH ||
      './uploads';
    this.baseUploadPath = path.isAbsolute(rawPath) ? rawPath : path.resolve(process.cwd(), rawPath);

    this.logger.log(`Initialized LocalStorageProvider at: ${this.baseUploadPath}`);

    // Ensure base upload directory exists synchronously / on bootstrap
    fs.mkdir(this.baseUploadPath, { recursive: true }).catch((err) => {
      this.logger.warn(`Failed to create base upload directory: ${err.message}`);
    });
  }

  async uploadFile(fileBuffer: Buffer, filePath: string, mimeType: string): Promise<string> {
    const normalizedRelative = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
    const fullPath = path.join(this.baseUploadPath, normalizedRelative);
    const directory = path.dirname(fullPath);

    await fs.mkdir(directory, { recursive: true });
    await fs.writeFile(fullPath, fileBuffer);

    this.logger.log(`Successfully stored file to local disk: ${fullPath} (${fileBuffer.length} bytes)`);
    return normalizedRelative;
  }

  async downloadFile(filePath: string): Promise<Buffer> {
    let cleanPath = filePath.replace(/\\/g, '/');
    if (cleanPath.includes('/files/download/')) {
      cleanPath = cleanPath.substring(cleanPath.indexOf('/files/download/') + '/files/download/'.length);
    }
    cleanPath = cleanPath.replace(/^\/+/, '');

    const fullPath = path.isAbsolute(cleanPath)
      ? cleanPath
      : path.resolve(this.baseUploadPath, cleanPath);

    // Prevent directory traversal
    if (!fullPath.startsWith(this.baseUploadPath)) {
      throw new Error('Access denied: Path traversal detected');
    }

    return fs.readFile(fullPath);
  }

  async deleteFile(filePath: string): Promise<void> {
    let cleanPath = filePath.replace(/\\/g, '/');
    if (cleanPath.includes('/files/download/')) {
      cleanPath = cleanPath.substring(cleanPath.indexOf('/files/download/') + '/files/download/'.length);
    }
    cleanPath = cleanPath.replace(/^\/+/, '');

    const fullPath = path.isAbsolute(cleanPath)
      ? cleanPath
      : path.resolve(this.baseUploadPath, cleanPath);

    if (!fullPath.startsWith(this.baseUploadPath)) {
      throw new Error('Access denied: Path traversal detected');
    }

    try {
      await fs.unlink(fullPath);
      this.logger.log(`Deleted local file: ${fullPath}`);
    } catch (e: any) {
      if (e.code !== 'ENOENT') {
        throw e;
      }
    }
  }

  async getPresignedUrl(filePath: string, expirySeconds = 3600): Promise<string> {
    const rawPrefix = this.config.get<string>('app.apiPrefix', 'api/v1') || 'api/v1';
    const prefix = rawPrefix.replace(/^\/+|\/+$/g, '');
    const normalizedRelative = filePath.replace(/\\/g, '/').replace(/^\/+/, '');

    // Allow configuring a public base URL for downloads (e.g. https://hrms.payvit.in or https://api.payvit.in)
    const publicUrl =
      this.config.get<string>('storage.publicUrl') ||
      process.env.STORAGE_PUBLIC_URL ||
      process.env.APP_URL ||
      process.env.BACKEND_URL ||
      process.env.PUBLIC_URL;

    if (publicUrl && publicUrl.trim()) {
      const cleanBase = publicUrl.trim().replace(/\/+$/, '');
      return `${cleanBase}/${prefix}/files/download/${normalizedRelative}`;
    }

    // Default to root-relative path (e.g. /api/v1/files/download/portal-documents/...)
    // This dynamically resolves against the current host/protocol/port in any browser environment
    // without hardcoding localhost or breaking on live VPS.
    return `/${prefix}/files/download/${normalizedRelative}`;
  }
}

