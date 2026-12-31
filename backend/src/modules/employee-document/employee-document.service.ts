import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Logger,
  Inject,
} from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { isUuid } from '../../shared/utils/uuid.util';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';
import { STORAGE_PROVIDER_TOKEN } from '../../infrastructure/storage/storage-provider.factory';
import { StorageInterface } from '../../infrastructure/storage/storage.interface';
import {
  CreateEmployeeDocumentDto,
  VerifyEmployeeDocumentDto,
  AcknowledgeEmployeeDocumentDto,
} from './dto/employee-document.dto';

@Injectable()
export class EmployeeDocumentService {
  private readonly logger = new Logger(EmployeeDocumentService.name);

  constructor(
    private readonly db: DatabaseService,
    @Inject(STORAGE_PROVIDER_TOKEN)
    private readonly storageProvider: StorageInterface,
  ) {}

  /**
   * Evaluates user's permission and relation to determine permitted confidentiality levels
   */
  async getAllowedConfidentialityLevels(
    user: any,
    tenantId: string,
    targetEmployeeId?: string,
  ): Promise<{
    allowedLevels: string[];
    isFullAdmin: boolean;
    isManager: boolean;
    isSelf: boolean;
    userEmployeeId?: string;
  }> {
    const userRoles = await this.getUserRoles(user.id);
    const userPermissions = await this.getUserPermissions(user.id, userRoles);

    const isFullAdmin =
      userRoles.includes('super_admin') ||
      userRoles.includes('admin') ||
      userPermissions.includes('employee_docs.view_confidential');

    // Find current employee record associated with user
    const currentEmployee = await this.db.employee.findFirst({
      where: { userId: user.id, tenantId, status: { not: 'Terminated' } },
      select: { id: true, managerId: true },
    });

    const userEmployeeId = currentEmployee?.id;

    const hasConfidentialOrVerifyAccess =
      userPermissions.includes('employee_docs.view_confidential') ||
      userPermissions.includes('employee_docs.verify') ||
      userPermissions.includes('hr.manage') ||
      userPermissions.includes('legal.manage') ||
      userRoles.includes('hr_manager') ||
      userRoles.includes('legal_manager');

    if (isFullAdmin || hasConfidentialOrVerifyAccess) {
      return {
        allowedLevels: ['EMPLOYEE_VISIBLE', 'MANAGER_AND_HR', 'STRICTLY_CONFIDENTIAL_HR'],
        isFullAdmin: true,
        isManager: true,
        isSelf: targetEmployeeId ? targetEmployeeId === userEmployeeId : false,
        userEmployeeId,
      };
    }

    const hasViewPerm = userPermissions.includes('employee_docs.view') || userPermissions.includes('legal.contracts');

    let isManager = false;
    let isSelf = false;

    if (targetEmployeeId && userEmployeeId) {
      if (targetEmployeeId === userEmployeeId) {
        isSelf = true;
      } else {
        // Check if current user is the manager of the target employee
        const targetEmp = await this.db.employee.findFirst({
          where: { id: targetEmployeeId, tenantId },
          select: { managerId: true },
        });
        if (targetEmp?.managerId === userEmployeeId) {
          isManager = true;
        }
      }
    }

    if (hasViewPerm) {
      return {
        allowedLevels: ['EMPLOYEE_VISIBLE', 'MANAGER_AND_HR'],
        isFullAdmin: false,
        isManager: true,
        isSelf,
        userEmployeeId,
      };
    }

    if (isManager) {
      return {
        allowedLevels: ['EMPLOYEE_VISIBLE', 'MANAGER_AND_HR'],
        isFullAdmin: false,
        isManager: true,
        isSelf: false,
        userEmployeeId,
      };
    }

    // Default self-only
    return {
      allowedLevels: isSelf ? ['EMPLOYEE_VISIBLE'] : [],
      isFullAdmin: false,
      isManager: false,
      isSelf,
      userEmployeeId,
    };
  }

