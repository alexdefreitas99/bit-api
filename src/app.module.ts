import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './config/configuration';
import { Neo4jModule } from './infrastructure/neo4j/neo4j.module';
import { MongodbModule } from './infrastructure/mongodb/mongodb.module';
import { RedisModule } from './infrastructure/redis/redis.module';
import { MilitaryModule } from './modules/military/military.module';
import { ExchangeModule } from './modules/exchange/exchange.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { AuditModule } from './modules/audit/audit.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    Neo4jModule.forRootAsync(),
    MongodbModule,
    RedisModule.forRootAsync(),
    MilitaryModule,
    ExchangeModule,
    ApprovalModule,
    AuditModule,
  ],
})
export class AppModule {}
