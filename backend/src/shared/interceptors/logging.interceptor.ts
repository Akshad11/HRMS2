import { Injectable, NestInterceptor, ExecutionContext, CallHandler, Inject, type LoggerService } from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(@Inject('LoggerService') private readonly logger: LoggerService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest();
    const response = ctx.getResponse();

    const method = request.method;
    const url = request.originalUrl || request.url;
    const correlationId = request.correlationId || 'unknown';
    const tenantId = request.tenantId || 'global';
    const now = Date.now();

    this.logger.log(`--> HTTP ${method} ${url} (Tenant: ${tenantId.slice(0, 8)}, CorrID: ${correlationId.slice(0, 8)})`, 'HTTP');

    return next.handle().pipe(
      tap({
        next: () => {
          const duration = Date.now() - now;
          const statusCode = response.statusCode;
          this.logger.log(`<-- HTTP ${method} ${url} [${statusCode}] +${duration}ms`, 'HTTP');
        },
        error: (error) => {
          const duration = Date.now() - now;
          const statusCode = error?.status || error?.statusCode || 500;
          this.logger.error(`<-- HTTP ${method} ${url} [${statusCode}] +${duration}ms - Error: ${error.message}`, error.stack, 'HTTP');
        },
      }),
    );
  }
}
