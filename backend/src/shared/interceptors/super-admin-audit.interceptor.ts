import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { DatabaseService } from '../../database/database.service';

@Injectable()
export class SuperAdminAuditInterceptor implements NestInterceptor {
  constructor(private readonly db: DatabaseService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const user = req?.user;
    const method = (req?.method || '').toUpperCase();

    const url: string = req.originalUrl || req.url || '';
    const isSensitiveRead =
      method === 'GET' &&
      ['/employees', '/payroll', '/audit-logs', '/employee-documents', '/files/download'].some((p) =>
        url.includes(p),
      );

    if (!user || (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) && !isSensitiveRead)) {
      return next.handle();
    }

    if (url.includes('/system/audit-events') || url.includes('/auth/login') || url.includes('/auth/refresh')) {
      return next.handle();
    }

    const roles: string[] = Array.isArray(user.roles) ? user.roles : [];
    const isSuperAdmin = roles.includes('super_admin') || user.isRootSeed === true || !user.tenantId;
    if (!isSuperAdmin) {
      return next.handle();
    }

    const sanitizedBody = req.body && typeof req.body === 'object' ? { ...req.body } : undefined;
    if (sanitizedBody) {
      if ('password' in sanitizedBody) sanitizedBody.password = '***';
      if ('adminPassword' in sanitizedBody) sanitizedBody.adminPassword = '***';
    }

    return next.handle().pipe(
      tap(() => {
        this.db.auditLog
          .create({
            data: {
              tenantId: user.tenantId || null,
              userId: user.id,
              action: `SUPER_ADMIN_${method}`,
              resource: url.split('?')[0],
              resourceId: req.params?.id || null,
              newValues: sanitizedBody || null,
              ipAddress: req.ip || req.headers?.['x-forwarded-for'] || null,
              userAgent: req.headers?.['user-agent'] || null,
              correlationId: `sa-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            },
          })
          .catch(() => {});
      }),
    );
  }
}