  /**
   * Get paginated & filtered list of employee documents
   */
  async getDocuments(
    user: any,
    tenantId: string,
    query: {
      page?: number;
      limit?: number;
      employeeId?: string;
      category?: string;
      subCategory?: string;
      confidentialityLevel?: string;
      verificationStatus?: string;
      acknowledgmentStatus?: string;
      search?: string;
      expiringSoon?: boolean | string;
      sortBy?: string;
      sortOrder?: 'asc' | 'desc';
    },
  ) {
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;

    const access = await this.getAllowedConfidentialityLevels(user, tenantId, query.employeeId);

    const where: any = {
      tenantId,
      deletedAt: null,
      confidentialityLevel: { in: access.allowedLevels },
    };

    // If neither admin nor HR with view permission, limit strictly to self or subordinates
    if (!access.isFullAdmin && access.allowedLevels.length === 1 && access.allowedLevels[0] === 'EMPLOYEE_VISIBLE') {
      if (!access.userEmployeeId) {
        return { data: [], meta: { total: 0, page, limit, totalPages: 0 } };
      }
      where.employeeId = access.userEmployeeId;
    } else if (query.employeeId && isUuid(query.employeeId)) {
      where.employeeId = query.employeeId;
    }

    if (query.category && query.category !== 'ALL') {
      where.category = query.category;
    }

    if (query.subCategory && query.subCategory !== 'ALL') {
      where.subCategory = query.subCategory;
    }

    if (query.confidentialityLevel && query.confidentialityLevel !== 'ALL') {
      if (access.allowedLevels.includes(query.confidentialityLevel)) {
        where.confidentialityLevel = query.confidentialityLevel;
      }
    }

    if (query.verificationStatus && query.verificationStatus !== 'ALL') {
      where.verificationStatus = query.verificationStatus;
    }

    if (query.acknowledgmentStatus && query.acknowledgmentStatus !== 'ALL') {
      where.acknowledgmentStatus = query.acknowledgmentStatus;
    }

    if (query.expiringSoon === true || query.expiringSoon === 'true') {
      const now = new Date();
      const in90Days = new Date();
      in90Days.setDate(in90Days.getDate() + 90);
      where.expiresAt = {
        not: null,
        lte: in90Days,
      };
    }

    if (query.search) {
      const q = query.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { fileName: { contains: q, mode: 'insensitive' } },
        {
          employee: {
            OR: [
              { firstName: { contains: q, mode: 'insensitive' } },
              { lastName: { contains: q, mode: 'insensitive' } },
              { employeeId: { contains: q, mode: 'insensitive' } },
              { email: { contains: q, mode: 'insensitive' } },
            ],
          },
        },
      ];
    }

    const orderBy: any = {};
    const sortField = query.sortBy || 'createdAt';
    const sortDir = query.sortOrder === 'asc' ? 'asc' : 'desc';
    orderBy[sortField] = sortDir;

