import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { isUuid } from '../../shared/utils/uuid.util';

@Injectable()
export class DocumentAuthorizationService {
  constructor(private readonly db: DatabaseService) {}

  /**
   * Evaluates server-side whether a user can view a document based on tenant isolation,
   * document status (PUBLISHED), and visibility rules:
   * Rule A — Uploader (user is uploadedById)
   * Rule B — Explicit employee target (targetType = EMPLOYEE)
   * Rule C — Group target (targetType = GROUP & user belongs to active DocumentGroup)
   * Rule D — Department target (targetType = DEPARTMENT & user belongs to Department)
   * Rule E — Company-wide (visibilityScope = ALL)
   */
  async canViewDocument(user: { id: string }, documentId: string, tenantId: string): Promise<boolean> {
    if (!isUuid(documentId)) {
      return false;
    }

    const doc = await this.db.document.findFirst({
      where: {
        id: documentId,
        tenantId,
        deletedAt: null,
      },
      include: {
        targets: true,
      },
    });

    if (!doc) {
      return false;
    }

    // Must be PUBLISHED unless user is uploader or has administrative role
    if (doc.status !== 'PUBLISHED' && doc.uploadedById !== user.id) {
      const userRoles = await this.getUserRoles(user.id);
      const isManager = userRoles.some((r) =>
        ['super_admin', 'admin', 'hr_manager', 'legal_manager'].includes(r),
      );
      if (!isManager) {
        return false;
      }
    }

    // Rule E: Company-wide
    if (doc.visibilityScope === 'ALL') {
      return true;
    }

    // Rule A: Uploader access
    if (doc.uploadedById === user.id) {
      return true;
    }

    // Retrieve active employee record for current user in this tenant
    const employee = await this.db.employee.findFirst({
      where: { userId: user.id, tenantId, status: { not: 'Terminated' } },
      include: {
        documentGroupMemberships: {
          include: { group: true },
        },
      },
    });

    if (!employee) {
      return false;
    }

    // Rule B: Explicit employee target
    const isEmployeeTargeted = doc.targets.some(
      (t) => t.targetType === 'EMPLOYEE' && t.targetId === employee.id,
    );
    if (isEmployeeTargeted) return true;

    // Rule C: Group target
    const activeGroupIds = employee.documentGroupMemberships
      .filter((m) => m.group && m.group.status === 'ACTIVE' && !m.group.deletedAt)
      .map((m) => m.groupId);

    const isGroupTargeted = doc.targets.some(
      (t) => t.targetType === 'GROUP' && activeGroupIds.includes(t.targetId),
    );
    if (isGroupTargeted) return true;

    // Rule D: Department target
    if (employee.departmentId) {
      const isDeptTargeted = doc.targets.some(
        (t) => t.targetType === 'DEPARTMENT' && t.targetId === employee.departmentId,
      );
      if (isDeptTargeted) return true;
    }

    return false;
  }

  async canDownloadDocument(user: { id: string }, documentId: string, tenantId: string): Promise<boolean> {
    return this.canViewDocument(user, documentId, tenantId);
  }

  async canManageDocument(user: { id: string }, documentId: string, tenantId: string): Promise<boolean> {
    if (!isUuid(documentId)) {
      return false;
    }

    const doc = await this.db.document.findFirst({
      where: { id: documentId, tenantId, deletedAt: null },
    });
    if (!doc) return false;

    if (doc.uploadedById === user.id) return true;

    const userRoles = await this.getUserRoles(user.id);
    if (
      userRoles.some((r) =>
        ['super_admin', 'admin', 'hr_manager', 'legal_manager'].includes(r),
      )
    ) {
      return true;
    }

    const userPerms = await this.getUserPermissions(user.id, tenantId);
    return userPerms.some((p) =>
      ['*', 'admin.full_access', 'documents.manage', 'documents.delete'].includes(
        p.replace(/^tenant\./, ''),
      ),
    );
  }

  async canDeleteDocument(user: { id: string }, documentId: string, tenantId: string): Promise<boolean> {
    if (!isUuid(documentId)) {
      return false;
    }

    const doc = await this.db.document.findFirst({
      where: { id: documentId, tenantId, deletedAt: null },
    });
    if (!doc) return false;

    if (doc.uploadedById === user.id) return true;

    const userRoles = await this.getUserRoles(user.id);
    if (
      userRoles.some((r) =>
        ['super_admin', 'admin', 'hr_manager', 'legal_manager'].includes(r),
      )
    ) {
      return true;
    }

    const userPerms = await this.getUserPermissions(user.id, tenantId);
    return userPerms.some((p) =>
      ['*', 'admin.full_access', 'documents.delete', 'documents.manage'].includes(
        p.replace(/^tenant\./, ''),
      ),
    );
  }

  private async getUserRoles(userId: string): Promise<string[]> {
    const userRoles = await this.db.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    return userRoles.map((ur) => ur.role.code);
  }

  private async getUserPermissions(userId: string, tenantId: string): Promise<string[]> {
    const permissions: string[] = [];
    const userRoles = await this.db.userRole.findMany({
      where: { userId },
      include: { role: true },
    });
    for (const ur of userRoles) {
      const rps = await this.db.rolePermission.findMany({
        where: { roleId: ur.roleId },
        include: { permission: true },
      });
      rps.forEach((rp) => permissions.push(rp.permission.code));
    }

    const emp = await this.db.employee.findFirst({
      where: { userId, tenantId },
      include: { department: true },
    });
    if (emp?.department?.permissions && Array.isArray(emp.department.permissions)) {
      permissions.push(...(emp.department.permissions as string[]));
    }

    return permissions;
  }
}
