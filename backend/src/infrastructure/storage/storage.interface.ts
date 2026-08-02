export interface StorageInterface {
  uploadFile(fileBuffer: Buffer, path: string, mimeType: string): Promise<string>;
  downloadFile(path: string): Promise<Buffer>;
  deleteFile(path: string): Promise<void>;
  getPresignedUrl(path: string, expirySeconds?: number): Promise<string>;
}
