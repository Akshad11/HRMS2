import { BaseRepository } from './base.repository';
import { DatabaseService } from '../database.service';
import { TenantContextService } from '../../modules/tenant/context/tenant-context.service';

export abstract class BaseTenantRepository<T> extends BaseRepository<T> {
  constructor(
    protected override readonly db: DatabaseService,
    protected override readonly modelName: string,
    protected readonly tenantContext: TenantContextService,
  ) {
    super(db, modelName);
  }

  protected get tenantId(): string {
    const tenantId = this.tenantContext.getTenantId();
    if (!tenantId) {
      throw new Error(`Tenant context missing for query on model ${this.modelName}`);
    }
    return tenantId;
  }
}
