import { Module, Global } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createWinstonLogger } from './winston.logger';

@Global()
@Module({
  providers: [
    {
      provide: 'LoggerService',
      useFactory: (config: ConfigService) => {
        const env = config.get<string>('app.env', 'development');
        return createWinstonLogger(env);
      },
      inject: [ConfigService],
    },
  ],
  exports: ['LoggerService'],
})
export class LoggingModule {}
