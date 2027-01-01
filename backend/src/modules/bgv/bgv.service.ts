import {
  Injectable,
  Inject,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import * as nodemailer from 'nodemailer';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../../database/database.service';
import { EncryptionService } from '../../infrastructure/encryption/encryption.service';
import { StorageInterface } from '../../infrastructure/storage/storage.interface';
import { normalizeFileUrl } from '../../shared/utils/file-url.util';
import { isUuid } from '../../shared/utils/uuid.util';

export interface BgvFieldDef {
  key: string;
  label: string;
  type: 'text' | 'date' | 'file';
  section: string;
  required: boolean;
  active: boolean;
}

@Injectable()
export class BgvService {
  constructor(
    private readonly prisma: DatabaseService,
    private readonly encryption: EncryptionService,
    @Inject('StorageInterface') private readonly storageProvider: StorageInterface,
  ) {}

  private hashToken(rawToken: string): string {
    return crypto.createHash('sha256').update(rawToken).digest('hex');
  }

  private buildCandidateUrl(rawToken: string, origin?: string | null): string {
    const cleanOrigin = origin && /^https?:\/\//i.test(origin) ? origin : null;
    const base =
      cleanOrigin ||
      process.env.APP_PUBLIC_URL ||
      process.env.FRONTEND_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      'http://localhost:30003';
    return `${base.replace(/\/$/, '')}/bgv/${rawToken}`;
  }

  private encryptTokenSafe(rawToken: string): string {
    return JSON.stringify(this.encryption.encrypt(rawToken));
  }

  private decryptTokenSafe(encrypted?: string | null): string | null {
    if (!encrypted) return null;
    try {
      const parsed = JSON.parse(encrypted);
      if (parsed?.cipherText && parsed?.iv && parsed?.tag) {
        return this.encryption.decrypt(parsed.cipherText, parsed.iv, parsed.tag);
      }
      return null;
    } catch {
      return null;
    }
  }

  private signCandidateSession(linkId: string, email: string): string {
    const secret = process.env.JWT_SECRET || 'rostryx-bgv-session-secret';
    const payload = Buffer.from(JSON.stringify({ linkId, email, exp: Date.now() + 2 * 3600 * 1000 })).toString('base64url');
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
    return `${payload}.${sig}`;
  }

  private verifyCandidateSession(sessionToken: string | undefined, expectedLinkId: string): boolean {
    if (!sessionToken || !sessionToken.includes('.')) return false;
    try {
      const [payload, sig] = sessionToken.split('.');
      const secret = process.env.JWT_SECRET || 'rostryx-bgv-session-secret';
      const expectedSig = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
      if (sig !== expectedSig) return false;
      const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
      return decoded?.linkId === expectedLinkId && decoded?.exp > Date.now();
    } catch {
      return false;
    }
  }

  private async logAudit(
    tenantId: string,
    userId: string | undefined,
    action: string,
    resource: string,
    resourceId: string,
    oldValues?: any,
    newValues?: any,
  ) {
    await this.prisma.auditLog.create({
      data: {
        tenantId,
        userId: isUuid(userId) ? userId : null,
        action,
        resource,
        resourceId,
        oldValues: oldValues ?? undefined,
        newValues: newValues ?? undefined,
        correlationId: crypto.randomUUID(),
      },
    });
  }

  async listLinks(tenantId: string, origin?: string) {
    if (!isUuid(tenantId)) return [];
    const links = await this.prisma.bgvLink.findMany({
      where: { tenantId },
      include: {
        submissions: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    return links.map((l) => {
      const rawToken = this.decryptTokenSafe(l.tokenEncrypted);
      const isExpired = l.status !== 'Revoked' && l.status !== 'Completed' && l.expiresAt < now;
      return {
        id: l.id,
        candidateName: l.candidateName,
        candidateEmail: l.candidateEmail,
        employeeId: l.employeeId,
        tokenMask: l.tokenMask,
        candidateUrl: rawToken ? this.buildCandidateUrl(rawToken, origin) : null,
        candidatePassword: this.decryptTokenSafe((l as any).passwordEncrypted),
        formTitle: l.formTitle,
        formSchema: l.formSchema,
        status: isExpired && l.status === 'Active' ? 'Expired' : l.status,
        expiresAt: l.expiresAt,
        submittedAt: l.submittedAt,
        lastReRequestedFields: l.lastReRequestedFields,
        reRequestNote: l.reRequestNote,
        submissionsCount: l.submissions.length,
        verifiedCount: l.submissions.filter((s) => s.reviewStatus === 'Verified').length,
        createdAt: l.createdAt,
      };
    });
  }

  async createLink(tenantId: string, userId: string, dto: any, origin?: string) {
    if (!isUuid(tenantId)) throw new BadRequestException('Valid tenantId is required');
    if (!dto?.candidateName?.trim() || !dto?.candidateEmail?.trim()) {
      throw new BadRequestException('Candidate name and email are required');
    }
    const schema: BgvFieldDef[] = Array.isArray(dto.formSchema) ? dto.formSchema.filter((f: any) => f.active !== false) : [];
    if (schema.length === 0) {
      throw new BadRequestException('At least one active form field is required');
    }

    const expiresInDays = Math.max(1, Math.min(90, Number(dto.expiresInDays || 7)));
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : new Date(Date.now() + expiresInDays * 86400000);

    const rawToken = `bgv_${crypto.randomBytes(24).toString('hex')}`;
    const tokenHash = this.hashToken(rawToken);
    const tokenMask = `bgv_****${rawToken.slice(-6)}`;
    const tokenEncrypted = this.encryptTokenSafe(rawToken);

    const rawCustomPwd =
      dto.candidatePassword !== undefined && dto.candidatePassword !== null
        ? String(dto.candidatePassword).trim()
        : '';
    const plainPassword =
      rawCustomPwd.length > 0
        ? rawCustomPwd
        : `Rstx@${crypto.randomBytes(4).toString('hex')}`;
    const passwordHash = await bcrypt.hash(plainPassword, 10);
    const passwordEncrypted = this.encryptTokenSafe(plainPassword);

    const link = await this.prisma.bgvLink.create({
      data: {
        tenantId,
        employeeId: dto.employeeId && isUuid(dto.employeeId) ? dto.employeeId : null,
        candidateName: dto.candidateName.trim(),
        candidateEmail: dto.candidateEmail.trim().toLowerCase(),
        tokenHash,
        tokenMask,
        tokenEncrypted,
        passwordHash,
        passwordEncrypted,
        formTitle: dto.formTitle?.trim() || 'Background Verification & KYC Form',
        formSchema: schema as any,
        status: 'Active',
        expiresAt,
        createdById: isUuid(userId) ? userId : null,
      },
    });

    await this.logAudit(tenantId, userId, 'BGV_LINK_CREATED', 'BgvLink', link.id, undefined, {
      candidateEmail: link.candidateEmail,
      expiresAt: link.expiresAt,
      fields: schema.length,
    });

    const resolvedOrigin = dto.appOrigin || origin;
    let emailResult: any = { emailSent: false };
    if (dto.sendEmail !== false) {
      emailResult = await this.dispatchEmail(
        tenantId,
        link.candidateEmail,
        link.candidateName,
        link.formTitle,
        this.buildCandidateUrl(rawToken, resolvedOrigin),
        expiresAt,
        false,
        undefined,
        undefined,
        plainPassword,
      );
    }

    return {
      ...link,
      candidateUrl: this.buildCandidateUrl(rawToken, resolvedOrigin),
      candidatePassword: plainPassword,
      ...emailResult,
    };
  }

  async updateLink(tenantId: string, userId: string, id: string, dto: { expiresAt?: string; extendDays?: number; status?: string }) {
    const link = await this.prisma.bgvLink.findFirst({ where: { id, tenantId } });
    if (!link) throw new NotFoundException('BGV link not found');

    let nextExpiry = link.expiresAt;
    if (dto.expiresAt) {
      nextExpiry = new Date(dto.expiresAt);
    } else if (dto.extendDays && Number(dto.extendDays) > 0) {
      const base = link.expiresAt > new Date() ? link.expiresAt : new Date();
      nextExpiry = new Date(base.getTime() + Number(dto.extendDays) * 86400000);
    }

    const updated = await this.prisma.bgvLink.update({
      where: { id },
      data: {
        expiresAt: nextExpiry,
        status: dto.status || (dto.extendDays && link.status === 'Expired' ? 'Active' : link.status),
      },
    });

    await this.logAudit(tenantId, userId, 'BGV_LINK_UPDATED', 'BgvLink', id, undefined, {
      expiresAt: updated.expiresAt,
      status: updated.status,
    });

    return updated;
  }

  async deleteLink(tenantId: string, userId: string, id: string) {
    const link = await this.prisma.bgvLink.findFirst({ where: { id, tenantId } });
    if (!link) throw new NotFoundException('BGV link not found');
    await this.prisma.bgvLink.delete({ where: { id } });
    await this.logAudit(tenantId, userId, 'BGV_LINK_DELETED', 'BgvLink', id);
    return { deleted: true };
  }

  async getSubmissions(tenantId: string, linkId: string) {
    const link = await this.prisma.bgvLink.findFirst({
      where: { id: linkId, tenantId },
      include: {
        submissions: {
          where: { deletedAt: null },
          orderBy: [{ version: 'desc' }, { createdAt: 'asc' }],
        },
      },
    });
    if (!link) throw new NotFoundException('BGV link not found');

    const normalized = link.submissions.map((s) => ({
      ...s,
      fileUrl: s.fileUrl ? normalizeFileUrl(s.fileUrl) : null,
    }));

    const versionMap = new Map<number, { version: number; submittedAt: Date; items: any[] }>();
    for (const s of normalized) {
      const v = (s as any).version || 1;
      if (!versionMap.has(v)) {
        versionMap.set(v, { version: v, submittedAt: s.createdAt, items: [] });
      }
      versionMap.get(v)!.items.push(s);
    }
    const versions = Array.from(versionMap.values()).sort((a, b) => b.version - a.version);
    const latestVersion = versions[0]?.version || 1;
    const latestSubmissions = normalized.filter((s: any) => s.isLatest !== false && (s.version || 1) === latestVersion);

    return {
      link: {
        id: link.id,
        candidateName: link.candidateName,
        candidateEmail: link.candidateEmail,
        employeeId: link.employeeId,
        formTitle: link.formTitle,
        formSchema: link.formSchema,
        status: link.status,
        expiresAt: link.expiresAt,
        reRequestNote: link.reRequestNote,
        lastReRequestedFields: link.lastReRequestedFields,
      },
      submissions: latestSubmissions,
      versions,
    };
  }

  async verifySubmission(tenantId: string, userId: string, subId: string, dto: { reviewStatus: 'Verified' | 'Rejected'; rejectionReason?: string }) {
    const sub = await this.prisma.bgvSubmission.findFirst({ where: { id: subId, tenantId, deletedAt: null } });
    if (!sub) throw new NotFoundException('Submission item not found');

    const updated = await this.prisma.bgvSubmission.update({
      where: { id: subId },
      data: {
        reviewStatus: dto.reviewStatus,
        rejectionReason: dto.reviewStatus === 'Rejected' ? dto.rejectionReason || 'Rejected by HR' : null,
        reviewedById: isUuid(userId) ? userId : null,
        reviewedAt: new Date(),
      },
    });

    const allSubs = await this.prisma.bgvSubmission.findMany({
      where: { bgvLinkId: sub.bgvLinkId, tenantId, deletedAt: null },
    });
    if (allSubs.length > 0 && allSubs.every((s) => s.reviewStatus === 'Verified')) {
      await this.prisma.bgvLink.update({ where: { id: sub.bgvLinkId }, data: { status: 'Completed' } });
    }

    return updated;
  }

  async deleteSubmission(tenantId: string, userId: string, subId: string) {
    const sub = await this.prisma.bgvSubmission.findFirst({ where: { id: subId, tenantId, deletedAt: null } });
    if (!sub) throw new NotFoundException('Submission item not found');

    await this.prisma.bgvSubmission.update({
      where: { id: subId },
      data: { deletedAt: new Date() },
    });

    await this.logAudit(tenantId, userId, 'BGV_SUBMISSION_DELETED', 'BgvSubmission', subId, {
      fieldKey: sub.fieldKey,
      fileName: sub.fileName,
    });

    return { deleted: true };
  }

  async reRequestFields(
    tenantId: string,
    userId: string,
    linkId: string,
    dto: { fieldKeys: string[]; reason?: string; extendDays?: number; appOrigin?: string },
    origin?: string,
  ) {
    if (!Array.isArray(dto?.fieldKeys) || dto.fieldKeys.length === 0) {
      throw new BadRequestException('Select at least one field to re-request');
    }
    const link = await this.prisma.bgvLink.findFirst({ where: { id: linkId, tenantId } });
    if (!link) throw new NotFoundException('BGV link not found');

    const extendDays = Math.max(1, Number(dto.extendDays || 5));
    const base = link.expiresAt > new Date() ? link.expiresAt : new Date();
    const newExpiry = new Date(base.getTime() + extendDays * 86400000);

    await this.prisma.bgvSubmission.updateMany({
      where: { bgvLinkId: linkId, tenantId, fieldKey: { in: dto.fieldKeys }, deletedAt: null },
      data: {
        reviewStatus: 'ReRequested',
        rejectionReason: dto.reason || 'Please re-submit this detail/document',
      },
    });

    const updated = await this.prisma.bgvLink.update({
      where: { id: linkId },
      data: {
        status: 'Partially_ReRequested',
        lastReRequestedFields: dto.fieldKeys as any,
        reRequestNote: dto.reason || 'HR requested updated details for the selected fields.',
        expiresAt: newExpiry,
      },
    });

    await this.logAudit(tenantId, userId, 'BGV_FIELDS_REREQUESTED', 'BgvLink', linkId, undefined, {
      fieldKeys: dto.fieldKeys,
      reason: dto.reason,
    });

    const rawToken = this.decryptTokenSafe(updated.tokenEncrypted);
    const candidateUrl = rawToken ? this.buildCandidateUrl(rawToken, dto.appOrigin || origin) : null;
    let emailResult: any = { emailSent: false };
    if (candidateUrl) {
      emailResult = await this.dispatchEmail(
        tenantId,
        updated.candidateEmail,
        updated.candidateName,
        updated.formTitle,
        candidateUrl,
        updated.expiresAt,
        true,
        dto.reason,
        dto.fieldKeys,
      );
    }

    return {
      link: updated,
      candidateUrl,
      ...emailResult,
    };
  }

  async sendLinkEmail(tenantId: string, linkId: string, origin?: string) {
    const link = await this.prisma.bgvLink.findFirst({ where: { id: linkId, tenantId } });
    if (!link) throw new NotFoundException('BGV link not found');
    const rawToken = this.decryptTokenSafe(link.tokenEncrypted);
    if (!rawToken) throw new BadRequestException('Link token unavailable; please create a new link.');

    // Resending unlocks the link for a fresh submission version and extends expiry if needed
    const needsUnlock = ['Submitted', 'Completed', 'Expired'].includes(link.status) || link.expiresAt < new Date();
    const nextExpiry = link.expiresAt < new Date() ? new Date(Date.now() + 7 * 86400000) : link.expiresAt;
    if (needsUnlock) {
      await this.prisma.bgvLink.update({
        where: { id: link.id },
        data: {
          status: link.status === 'Partially_ReRequested' ? 'Partially_ReRequested' : 'Active',
          expiresAt: nextExpiry,
        },
      });
    }

    const candidatePassword = this.decryptTokenSafe((link as any).passwordEncrypted);
    return this.dispatchEmail(
      tenantId,
      link.candidateEmail,
      link.candidateName,
      link.formTitle,
      this.buildCandidateUrl(rawToken, origin),
      nextExpiry,
      link.status === 'Partially_ReRequested',
      link.reRequestNote || undefined,
      Array.isArray(link.lastReRequestedFields) ? (link.lastReRequestedFields as string[]) : undefined,
      candidatePassword,
    );
  }

  async saveToVault(tenantId: string, userId: string, linkId: string, subId?: string) {
    const link = await this.prisma.bgvLink.findFirst({
      where: { id: linkId, tenantId },
      include: {
        submissions: {
          where: {
            deletedAt: null,
            fieldType: 'file',
            ...(subId ? { id: subId } : { isLatest: true }),
          },
        },
      },
    });
    if (!link) throw new NotFoundException('BGV link not found');

    let targetEmployeeId = link.employeeId;
    if (!targetEmployeeId) {
      const matchedEmp = await this.prisma.employee.findFirst({
        where: { tenantId, email: { equals: link.candidateEmail, mode: 'insensitive' } },
        select: { id: true },
      });
      targetEmployeeId = matchedEmp?.id || null;
    }
    if (!targetEmployeeId) {
      throw new BadRequestException(
        `No employee profile found for ${link.candidateEmail}. Create/onboard the employee first so BGV documents can be linked to their Document Vault dossier.`,
      );
    }

    const fileSubs = link.submissions.filter((s) => s.fileUrl);
    if (fileSubs.length === 0) {
      throw new BadRequestException('No uploaded BGV documents found to save.');
    }

    const savedDocs = [];
    for (const sub of fileSubs) {
      const sizeStr = sub.fileSize ? `${(sub.fileSize / 1024).toFixed(1)} KB` : '0 KB';
      const doc = await this.prisma.employeeDocument.create({
        data: {
          tenantId,
          employeeId: targetEmployeeId,
          title: `${link.candidateName} — ${sub.fieldLabel}`,
          category: 'BGV_VERIFICATION',
          subCategory: sub.fieldLabel,
          fileUrl: sub.fileUrl!,
          fileName: sub.fileName || `${sub.fieldKey}.pdf`,
          fileSize: sizeStr,
          mimeType: sub.mimeType || 'application/pdf',
          confidentialityLevel: 'STRICTLY_CONFIDENTIAL_HR',
          verificationStatus: sub.reviewStatus === 'Verified' ? 'VERIFIED' : 'PENDING_REVIEW',
          uploadedById: isUuid(userId) ? userId : undefined,
          verifiedById: sub.reviewStatus === 'Verified' && isUuid(userId) ? userId : undefined,
          verifiedAt: sub.reviewStatus === 'Verified' ? new Date() : undefined,
        },
      });
      savedDocs.push(doc);
    }

    await this.logAudit(tenantId, userId, 'BGV_SAVED_TO_VAULT', 'BgvLink', linkId, undefined, {
      employeeId: targetEmployeeId,
      savedCount: savedDocs.length,
    });

    return { savedCount: savedDocs.length, employeeId: targetEmployeeId };
  }

  private async dispatchEmail(
    tenantId: string,
    toEmail: string,
    candidateName: string,
    formTitle: string,
    candidateUrl: string,
    expiresAt: Date,
    isReRequest: boolean,
    note?: string,
    fields?: string[],
    candidatePassword?: string | null,
  ) {
    try {
      const smtp = await this.prisma.smtpConfig.findUnique({ where: { tenantId } });
      if (!smtp || !smtp.host || !smtp.username || !smtp.password) {
        return { emailSent: false, reason: 'Tenant SMTP not configured; share the copied link directly.' };
      }
      const transporter = nodemailer.createTransport({
        host: smtp.host,
        port: smtp.port || 587,
        secure: smtp.encryption === 'SSL' || (smtp.port || 587) === 465,
        auth: { user: smtp.username, pass: smtp.password },
      });

      const branding = await this.prisma.tenantBranding.findUnique({ where: { tenantId } });
      const companyName = branding?.companyName || 'Rostryx HRMS';

      const subject = isReRequest
        ? `[Action Required] Re-submit BGV Details — ${companyName}`
        : `${formTitle} — ${companyName}`;

      const html = `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="color: #4f46e5;">${companyName} — ${isReRequest ? 'BGV Re-Submission Request' : formTitle}</h2>
          <p>Hi ${candidateName},</p>
          <p>${
            isReRequest
              ? `HR has requested updated information/documents for: <strong>${(fields || []).join(', ')}</strong>.`
              : 'Please complete your Background Verification & KYC details using the secure link below.'
          }</p>
          ${note ? `<p style="background:#fef3c7;padding:12px;border-radius:8px;color:#92400e;"><strong>HR Note:</strong> ${note}</p>` : ''}
          ${candidatePassword ? `<div style="background:#f1f5f9;padding:12px;border-radius:8px;margin:12px 0;font-size:13px;"><strong>Your BGV Login Credentials:</strong><br/>Email: <code>${toEmail}</code><br/>Password: <code>${candidatePassword}</code></div>` : ''}
          <p style="margin: 24px 0;">
            <a href="${candidateUrl}" style="background:#4f46e5;color:#fff;padding:12px 24px;border-radius:8px;text-decoration:none;font-weight:bold;">
              Open BGV Form
            </a>
          </p>
          <p style="font-size: 12px; color: #64748b;">This link expires on ${expiresAt.toDateString()}. Do not share it with anyone.</p>
        </div>
      `;

      await transporter.sendMail({
        from: smtp.fromEmail || smtp.username,
        to: toEmail,
        subject,
        html,
      });

      return { emailSent: true };
    } catch (err: any) {
      return { emailSent: false, reason: err?.message || 'SMTP dispatch failed' };
    }
  }

  // ─── Public Candidate Endpoints ──────────────────────────────────────────
  async loginCandidateStandalone(email: string, password: string) {
    if (!email?.trim() || !password) {
      throw new BadRequestException('Email and password are required');
    }
    const normalizedEmail = email.trim().toLowerCase();
    const links = await this.prisma.bgvLink.findMany({
      where: {
        candidateEmail: normalizedEmail,
        status: { notIn: ['Revoked'] },
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    for (const link of links) {
      if (link.passwordHash && (await bcrypt.compare(password, link.passwordHash))) {
        const rawToken = this.decryptTokenSafe(link.tokenEncrypted);
        const sessionToken = this.signCandidateSession(link.id, normalizedEmail);
        return {
          sessionToken,
          token: rawToken,
          candidateName: link.candidateName,
        };
      }
    }
    throw new ForbiddenException('Invalid BGV email or password, or link expired.');
  }

  async loginCandidateByToken(rawToken: string, email: string, password: string) {
    if (!rawToken || !rawToken.startsWith('bgv_')) {
      throw new NotFoundException('Invalid BGV link');
    }
    const tokenHash = this.hashToken(rawToken.trim());
    const link = await this.prisma.bgvLink.findUnique({ where: { tokenHash } });
    if (!link) throw new NotFoundException('BGV link not found');
    if (link.status === 'Revoked') throw new ForbiddenException('This BGV link has been revoked.');
    if (link.status === 'Submitted' || link.status === 'Completed') {
      throw new ForbiddenException('Your BGV response has already been sent and cannot be submitted again. If you need any changes, please contact HR.');
    }
    if (link.expiresAt < new Date()) throw new ForbiddenException('This BGV link has expired.');

    const normalizedEmail = (email || '').trim().toLowerCase();
    if (normalizedEmail !== link.candidateEmail.toLowerCase()) {
      throw new ForbiddenException('Email does not match this BGV invitation.');
    }
    if (link.passwordHash) {
      const ok = await bcrypt.compare(password || '', link.passwordHash);
      if (!ok) throw new ForbiddenException('Invalid BGV password.');
    }

    const sessionToken = this.signCandidateSession(link.id, link.candidateEmail);
    const formData = await this.getPublicForm(rawToken, sessionToken);
    return { sessionToken, ...formData };
  }

  async getPublicForm(rawToken: string, sessionToken?: string) {
    if (!rawToken || !rawToken.startsWith('bgv_')) {
      throw new NotFoundException('Invalid BGV link');
    }
    const tokenHash = this.hashToken(rawToken.trim());
    const link = await this.prisma.bgvLink.findUnique({ where: { tokenHash } });
    if (!link) throw new NotFoundException('BGV link not found');
    if (link.status === 'Revoked') throw new ForbiddenException('This BGV link has been revoked by HR.');
    if (link.expiresAt < new Date()) throw new ForbiddenException('This BGV link has expired. Please contact HR to extend it.');

    const [branding, tenant, alreadySubmittedCount] = await Promise.all([
      this.prisma.tenantBranding.findUnique({ where: { tenantId: link.tenantId } }),
      this.prisma.tenant.findUnique({ where: { id: link.tenantId }, select: { name: true } }),
      this.prisma.bgvSubmission.count({ where: { bgvLinkId: link.id, deletedAt: null } }),
    ]);

    const requiresAuth = Boolean(link.passwordHash) && !this.verifyCandidateSession(sessionToken, link.id);
    if (requiresAuth) {
      return {
        requiresAuth: true,
        formTitle: link.formTitle,
        status: link.status,
        expiresAt: link.expiresAt,
        companyName: branding?.companyName || tenant?.name || 'Rostryx',
        logoUrl: branding?.logoUrl || null,
        fields: [],
      };
    }

    const allFields = (Array.isArray(link.formSchema) ? link.formSchema : []) as unknown as BgvFieldDef[];
    const reRequestedKeys = Array.isArray(link.lastReRequestedFields) ? (link.lastReRequestedFields as string[]) : [];
    const alreadySubmitted = link.status === 'Submitted' || link.status === 'Completed';
    const activeFields = alreadySubmitted
      ? []
      : link.status === 'Partially_ReRequested' && reRequestedKeys.length > 0
        ? allFields.filter((f) => reRequestedKeys.includes(f.key))
        : allFields;

    return {
      requiresAuth: false,
      alreadySubmitted,
      submittedAt: link.submittedAt,
      candidateName: link.candidateName,
      candidateEmail: link.candidateEmail,
      formTitle: link.formTitle,
      status: link.status,
      expiresAt: link.expiresAt,
      reRequestNote: link.reRequestNote,
      companyName: branding?.companyName || tenant?.name || 'Rostryx',
      logoUrl: branding?.logoUrl || null,
      fields: activeFields,
      alreadySubmittedCount,
    };
  }

  async submitPublicForm(
    rawToken: string,
    bodyFields: Record<string, string>,
    files: Express.Multer.File[],
    sessionToken?: string,
  ) {
    if (!rawToken || !rawToken.startsWith('bgv_')) {
      throw new NotFoundException('Invalid BGV link');
    }
    const tokenHash = this.hashToken(rawToken.trim());
    const link = await this.prisma.bgvLink.findUnique({ where: { tokenHash } });
    if (!link) throw new NotFoundException('BGV link not found');
    if (link.status === 'Revoked') throw new ForbiddenException('This BGV link has been revoked.');
    if (link.status === 'Submitted' || link.status === 'Completed') {
      throw new ForbiddenException('Your BGV response has already been sent and cannot be submitted again. If you need any changes, please contact HR.');
    }
    if (link.expiresAt < new Date()) throw new ForbiddenException('This BGV link has expired.');
    if (link.passwordHash && !this.verifyCandidateSession(sessionToken, link.id)) {
      throw new ForbiddenException('Candidate session expired or invalid. Please log in again.');
    }

    const allFields = (Array.isArray(link.formSchema) ? link.formSchema : []) as unknown as BgvFieldDef[];
    const reRequestedKeys = Array.isArray(link.lastReRequestedFields) ? (link.lastReRequestedFields as string[]) : [];
    const targetFields =
      link.status === 'Partially_ReRequested' && reRequestedKeys.length > 0
        ? allFields.filter((f) => reRequestedKeys.includes(f.key))
        : allFields;

    const allowedMimes = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);
    const fileMap = new Map<string, Express.Multer.File>();
    for (const f of files || []) {
      if (!allowedMimes.has(f.mimetype)) {
        throw new BadRequestException(`Unsupported file type (${f.mimetype}) for ${f.fieldname}. Allowed: PDF, JPG, PNG, WEBP.`);
      }
      fileMap.set(f.fieldname, f);
    }

    const latestAgg = await this.prisma.bgvSubmission.aggregate({
      where: { bgvLinkId: link.id },
      _max: { version: true },
    });
    const nextVersion = (latestAgg._max.version || 0) + 1;

    // Validate required fields before uploading
    const uploadedEntries: Array<{ field: BgvFieldDef; file: Express.Multer.File }> = [];
    const textEntries: Array<{ field: BgvFieldDef; val: string }> = [];

    for (const field of targetFields) {
      if (field.type === 'file') {
        const uploaded = fileMap.get(field.key);
        if (field.required && !uploaded) {
          throw new BadRequestException(`Missing required document: ${field.label}`);
        }
        if (uploaded) uploadedEntries.push({ field, file: uploaded });
      } else {
        const val = (bodyFields?.[field.key] ?? '').toString().trim();
        if (field.required && !val) {
          throw new BadRequestException(`Missing required field: ${field.label}`);
        }
        if (val) textEntries.push({ field, val });
      }
    }

    // Mark previous versions of submitted fields as non-latest
    const submittedKeys = [
      ...uploadedEntries.map((u) => u.field.key),
      ...textEntries.map((t) => t.field.key),
    ];
    if (submittedKeys.length > 0) {
      await this.prisma.bgvSubmission.updateMany({
        where: { bgvLinkId: link.id, fieldKey: { in: submittedKeys }, isLatest: true },
        data: { isLatest: false },
      });
    }

    // Parallel file uploads for fast multi-document submission
    await Promise.all([
      ...uploadedEntries.map(async ({ field, file }) => {
        const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fileUrl = await this.storageProvider.uploadFile(
          file.buffer,
          `tenants/${link.tenantId}/bgv/${link.id}/${Date.now()}_${safeName}`,
          file.mimetype,
        );
        return this.prisma.bgvSubmission.create({
          data: {
            tenantId: link.tenantId,
            bgvLinkId: link.id,
            version: nextVersion,
            isLatest: true,
            fieldKey: field.key,
            fieldLabel: field.label,
            fieldType: 'file',
            fileUrl,
            fileName: file.originalname,
            mimeType: file.mimetype,
            fileSize: file.size,
            reviewStatus: 'Pending',
          },
        });
      }),
      ...textEntries.map(({ field, val }) =>
        this.prisma.bgvSubmission.create({
          data: {
            tenantId: link.tenantId,
            bgvLinkId: link.id,
            version: nextVersion,
            isLatest: true,
            fieldKey: field.key,
            fieldLabel: field.label,
            fieldType: field.type,
            textValue: val,
            reviewStatus: 'Pending',
          },
        }),
      ),
    ]);

    await this.prisma.bgvLink.update({
      where: { id: link.id },
      data: {
        status: 'Submitted',
        submittedAt: new Date(),
        lastReRequestedFields: Prisma.JsonNull,
        reRequestNote: null,
      },
    });

    return { submitted: true, candidateName: link.candidateName, status: 'Submitted' };
  }
}
