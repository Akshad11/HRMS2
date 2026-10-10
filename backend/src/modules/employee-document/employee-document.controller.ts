import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  Headers,
  Req,
  UseGuards,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { Request } from 'express';
import { JwtAuthGuard } from '../../shared/guards/jwt-auth.guard';
import { PermissionGuard } from '../../shared/guards/permission.guard';
import { CurrentUser } from '../../shared/decorators/current-user.decorator';
import { Permissions } from '../../shared/decorators/permissions.decorator';
import { isUuid } from '../../shared/utils/uuid.util';
import { EmployeeDocumentService } from './employee-document.service';
import {
  CreateEmployeeDocumentDto,
  VerifyEmployeeDocumentDto,
  AcknowledgeEmployeeDocumentDto,
} from './dto/employee-document.dto';

@Controller('employee-documents')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class EmployeeDocumentController {
  constructor(private readonly service: EmployeeDocumentService) {}

  private resolveTenantId(user: any, headerTenantId?: string): string {
    if (user?.tenantId && isUuid(user.tenantId)) return user.tenantId;
    if (headerTenantId && isUuid(headerTenantId)) return headerTenantId;
    return '';
  }

  private extractClientMeta(req: Request) {
    const forwarded = req.headers['x-forwarded-for'];
    const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0].trim() : req.socket?.remoteAddress) || '127.0.0.1';
    const userAgent = req.headers['user-agent'] || 'Unknown';
    return { ip, userAgent };
  }

  @Get('stats/overview')
  async getStats(
    @CurrentUser() user: any,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.service.getStats(user, tenantId);
  }

  @Get()
  async getDocuments(
    @CurrentUser() user: any,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('employeeId') employeeId?: string,
    @Query('category') category?: string,
    @Query('subCategory') subCategory?: string,
    @Query('confidentialityLevel') confidentialityLevel?: string,
    @Query('verificationStatus') verificationStatus?: string,
    @Query('acknowledgmentStatus') acknowledgmentStatus?: string,
    @Query('search') search?: string,
    @Query('expiringSoon') expiringSoon?: boolean | string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.service.getDocuments(user, tenantId, {
      page,
      limit,
      employeeId,
      category,
      subCategory,
      confidentialityLevel,
      verificationStatus,
      acknowledgmentStatus,
      search,
      expiringSoon,
      sortBy,
      sortOrder,
    });
  }

  @Get('employee/:employeeId')
  async getEmployeeDossier(
    @CurrentUser() user: any,
    @Param('employeeId') employeeId: string,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    return this.service.getEmployeeDossier(user, tenantId, employeeId);
  }

  @Get(':id')
  async getDocumentById(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.getDocumentById(user, tenantId, id, ip, userAgent);
  }

  @Get(':id/download')
  @Permissions('employee_docs.download', 'documents.view', 'legal.manage', 'legal.contracts')
  async downloadDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.downloadDocument(user, tenantId, id, ip, userAgent);
  }

  @Post()
  @Permissions('employee_docs.upload', 'documents.upload', 'legal.manage', 'legal.contracts')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 25 * 1024 * 1024 } }))
  async createDocument(
    @CurrentUser() user: any,
    @Body() dto: CreateEmployeeDocumentDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.createDocument(user, tenantId, dto, ip, userAgent, file);
  }

  @Patch(':id/verify')
  @Permissions('employee_docs.verify', 'legal.manage', 'hr.manage')
  async verifyDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: VerifyEmployeeDocumentDto,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.verifyDocument(user, tenantId, id, dto, ip, userAgent);
  }

  @Post(':id/acknowledge')
  async acknowledgeDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Body() dto: AcknowledgeEmployeeDocumentDto,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.acknowledgeDocument(user, tenantId, id, dto, ip, userAgent);
  }

  @Delete(':id')
  @Permissions('employee_docs.delete', 'documents.delete', 'legal.manage')
  async deleteDocument(
    @CurrentUser() user: any,
    @Param('id') id: string,
    @Req() req: Request,
    @Headers('x-tenant-id') headerTenantId?: string,
  ) {
    const tenantId = this.resolveTenantId(user, headerTenantId);
    const { ip, userAgent } = this.extractClientMeta(req);
    return this.service.deleteDocument(user, tenantId, id, ip, userAgent);
  }
}
