import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';
import { ConfigService } from '@nestjs/config';
import { TenantContextService } from '../modules/tenant/context/tenant-context.service';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private prisma: PrismaClient;
  public client: any;

  constructor(
    private readonly tenantContext: TenantContextService,
    private readonly config: ConfigService,
  ) {
    const databaseUrl = this.config.get<string>('database.url') || process.env.DATABASE_URL;
    this.prisma = new PrismaClient({
      datasources: {
        db: {
          url: databaseUrl,
        },
      },
    });
    const tenantContextRef = this.tenantContext;

    const UUID_REGEX = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;

    // Models that have a deletedAt column (soft-delete)
    const SOFT_DELETE_MODELS = new Set(['Tenant', 'User', 'Role']);

    // Models that are scoped to a tenant via tenantId column
    const TENANT_SCOPED_MODELS = new Set(['User', 'Role', 'AuditLog']);

    this.client = this.prisma.$extends({
      query: {
        $allModels: {
          async $allOperations({ model, operation, args, query }) {
            const tenantId = tenantContextRef.getTenantId();
            const customArgs = args as any;

            // Handle create & createMany separately (they use 'data', never 'where')
            if (['create', 'createMany'].includes(operation)) {
              if (TENANT_SCOPED_MODELS.has(model) && tenantId && UUID_REGEX.test(tenantId)) {
                if (customArgs.data) {
                  if (Array.isArray(customArgs.data)) {
                    customArgs.data = customArgs.data.map((item: any) => ({ ...item, tenantId }));
                  } else {
                    customArgs.data.tenantId = tenantId;
                  }
                }
              }
              return query(customArgs);
            }

            // Operations that use 'where' (findUnique, findFirst, findMany, update, delete, etc.)
            customArgs.where = customArgs.where || {};

            // 1. Soft Delete filter — only for models with deletedAt
            if (
              SOFT_DELETE_MODELS.has(model) &&
              ['findUnique', 'findFirst', 'findMany', 'count', 'aggregate', 'groupBy'].includes(operation)
            ) {
              if (customArgs.where.deletedAt === undefined) {
                customArgs.where.deletedAt = null;
              }
            }

            // 2. Tenancy Isolation — only for models with tenantId column
            if (
              TENANT_SCOPED_MODELS.has(model) &&
              tenantId &&
              UUID_REGEX.test(tenantId) &&
              ['findFirst', 'findMany', 'count', 'aggregate', 'groupBy', 'updateMany', 'deleteMany'].includes(operation)
            ) {
              if (customArgs.where.tenantId === undefined) {
                customArgs.where.OR = [
                  { tenantId: tenantId },
                  { tenantId: null },
                ];
              }
            }

            // 3. Soft Delete interception — only for models with deletedAt
            if (SOFT_DELETE_MODELS.has(model)) {
              if (operation === 'delete') {
                return query({
                  ...customArgs,
                  operation: 'update',
                  args: {
                    where: customArgs.where,
                    data: { deletedAt: new Date() }
                  }
                } as any);
              }
              if (operation === 'deleteMany') {
                return query({
                  ...customArgs,
                  operation: 'updateMany',
                  args: {
                    where: customArgs.where,
                    data: { deletedAt: new Date() }
                  }
                } as any);
              }
            }

            return query(customArgs);
          }
        }
      }
    });


    return new Proxy(this, {
      get(target, prop, receiver) {
        if (prop in target) {
          return Reflect.get(target, prop, receiver);
        }
        return Reflect.get(target.client, prop);
      }
    });
  }

  async onModuleInit() {
    await this.prisma.$connect();
  }

  async onModuleDestroy() {
    await this.prisma.$disconnect();
  }
}
// Add custom interface representation to satisfy TS type checking
export interface DatabaseService extends Omit<PrismaClient, '$connect' | '$disconnect' | '$on' | '$transaction' | '$use' | '$extends'> { }
