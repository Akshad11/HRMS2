import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { TenantContextService } from '../../modules/tenant/context/tenant-context.service';
import * as net from 'net';

const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

@Injectable()
export class TenantResolverMiddleware implements NestMiddleware {
  constructor(private readonly tenantContext: TenantContextService) {}

  use(req: Request, res: Response, next: NextFunction) {
    let tenantId = req.headers['x-tenant-id'] as string;
    
    // Fallback: Resolve subdomain only if host is NOT an IP address or localhost
    if (!tenantId && req.headers.host) {
      const hostWithoutPort = req.headers.host.split(':')[0];
      const isIp = net.isIP(hostWithoutPort) !== 0;
      if (!isIp && hostWithoutPort !== 'localhost') {
        const hostParts = hostWithoutPort.split('.');
        if (hostParts.length > 2) {
          tenantId = hostParts[0];
        }
      }
    }
    
    // Fallback: Resolve from query params
    if (!tenantId && req.query.tenantId) {
      tenantId = req.query.tenantId as string;
    }

    if (tenantId && UUID_REGEX.test(tenantId)) {
      // Execute the request pipeline within AsyncLocalStorage scope
      this.tenantContext.run(tenantId, () => {
        // Bind tenantId to request object for decorators/guards access
        (req as any).tenantId = tenantId;
        next();
      });
    } else {
      next();
    }
  }
}
