import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
  UseGuards,
  Body,
  Req,
  Res,
  Inject,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { STORAGE_PROVIDER_TOKEN } from './storage-provider.factory';
import { StorageInterface } from './storage.interface';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';
import * as path from 'path';

function formatBytes(bytes: number, decimals = 1) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case '.pdf':
      return 'application/pdf';
    case '.png':
      return 'image/png';
    case '.jpg':
    case '.jpeg':
      return 'image/jpeg';
    case '.docx':
      return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    case '.doc':
      return 'application/msword';
    case '.xlsx':
      return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    case '.csv':
      return 'text/csv';
    case '.txt':
      return 'text/plain';
    default:
      return 'application/octet-stream';
  }
}

@Controller('files')
@UseGuards(JwtAuthGuard)
export class FilesController {
  constructor(
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageInterface,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }))
  async uploadFile(
    @CurrentUser() user: any,
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded. Please provide a file field.');
    }

    const effectiveTenantId = user?.tenantId;
    if (!effectiveTenantId && !user?.isRootSeed) {
      throw new ForbiddenException('Tenant context is required to upload files.');
    }

    const safeSubFolder = (folder || 'documents')
      .replace(/\.\./g, '')
      .replace(/^\/+|\/+$/g, '');

    const targetFolder = effectiveTenantId
      ? safeSubFolder.startsWith(`tenants/${effectiveTenantId}`)
        ? safeSubFolder
        : `tenants/${effectiveTenantId}/${safeSubFolder}`
      : safeSubFolder;

    const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
    const uniqueFileName = `${Date.now()}-${sanitizedFilename}`;
    const relativeStoragePath = `${targetFolder}/${uniqueFileName}`;

    await this.storageProvider.uploadFile(file.buffer, relativeStoragePath, file.mimetype);
    const fileUrl = await this.storageProvider.getPresignedUrl(relativeStoragePath);

    return {
      fileUrl: normalizeFileUrl(fileUrl),
      filePath: relativeStoragePath,
      fileName: file.originalname,
      fileSize: formatBytes(file.size),
      mimeType: file.mimetype,
    };
  }

  @Get('download/*')
  async downloadFile(@CurrentUser() user: any, @Req() req: Request, @Res() res: Response) {
    const rawPath = req.params[0] || (req.url.split('/files/download/')[1] || '').split('?')[0];
    if (!rawPath) {
      throw new BadRequestException('File path must be provided');
    }

    const decodedPath = decodeURIComponent(rawPath);
    if (decodedPath.includes('..')) {
      throw new ForbiddenException('Invalid file path.');
    }

    if (!user?.isRootSeed) {
      const allowedTenantPrefix =
        user?.tenantId &&
        (decodedPath.startsWith(`tenants/${user.tenantId}/`) || decodedPath.startsWith(`bgv/${user.tenantId}/`));
      if (!allowedTenantPrefix) {
        throw new ForbiddenException('Access denied: file belongs to another tenant or restricted scope.');
      }
    }

    try {
      const fileBuffer = await this.storageProvider.downloadFile(decodedPath);
      const mimeType = getMimeType(decodedPath);
      const filename = path.basename(decodedPath);

      res.setHeader('Content-Type', mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${filename}"`);
      res.setHeader('Content-Length', fileBuffer.length);
      return res.send(fileBuffer);
    } catch (err: any) {
      if (err.code === 'ENOENT') {
        throw new NotFoundException(`File not found at: ${decodedPath}`);
      }
      throw new BadRequestException(`Failed to retrieve file: ${err.message}`);
    }
  }
}
