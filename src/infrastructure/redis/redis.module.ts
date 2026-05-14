import { DynamicModule, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RedisConfig } from '../../config/configuration';

export const QUEUE_CYCLE_DETECTION = 'exchange.cycle-detection';
export const QUEUE_AUDIT_EVENTS = 'audit.events';

@Module({})
export class RedisModule {
  static forRootAsync(): DynamicModule {
    return {
      module: RedisModule,
      imports: [
        BullModule.forRootAsync({
          imports: [ConfigModule],
          useFactory: (config: ConfigService) => {
            const redis = config.getOrThrow<RedisConfig>('redis');
            return {
              connection: {
                host: redis.host,
                port: redis.port,
                password: redis.password,
              },
            };
          },
          inject: [ConfigService],
        }),
      ],
      exports: [BullModule],
      global: true,
    };
  }
}
