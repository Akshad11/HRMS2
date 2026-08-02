import { Controller, Get, Res } from '@nestjs/common';
import { HealthCheckService, HealthCheck, HttpHealthIndicator } from '@nestjs/terminus';
import { DatabaseService } from '../../database/database.service';
import { CacheService } from '../../infrastructure/cache/cache.service';
import { Public } from '../../shared/decorators/public.decorator';
import { Response } from 'express';
import * as promClient from 'prom-client';

@Controller('health')
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly db: DatabaseService,
    private readonly cache: CacheService,
  ) {
    // Collect default Prometheus metrics
    promClient.collectDefaultMetrics();
  }

  @Public()
  @Get('liveness')
  @HealthCheck()
  liveness() {
    return { status: 'up' };
  }

  @Public()
  @Get('readiness')
  @HealthCheck()
  async readiness() {
    return this.health.check([
      async () => {
        // Test database availability
        try {
          await this.db.$queryRaw`SELECT 1`;
          return { database: { status: 'up' } };
        } catch {
          return { database: { status: 'down' } };
        }
      },
      async () => {
        // Test cache availability
        try {
          const isAlive = await this.cache.exists('health_check');
          return { cache: { status: 'up' } };
        } catch {
          return { cache: { status: 'down' } };
        }
      },
    ]);
  }

  @Public()
  @Get('metrics')
  async getMetrics(@Res() res: any) {
    res.set('Content-Type', promClient.register.contentType);
    const metrics = await promClient.register.metrics();
    res.end(metrics);
  }
}
export { promClient };
