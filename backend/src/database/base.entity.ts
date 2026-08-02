export abstract class BaseEntity {
  id!: string;
  createdAt!: Date;
  updatedAt!: Date;
  deletedAt!: Date | null;
  createdBy?: string | null;
  updatedBy?: string | null;
}

export abstract class TenantBaseEntity extends BaseEntity {
  tenantId!: string;
}
