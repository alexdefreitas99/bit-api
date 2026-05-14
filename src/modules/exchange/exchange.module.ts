import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_CYCLE_DETECTION } from '../../infrastructure/redis/redis.module';
import { MilitaryModule } from '../military/military.module';
import { ExchangeController } from './presentation/controllers/exchange.controller';
import { CycleRankingService } from './application/services/cycle-ranking.service';
import { SubgraphService } from './application/services/subgraph.service';
import { DetectCyclesHandler } from './application/commands/detect-cycles/detect-cycles.handler';
import { ReprocessSubgraphHandler } from './application/commands/reprocess-subgraph/reprocess-subgraph.handler';
import {
  GetCyclesByStatusHandler,
  GetCycleByIdHandler,
  GetCyclesByMilitaryHandler,
} from './application/queries/get-cycles/get-cycles.handler';
import { CYCLE_REPOSITORY } from './infrastructure/repositories/cycle.repository.interface';
import { CycleNeo4jRepository } from './infrastructure/repositories/cycle.neo4j.repository';
import { CycleDetectionWorker } from './infrastructure/workers/cycle-detection.worker';

const CommandHandlers = [DetectCyclesHandler, ReprocessSubgraphHandler];
const QueryHandlers = [
  GetCyclesByStatusHandler,
  GetCycleByIdHandler,
  GetCyclesByMilitaryHandler,
];

@Module({
  imports: [
    CqrsModule,
    MilitaryModule,
    BullModule.registerQueue({ name: QUEUE_CYCLE_DETECTION }),
  ],
  controllers: [ExchangeController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    CycleRankingService,
    SubgraphService,
    CycleDetectionWorker,
    {
      provide: CYCLE_REPOSITORY,
      useClass: CycleNeo4jRepository,
    },
  ],
  exports: [CYCLE_REPOSITORY],
})
export class ExchangeModule {}
