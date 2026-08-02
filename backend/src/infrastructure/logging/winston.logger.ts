import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';

export const createWinstonLogger = (env: string) => {
  const isProduction = env === 'production' || env === 'staging';

  const formats = [
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss.SSS' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
  ];

  if (isProduction) {
    formats.push(winston.format.json());
  } else {
    formats.push(
      winston.format.colorize({ all: true }),
      winston.format.printf((info: winston.Logform.TransformableInfo & { tenantId?: string; correlationId?: string; context?: string; stack?: string }) => {
        const { timestamp, level, message, context, correlationId, tenantId, stack } = info;
        const contextStr = context ? ` [${context}]` : '';
        const tenantStr = typeof tenantId === 'string' && tenantId !== 'global' ? ` [Tenant: ${tenantId.slice(0, 8)}]` : '';
        const corrStr = typeof correlationId === 'string' && correlationId !== 'unknown' ? ` (CorrID: ${correlationId.slice(0, 8)})` : '';
        const stackStr = stack ? `\n${stack}` : '';
        return `${timestamp} [${level}]${contextStr}${tenantStr}${corrStr}: ${message}${stackStr}`;
      }),
    );
  }

  return WinstonModule.createLogger({
    level: isProduction ? 'info' : 'debug',
    transports: [
      new winston.transports.Console({
        format: winston.format.combine(...formats),
      }),
      new winston.transports.File({
        filename: 'logs/error.log',
        level: 'error',
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
      }),
      new winston.transports.File({
        filename: 'logs/combined.log',
        maxsize: 10485760, // 10MB
        maxFiles: 5,
        format: winston.format.combine(winston.format.timestamp(), winston.format.json()),
      }),
    ],
  });
};
