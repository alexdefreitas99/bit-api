import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { BullModule } from '@nestjs/bullmq';
import { QUEUE_CYCLE_DETECTION } from '../../infrastructure/redis/redis.module';
import { MilitaryModule } from '../military/military.module';
import { ExchangeModule } from '../exchange/exchange.module';
import { ApprovalController } from './presentation/controllers/approval.controller';
import { ApproveCycleHandler } from './application/commands/approve-cycle/approve-cycle.handler';
import { RejectCycleHandler } from './application/commands/reject-cycle/reject-cycle.handler';

const CommandHandlers = [ApproveCycleHandler, RejectCycleHandler];

@Module({
  imports: [
    CqrsModule,
    MilitaryModule,
    ExchangeModule,
    BullModule.registerQueue({ name: QUEUE_CYCLE_DETECTION }),
  ],
  controllers: [ApprovalController],
  providers: [...CommandHandlers],
})
export class ApprovalModule {}
