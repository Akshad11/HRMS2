import { SetMetadata } from '@nestjs/common';

export interface AuditOptions {
  action: string;
  resource: string;
}

export const Audit = (options: AuditOptions) => SetMetadata('auditOptions', options);
