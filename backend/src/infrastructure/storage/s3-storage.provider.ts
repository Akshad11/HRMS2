import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { StorageInterface } from './storage.interface';
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

@Injectable()
export class S3StorageProvider implements StorageInterface, OnModuleInit {
  private s3Client!: S3Client;
  private bucket!: string;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const region = this.config.get<string>('storage.s3.region', 'us-east-1');
    const endpoint = this.config.get<string>('storage.s3.endpoint');
    const accessKeyId = this.config.get<string>('storage.s3.accessKeyId');
    const secretAccessKey = this.config.get<string>('storage.s3.secretAccessKey');
    this.bucket = this.config.get<string>('storage.s3.bucket', '');

    const clientConfig: any = { region };
    if (endpoint) {
      clientConfig.endpoint = endpoint;
      clientConfig.forcePathStyle = true; // Required for MinIO / LocalStack
    }
    if (accessKeyId && secretAccessKey) {
      clientConfig.credentials = { accessKeyId, secretAccessKey };
    }

    this.s3Client = new S3Client(clientConfig);
  }

  async uploadFile(fileBuffer: Buffer, filePath: string, mimeType: string): Promise<string> {
    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: filePath,
      Body: fileBuffer,
      ContentType: mimeType,
    });
    
    await this.s3Client.send(command);
    return filePath;
  }

  async downloadFile(filePath: string): Promise<Buffer> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: filePath,
    });
    
    const response = await this.s3Client.send(command);
    if (!response.Body) {
      throw new Error(`S3 download returned empty body for key: ${filePath}`);
    }
    
    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  async deleteFile(filePath: string): Promise<void> {
    const command = new DeleteObjectCommand({
      Bucket: this.bucket,
      Key: filePath,
    });
    
    await this.s3Client.send(command);
  }

  async getPresignedUrl(filePath: string, expirySeconds = 3600): Promise<string> {
    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: filePath,
    });
    
    return getSignedUrl(this.s3Client, command, { expiresIn: expirySeconds });
  }
}
