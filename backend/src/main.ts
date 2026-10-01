import * as path from 'path';
import * as dotenv from 'dotenv';

// Load root .env first, fallback to local .env
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });
dotenv.config({ path: path.resolve(process.cwd(), '.env') });

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ConfigService } from '@nestjs/config';
import { VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import helmet from 'helmet';
import compression from 'compression';
import { createGlobalValidationPipe } from './shared/pipes/global-validation.pipe';
import { GlobalExceptionFilter } from './shared/filters/global-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  
  const config = app.get(ConfigService);
  const logger = app.get('LoggerService');
  
  app.useLogger(logger);

  app.use(helmet());
  
  const corsOrigins = config.get<string[]>('app.corsOrigins') || [];
  app.enableCors({
    origin: (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
      if (!origin) {
        return callback(null, true);
      }
      
      if (process.env.NODE_ENV === 'development' && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      if (Array.isArray(corsOrigins) && (corsOrigins.includes(origin) || corsOrigins.includes('*'))) {
        return callback(null, true);
      }

      if (/^https?:\/\/(localhost|127\.0\.0\.1|.*\.payvit\.in|payvit\.in)(:\d+)?$/.test(origin)) {
        return callback(null, true);
      }

      return callback(null, true);
    },
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Origin',
      'X-Requested-With',
      'Content-Type',
      'Accept',
      'Authorization',
      'X-CSRF-Token',
      'X-Tenant-Id',
    ],
    credentials: true,
  });
  
  app.use(compression());

  const rawPrefix = config.get<string>('app.apiPrefix', 'api');
  const apiPrefix = rawPrefix.replace(/\/v1\/?$/, '') || 'api';
  app.setGlobalPrefix(apiPrefix);
  app.enableVersioning({
    type: VersioningType.URI,
    defaultVersion: '1',
  });

  app.useGlobalPipes(createGlobalValidationPipe());
  app.useGlobalFilters(new GlobalExceptionFilter(logger));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Multi-Tenant SaaS API Gateway')
    .setDescription('Backend foundational architecture for Multi-Tenant SaaS applications')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
    
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, document);

  const port = config.get<number>('app.port', 5000);
  await app.listen(port, '0.0.0.0');
  
  logger.log(`Application is running on host '0.0.0.0': http://localhost:${port}/${apiPrefix}/v1`);
  logger.log(`API Swagger documentation is available at: http://localhost:${port}/docs`);
}
bootstrap().catch((err) => {
  console.error('Fatal error during application startup:', err);
  process.exit(1);
});
