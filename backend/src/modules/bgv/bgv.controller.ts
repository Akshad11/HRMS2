import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Headers,
  UseGuards,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { AnyFilesInterceptor } from '@nestjs/platform-express';
import { BgvService } from './bgv.service';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Public } from '../../shared/decorators/public.decorator';
import { isUuid } from '../../shared/utils/uuid.util';

@Controller('company/bgv')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class BgvController {
  constructor(private readonly bgvService: BgvService) {}

  private resolveTenantId(user: any, headerTenantId?: string): string {
    const isSuperAdmin = Array.isArray(user?.roles) && user.roles.includes('super_admin');
    if (isSuperAdmin && headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    return '';
  }

  private resolveOrigin(reqOrigin?: string, forwardedHost?: string, forwardedProto?: string): string | undefined {
    if (reqOrigin && /^https?:\/\//i.test(reqOrigin)) return reqOrigin;
    if (forwardedHost) return `${forwardedProto || 'https'}://${forwardedHost}`;
    return undefined;
  }

  @Get('links')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async listLinks(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Headers('origin') origin?: string,
    @Headers('x-forwarded-host') fHost?: string,
    @Headers('x-forwarded-proto') fProto?: string,
  ) {
    return this.bgvService.listLinks(this.resolveTenantId(user, headerTenantId), this.resolveOrigin(origin, fHost, fProto));
  }

  @Post('links')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async createLink(
    @CurrentUser() user: any,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Headers('origin') origin?: string,
    @Headers('x-forwarded-host') fHost?: string,
    @Headers('x-forwarded-proto') fProto?: string,
  ) {
    return this.bgvService.createLink(
      this.resolveTenantId(user, headerTenantId),
      user?.id,
      body,
      this.resolveOrigin(origin, fHost, fProto),
    );
  }

  @Patch('links/:id')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async updateLink(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.updateLink(this.resolveTenantId(user, headerTenantId), user?.id, id, body);
  }

  @Delete('links/:id')
  @Permissions('hr.manage', 'employee_docs.delete', 'bgv.manage')
  async deleteLink(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.deleteLink(this.resolveTenantId(user, headerTenantId), user?.id, id);
  }

  @Get('links/:id/submissions')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async getSubmissions(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.getSubmissions(this.resolveTenantId(user, headerTenantId), id);
  }

  @Patch('submissions/:subId/verify')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async verifySubmission(
    @CurrentUser() user: any,
    @Param('subId') subId: string,
    @Body() body: { reviewStatus: 'Verified' | 'Rejected'; rejectionReason?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.verifySubmission(this.resolveTenantId(user, headerTenantId), user?.id, subId, body);
  }

  @Delete('submissions/:subId')
  @Permissions('hr.manage', 'employee_docs.delete', 'bgv.manage')
  async deleteSubmission(
    @CurrentUser() user: any,
    @Param('subId') subId: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.deleteSubmission(this.resolveTenantId(user, headerTenantId), user?.id, subId);
  }

  @Post('links/:id/re-request')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async reRequestFields(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { fieldKeys: string[]; reason?: string; extendDays?: number; appOrigin?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
    @Headers('origin') origin?: string,
    @Headers('x-forwarded-host') fHost?: string,
    @Headers('x-forwarded-proto') fProto?: string,
  ) {
    return this.bgvService.reRequestFields(
      this.resolveTenantId(user, headerTenantId),
      user?.id,
      id,
      body,
      this.resolveOrigin(origin, fHost, fProto),
    );
  }

  @Post('links/:id/send-email')
  @Permissions('hr.manage', 'employee_docs.verify', 'bgv.manage')
  async sendLinkEmail(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Headers('x-tenant-id') headerTenantId?: string,
    @Headers('origin') origin?: string,
    @Headers('x-forwarded-host') fHost?: string,
    @Headers('x-forwarded-proto') fProto?: string,
  ) {
    return this.bgvService.sendLinkEmail(
      this.resolveTenantId(user, headerTenantId),
      id,
      this.resolveOrigin(origin, fHost, fProto),
    );
  }

  @Post('links/:id/save-to-vault')
  @Permissions('hr.manage', 'employee_docs.upload', 'bgv.manage')
  async saveToVault(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() body: { subId?: string },
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    return this.bgvService.saveToVault(
      this.resolveTenantId(user, headerTenantId),
      user?.id,
      id,
      body?.subId,
    );
  }
}

@Controller('public/bgv')
export class PublicBgvController {
  constructor(private readonly bgvService: BgvService) {}

  @Public()
  @Post('login')
  async loginStandalone(@Body() body: { email: string; password: string }) {
    return this.bgvService.loginCandidateStandalone(body?.email, body?.password);
  }

  @Public()
  @Post(':token/login')
  async loginByToken(
    @Param('token') token: string,
    @Body() body: { email: string; password: string },
  ) {
    return this.bgvService.loginCandidateByToken(token, body?.email, body?.password);
  }

  @Public()
  @Get(':token')
  async getPublicForm(
    @Param('token') token: string,
    @Headers('x-bgv-session') sessionToken?: string,
  ) {
    return this.bgvService.getPublicForm(token, sessionToken);
  }

  @Public()
  @Post(':token/submit')
  @UseInterceptors(AnyFilesInterceptor({ limits: { fileSize: 10 * 1024 * 1024 } }))
  async submitPublicForm(
    @Param('token') token: string,
    @Body() body: Record<string, string>,
    @UploadedFiles() files: Express.Multer.File[],
    @Headers('x-bgv-session') sessionToken?: string,
  ) {
    return this.bgvService.submitPublicForm(token, body, files || [], sessionToken);
  }
}
