import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

@Injectable()
export class CacheService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private redisClient!: Redis;

  constructor(private readonly config: ConfigService) {}

  onModuleInit() {
    const host = this.config.get<string>('redis.host', '127.0.0.1');
    const port = this.config.get<number>('redis.port', 6379);
    const password = this.config.get<string>('redis.password');
    const db = this.config.get<number>('redis.db', 0);

    this.redisClient = new Redis({
      host,
      port,
      password,
      db,
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      retryStrategy: (times) => {
        return Math.min(times * 200, 3000);
      },
    });

    this.redisClient.on('error', (err) => {
      this.logger.warn(`Redis connection error: ${err.message}`);
    });

    this.redisClient.on('connect', () => {
      this.logger.log('Redis connected successfully');
    });
  }

  async onModuleDestroy() {
    if (this.redisClient) {
      await this.redisClient.quit();
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      const value = await this.redisClient.get(key);
      if (!value) return null;
      try {
        return JSON.parse(value) as T;
      } catch {
        return value as unknown as T;
      }
    } catch (err: any) {
      this.logger.warn(`Cache get failed: ${err.message}`);
      return null;
    }
  }

  async set(key: string, value: any, ttlSeconds?: number): Promise<void> {
    try {
      const stringValue = typeof value === 'object' ? JSON.stringify(value) : String(value);
      if (ttlSeconds) {
        await this.redisClient.set(key, stringValue, 'EX', ttlSeconds);
      } else {
        await this.redisClient.set(key, stringValue);
      }
    } catch (err: any) {
      this.logger.warn(`Cache set failed: ${err.message}`);
    }
  }

  async del(key: string): Promise<void> {
    try {
      await this.redisClient.del(key);
    } catch (err: any) {
      this.logger.warn(`Cache del failed: ${err.message}`);
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      const result = await this.redisClient.exists(key);
      return result === 1;
    } catch (err: any) {
      this.logger.warn(`Cache exists failed: ${err.message}`);
      return false;
    }
  }

  async flushDb(): Promise<void> {
    try {
      await this.redisClient.flushdb();
    } catch (err: any) {
      this.logger.warn(`Cache flushDb failed: ${err.message}`);
    }
  }

  async getKeysByPattern(pattern: string): Promise<string[]> {
    try {
      return await this.redisClient.keys(pattern);
    } catch (err: any) {
      this.logger.warn(`Cache getKeysByPattern failed: ${err.message}`);
      return [];
    }
  }

  async invalidatePattern(pattern: string): Promise<void> {
    try {
      const keys = await this.getKeysByPattern(pattern);
      if (keys.length > 0) {
        await this.redisClient.del(...keys);
      }
    } catch (err: any) {
      this.logger.warn(`Cache invalidatePattern failed: ${err.message}`);
    }
  }
}