    const [total, documents] = await Promise.all([
      this.db.employeeDocument.count({ where }),
      this.db.employeeDocument.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          employee: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              employeeId: true,
              email: true,
              avatar: true,
              department: { select: { id: true, name: true } },
              designation: { select: { id: true, title: true } },
            },
          },
          uploadedBy: {
            select: { id: true, email: true },
          },
          verifiedBy: {
            select: { id: true, email: true },
          },
        },
      }),
    ]);

    return {
      data: documents.map((doc) => ({
        ...doc,
        fileUrl: normalizeFileUrl(doc.fileUrl),
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Get single document by ID with access check and audit log
   */
  async getDocumentById(user: any, tenantId: string, id: string, ip?: string, userAgent?: string) {
    if (!isUuid(id)) {
      throw new BadRequestException('Invalid document ID format');
    }

    const doc = await this.db.employeeDocument.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            email: true,
            avatar: true,
            department: { select: { id: true, name: true } },
            designation: { select: { id: true, title: true } },
          },
        },
        uploadedBy: { select: { id: true, email: true } },
        verifiedBy: { select: { id: true, email: true } },
        auditLogs: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: {
            user: { select: { id: true, email: true } },
          },
        },
      },
    });

    if (!doc) {
      throw new NotFoundException('Employee document not found');
    }

    const access = await this.getAllowedConfidentialityLevels(user, tenantId, doc.employeeId);

    if (!access.allowedLevels.includes(doc.confidentialityLevel)) {
      throw new ForbiddenException('You do not have clearance to view this confidential dossier');
    }

    // Record VIEW audit log
    await this.recordAuditLog(tenantId, doc.id, user.id, 'VIEW', ip, userAgent, 'Viewed document dossier');

    return {
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    };
  }

  /**
   * Get dossier for specific employee
   */
  async getEmployeeDossier(user: any, tenantId: string, employeeId: string) {
    if (!isUuid(employeeId)) {
      throw new BadRequestException('Invalid employee ID');
    }

    const employee = await this.db.employee.findFirst({
      where: { id: employeeId, tenantId, status: { not: 'Terminated' } },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        employeeId: true,
        email: true,
        avatar: true,
        joiningDate: true,
        status: true,
        department: { select: { id: true, name: true } },
        designation: { select: { id: true, title: true } },
      },
    });

    if (!employee) {
      throw new NotFoundException('Employee not found');
    }

    const access = await this.getAllowedConfidentialityLevels(user, tenantId, employeeId);

    const documents = await this.db.employeeDocument.findMany({
      where: {
        tenantId,
        employeeId,
        deletedAt: null,
        confidentialityLevel: { in: access.allowedLevels },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: { select: { id: true, email: true } },
        verifiedBy: { select: { id: true, email: true } },
      },
    });

    return {
      employee,
      documents: documents.map((d) => ({
        ...d,
        fileUrl: normalizeFileUrl(d.fileUrl),
      })),
      accessSummary: {
        allowedLevels: access.allowedLevels,
        canUpload: access.isFullAdmin || access.isManager || access.isSelf,
        canVerify: access.isFullAdmin,
      },
    };
  }

  private formatBytes(bytes: number, decimals = 1): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }

  /**
   * Upload / Create a new employee document
   */
  async createDocument(
    user: any,
    tenantId: string,
    dto: CreateEmployeeDocumentDto,
    ip?: string,
    userAgent?: string,
    file?: Express.Multer.File,
  ) {
    if (!isUuid(dto.employeeId)) {
      throw new BadRequestException('Invalid employee ID');
    }

    const employee = await this.db.employee.findFirst({
      where: { id: dto.employeeId, tenantId, status: { not: 'Terminated' } },
    });
    if (!employee) {
      throw new NotFoundException('Target employee not found in this company');
    }

    const access = await this.getAllowedConfidentialityLevels(user, tenantId, dto.employeeId);

    // If uploading strictly confidential, verify admin/HR permission
    const reqLevel = dto.confidentialityLevel || 'EMPLOYEE_VISIBLE';
    if (!access.allowedLevels.includes(reqLevel)) {
      throw new ForbiddenException(`You do not have permission to upload ${reqLevel} documents`);
    }

    let fileUrl = dto.fileUrl || '/docs/sample_personnel_letter.pdf';
    let fileName = dto.fileName || 'document.pdf';
    let fileSize = dto.fileSize || '1.2 MB';
    let mimeType = dto.mimeType || 'application/pdf';

    // If actual binary file is uploaded, persist it to STORAGE_LOCAL_PATH or S3
    if (file) {
      const sanitizedFilename = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
      const uniqueFileName = `${Date.now()}-${sanitizedFilename}`;
      const relativeStoragePath = `tenants/${tenantId}/employee-documents/${dto.employeeId}/${uniqueFileName}`;

      await this.storageProvider.uploadFile(file.buffer, relativeStoragePath, file.mimetype);
      fileUrl = normalizeFileUrl(await this.storageProvider.getPresignedUrl(relativeStoragePath));
      fileName = file.originalname;
      fileSize = this.formatBytes(file.size);
      mimeType = file.mimetype;
    } else if (fileUrl) {
      fileUrl = normalizeFileUrl(fileUrl);
    }

    const doc = await this.db.employeeDocument.create({
      data: {
        tenantId,
        employeeId: dto.employeeId,
        title: dto.title,
        description: dto.description || null,
        category: dto.category,
        subCategory: dto.subCategory || null,
        fileUrl,
        fileName,
        fileSize,
        mimeType,
        confidentialityLevel: reqLevel,
        verificationStatus: dto.verificationStatus || 'PENDING_REVIEW',
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        issuedAt: dto.issuedAt ? new Date(dto.issuedAt) : null,
        acknowledgmentStatus: dto.acknowledgmentStatus || 'NOT_REQUIRED',
        tags: dto.tags || [],
        uploadedById: user.id,
      },
      include: {
        employee: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            employeeId: true,
            email: true,
          },
        },
      },
    });

    await this.recordAuditLog(
      tenantId,
      doc.id,
      user.id,
      'UPLOAD',
      ip,
      userAgent,
      `Uploaded ${doc.category} - ${doc.title} (${doc.confidentialityLevel})`,
    );

    return {
      ...doc,
      fileUrl: normalizeFileUrl(doc.fileUrl),
    };
  }

  /**
   * Verify / Reject document
   */
  async verifyDocument(
    user: any,
    tenantId: string,
    id: string,
    dto: VerifyEmployeeDocumentDto,
    ip?: string,
    userAgent?: string,
  ) {
    if (!isUuid(id)) {
      throw new BadRequestException('Invalid document ID');
    }

    const doc = await this.db.employeeDocument.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    const updated = await this.db.employeeDocument.update({
      where: { id },
      data: {
        verificationStatus: dto.verificationStatus,
        rejectionReason: dto.verificationStatus === 'REJECTED' ? dto.rejectionReason || 'Document rejected by reviewer' : null,
        verifiedById: user.id,
        verifiedAt: new Date(),
      },
      include: {
        employee: { select: { id: true, firstName: true, lastName: true, email: true } },
        verifiedBy: { select: { id: true, email: true } },
      },
    });

    const action = dto.verificationStatus === 'VERIFIED' ? 'VERIFY' : 'REJECT';
    await this.recordAuditLog(
      tenantId,
      id,
      user.id,
      action,
      ip,
      userAgent,
      `Marked document as ${dto.verificationStatus}${dto.rejectionReason ? ` Reason: ${dto.rejectionReason}` : ''}`,
    );

    return updated;
  }

  /**
   * Employee signs or acknowledges receipt of document
   */
  async acknowledgeDocument(
    user: any,
    tenantId: string,
    id: string,
    dto: AcknowledgeEmployeeDocumentDto,
    ip?: string,
    userAgent?: string,
  ) {
    if (!isUuid(id)) {
      throw new BadRequestException('Invalid document ID');
    }

    const doc = await this.db.employeeDocument.findFirst({
      where: { id, tenantId, deletedAt: null },
      include: { employee: true },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    // Verify caller is the employee or has administrative override
    const userRoles = await this.getUserRoles(user.id);
    const isAdmin = userRoles.includes('super_admin') || userRoles.includes('admin');
    const isDocOwner = doc.employee?.userId === user.id;

    if (!isDocOwner && !isAdmin) {
      throw new ForbiddenException('Only the assigned employee can acknowledge this document');
    }

    const newStatus = dto.signature ? 'SIGNED' : 'ACKNOWLEDGED';

    const updated = await this.db.employeeDocument.update({
      where: { id },
      data: {
        acknowledgmentStatus: newStatus,
        acknowledgedAt: new Date(),
        acknowledgedIp: ip || '127.0.0.1',
      },
    });

    await this.recordAuditLog(
      tenantId,
      id,
      user.id,
      'ACKNOWLEDGE',
      ip,
      userAgent,
      `Employee acknowledged receipt with status: ${newStatus}`,
    );

    return updated;
  }

  /**
   * Secure download trigger
   */
  async downloadDocument(user: any, tenantId: string, id: string, ip?: string, userAgent?: string) {
    if (!isUuid(id)) {
      throw new BadRequestException('Invalid document ID');
    }

    const doc = await this.db.employeeDocument.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    const access = await this.getAllowedConfidentialityLevels(user, tenantId, doc.employeeId);
    if (!access.allowedLevels.includes(doc.confidentialityLevel)) {
      throw new ForbiddenException('You do not have clearance to download this document');
    }

    await this.recordAuditLog(tenantId, id, user.id, 'DOWNLOAD', ip, userAgent, `Downloaded file: ${doc.fileName}`);

    let downloadUrl = normalizeFileUrl(doc.fileUrl);
    if (downloadUrl && !downloadUrl.startsWith('http://') && !downloadUrl.startsWith('https://') && !downloadUrl.startsWith('/')) {
      downloadUrl = await this.storageProvider.getPresignedUrl(downloadUrl);
    }
    downloadUrl = normalizeFileUrl(downloadUrl);

    return {
      downloadUrl,
      fileName: doc.fileName,
      fileSize: doc.fileSize,
      mimeType: doc.mimeType,
      title: doc.title,
    };
  }

  /**
   * Soft-delete document
   */
  async deleteDocument(user: any, tenantId: string, id: string, ip?: string, userAgent?: string) {
    if (!isUuid(id)) {
      throw new BadRequestException('Invalid document ID');
    }

    const doc = await this.db.employeeDocument.findFirst({
      where: { id, tenantId, deletedAt: null },
    });
    if (!doc) {
      throw new NotFoundException('Document not found');
    }

    await this.db.employeeDocument.update({
      where: { id },
      data: { deletedAt: new Date() },
    });

    try {
      if (doc.fileUrl && !doc.fileUrl.startsWith('http://') && !doc.fileUrl.startsWith('https://')) {
        await this.storageProvider.deleteFile(doc.fileUrl);
      } else if (doc.fileUrl && doc.fileUrl.includes('/files/download/')) {
        const relative = doc.fileUrl.substring(doc.fileUrl.indexOf('/files/download/') + '/files/download/'.length);
        await this.storageProvider.deleteFile(relative);
      }
    } catch (e: any) {
      this.logger.warn(`Could not delete physical file: ${e.message}`);
    }

    await this.recordAuditLog(tenantId, id, user.id, 'DELETE', ip, userAgent, `Deleted document: ${doc.title}`);

    return { success: true, message: 'Document removed from dossier' };
  }

  /**
   * Summary overview stats for dashboard
   */
  async getStats(user: any, tenantId: string) {
    const access = await this.getAllowedConfidentialityLevels(user, tenantId);

    const baseWhere: any = {
      tenantId,
      deletedAt: null,
      confidentialityLevel: { in: access.allowedLevels },
    };

    if (!access.isFullAdmin && access.allowedLevels.length === 1 && access.userEmployeeId) {
      baseWhere.employeeId = access.userEmployeeId;
    }

    const now = new Date();
    const in90Days = new Date();
    in90Days.setDate(in90Days.getDate() + 90);

    const [totalDocuments, pendingVerification, expiringSoon, strictlyConfidential, pendingAck] = await Promise.all([
      this.db.employeeDocument.count({ where: baseWhere }),
      this.db.employeeDocument.count({
        where: { ...baseWhere, verificationStatus: 'PENDING_REVIEW' },
      }),
      this.db.employeeDocument.count({
        where: { ...baseWhere, expiresAt: { not: null, lte: in90Days } },
      }),
      this.db.employeeDocument.count({
        where: { ...baseWhere, confidentialityLevel: 'STRICTLY_CONFIDENTIAL_HR' },
      }),
      this.db.employeeDocument.count({
        where: { ...baseWhere, acknowledgmentStatus: { in: ['PENDING_ACK', 'PENDING_SIGNATURE'] } },
      }),
    ]);

    return {
      totalDocuments,
      pendingVerification,
      expiringSoon,
      strictlyConfidential,
      pendingAck,
    };
  }

  /**
   * Immutable audit logger
   */
  private async recordAuditLog(
    tenantId: string,
    documentId: string,
    userId: string,
    action: string,
    ipAddress?: string,
    userAgent?: string,
    details?: string,
  ) {
    try {
      await this.db.employeeDocumentAuditLog.create({
        data: {
          tenantId,
          documentId,
          userId,
          action,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          details: details || null,
        },
      });
    } catch (err: any) {
      this.logger.error(`Failed to record employee document audit log: ${err.message}`);
    }
  }

  private async getUserRoles(userId: string): Promise<string[]> {
    const userRoles = await this.db.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return userRoles.map((ur) => ur.role.code);
  }

  private async getUserPermissions(userId: string, roleCodes: string[]): Promise<string[]> {
    const perms: string[] = [];
    for (const code of roleCodes) {
      const role = await this.db.role.findFirst({ where: { code } });
      if (!role) continue;
      const rolePerms = await this.db.rolePermission.findMany({
        where: { roleId: role.id },
        include: { permission: true },
      });
      perms.push(...rolePerms.map((rp) => rp.permission.code));
    }

    // Include Department permissions assigned to the Employee
    try {
      const emp = await this.db.employee.findFirst({
        where: { userId },
        include: { department: true },
      });
      if (emp?.department?.permissions && Array.isArray(emp.department.permissions)) {
        perms.push(...(emp.department.permissions as string[]));
      }
    } catch {
      // Fallback if employee record or department is unlinked
    }

    return perms;
  }
}
