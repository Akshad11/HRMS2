import {
  Controller,
  Get,
  Post,
  UploadedFile,
  UseInterceptors,
  Body,
  Param,
  Req,
  Res,
  Inject,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request, Response } from 'express';
import { Public } from '../../shared/decorators/public.decorator';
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
export class FilesController {
  constructor(
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageInterface,
  ) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }))
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Body('folder') folder?: string,
    @Body('tenantId') tenantId?: string,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded. Please provide a file field.');
    }

    const targetFolder = folder || (tenantId ? `tenants/${tenantId}/documents` : 'general');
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

  @Public()
  @Get('download/*')
  async downloadFile(@Req() req: Request, @Res() res: Response) {
    const rawPath = req.params[0] || (req.url.split('/files/download/')[1] || '').split('?')[0];
    if (!rawPath) {
      throw new BadRequestException('File path must be provided');
    }

    const decodedPath = decodeURIComponent(rawPath);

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
