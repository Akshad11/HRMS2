import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

export interface TenantStore {
  tenantId: string;
}

@Injectable()
export class TenantContextService {
  private static readonly asyncLocalStorage = new AsyncLocalStorage<TenantStore>();

  run(tenantId: string, callback: () => void) {
    TenantContextService.asyncLocalStorage.run({ tenantId }, callback);
  }

  getTenantId(): string | null {
    const store = TenantContextService.asyncLocalStorage.getStore();
    return store ? store.tenantId : null;
  }
}
