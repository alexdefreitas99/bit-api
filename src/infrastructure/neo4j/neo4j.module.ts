import { DynamicModule, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { NEO4J_CONFIG, Neo4jService } from './neo4j.service';
import { Neo4jConfig } from '../../config/configuration';

@Module({})
export class Neo4jModule {
  static forRootAsync(): DynamicModule {
    return {
      module: Neo4jModule,
      imports: [ConfigModule],
      providers: [
        {
          provide: NEO4J_CONFIG,
          useFactory: (config: ConfigService): Neo4jConfig =>
            config.getOrThrow<Neo4jConfig>('neo4j'),
          inject: [ConfigService],
        },
        Neo4jService,
      ],
      exports: [Neo4jService],
      global: true,
    };
  }
}
