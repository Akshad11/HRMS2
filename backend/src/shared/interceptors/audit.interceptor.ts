import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { AuditService } from '../../infrastructure/audit/audit.service';
import { AuditOptions } from '../decorators/audit.decorator';

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly auditService: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const auditOptions = this.reflector.get<AuditOptions>('auditOptions', context.getHandler());
    if (!auditOptions) {
      return next.handle();
    }

    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const correlationId = request.correlationId || 'unknown';
    const userId = request.user?.id || null;
    const tenantId = request.tenantId || null;
    const ipAddress = request.ip || request.headers['x-forwarded-for'] || null;
    const userAgent = request.headers['user-agent'] || null;

    const oldValues = null;
    const newValues = request.body || null;

    return next.handle().pipe(
      tap(async (data) => {
        if (tenantId) {
          try {
            await this.auditService.log({
              tenantId,
              userId,
              action: auditOptions.action,
              resource: auditOptions.resource,
              resourceId: data?.id || request.params?.id || null,
              oldValues,
              newValues,
              ipAddress,
              userAgent,
              correlationId,
            });
          } catch (error) {
            console.error('Failed to log audit event:', error);
          }
        }
      }),
    );
  }
}
