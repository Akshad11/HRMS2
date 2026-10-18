import { apiClient } from '@/lib/api-client';
import { resolveFileUrl } from '@/lib/file-url';

export interface EmployeeDocumentItem {
  id: string;
  tenantId: string;
  employeeId: string;
  title: string;
  description?: string;
  category: string;
  subCategory?: string;
  fileUrl: string;
  fileName: string;
  fileSize: string;
  mimeType: string;
  confidentialityLevel: 'EMPLOYEE_VISIBLE' | 'MANAGER_AND_HR' | 'STRICTLY_CONFIDENTIAL_HR';
  verificationStatus: 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';
  rejectionReason?: string;
  verifiedById?: string;
  verifiedAt?: string;
  expiresAt?: string;
  issuedAt?: string;
  acknowledgmentStatus: 'NOT_REQUIRED' | 'PENDING_ACK' | 'ACKNOWLEDGED' | 'PENDING_SIGNATURE' | 'SIGNED';
  acknowledgedAt?: string;
  acknowledgedIp?: string;
  version: number;
  tags: string[];
  uploadedById?: string;
  createdAt: string;
  updatedAt: string;
  employee?: {
    id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    email: string;
    avatar?: string;
    department?: { id: string; name: string };
    designation?: { id: string; title: string };
  };
  uploadedBy?: { id: string; email: string };
  verifiedBy?: { id: string; email: string };
  auditLogs?: Array<{
    id: string;
    action: string;
    ipAddress?: string;
    userAgent?: string;
    details?: string;
    createdAt: string;
    user?: { id: string; email: string };
  }>;
}

export interface EmployeeDocumentStats {
  totalDocuments: number;
  pendingVerification: number;
  expiringSoon: number;
  strictlyConfidential: number;
  pendingAck: number;
}

export class EmployeeDocumentApiService {
  static async getStats(): Promise<EmployeeDocumentStats> {
    const res = await apiClient.get('/employee-documents/stats/overview');
    return res.data;
  }

  static async getDocuments(params?: {
    page?: number;
    limit?: number;
    employeeId?: string;
    category?: string;
    subCategory?: string;
    confidentialityLevel?: string;
    verificationStatus?: string;
    acknowledgmentStatus?: string;
    search?: string;
    expiringSoon?: boolean;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }): Promise<{ data: EmployeeDocumentItem[]; meta: { total: number; page: number; limit: number; totalPages: number } }> {
    const res = await apiClient.get('/employee-documents', { params });
    return res.data;
  }

  static async getDocumentById(id: string): Promise<EmployeeDocumentItem> {
    const res = await apiClient.get(`/employee-documents/${id}`);
    return res.data;
  }

  static async getEmployeeDossier(employeeId: string): Promise<{
    employee: any;
    documents: EmployeeDocumentItem[];
    accessSummary: {
      allowedLevels: string[];
      canUpload: boolean;
      canVerify: boolean;
    };
  }> {
    const res = await apiClient.get(`/employee-documents/employee/${employeeId}`);
    return res.data;
  }

  static async uploadRawFile(
    file: File,
    folder?: string,
  ): Promise<{ fileUrl: string; filePath: string; fileName: string; fileSize: string; mimeType: string }> {
    const formData = new FormData();
    formData.append('file', file);
    if (folder) formData.append('folder', folder);
    const res = await apiClient.post('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return {
      ...res.data,
      fileUrl: resolveFileUrl(res.data?.fileUrl),
    };
  }

  static async createDocument(
    payload:
      | FormData
      | (Partial<EmployeeDocumentItem> & { employeeId: string; title: string; category: string; fileUrl?: string }),
  ): Promise<EmployeeDocumentItem> {
    const config = payload instanceof FormData ? { headers: { 'Content-Type': 'multipart/form-data' } } : undefined;
    const res = await apiClient.post('/employee-documents', payload, config);
    return res.data;
  }

  static async verifyDocument(
    id: string,
    payload: { verificationStatus: 'VERIFIED' | 'REJECTED'; rejectionReason?: string },
  ): Promise<EmployeeDocumentItem> {
    const res = await apiClient.patch(`/employee-documents/${id}/verify`, payload);
    return res.data;
  }

  static async acknowledgeDocument(
    id: string,
    payload: { signature?: string; agreementConfirmed?: boolean },
  ): Promise<EmployeeDocumentItem> {
    const res = await apiClient.post(`/employee-documents/${id}/acknowledge`, payload);
    return res.data;
  }

  static async downloadDocument(id: string): Promise<{
    downloadUrl: string;
    fileName: string;
    fileSize: string;
    mimeType: string;
    title: string;
  }> {
    const res = await apiClient.get(`/employee-documents/${id}/download`);
    return {
      ...res.data,
      downloadUrl: resolveFileUrl(res.data?.downloadUrl),
    };
  }

  static async deleteDocument(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete(`/employee-documents/${id}`);
    return res.data;
  }
}
