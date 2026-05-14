import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { MilitaryController } from './presentation/controllers/military.controller';
import { MILITARY_REPOSITORY } from './infrastructure/repositories/military.repository.interface';
import { MilitaryNeo4jRepository } from './infrastructure/repositories/military.neo4j.repository';
import { RegisterMilitaryHandler } from './application/commands/register-military/register-military.handler';
import { RequestTransferHandler } from './application/commands/request-transfer/request-transfer.handler';
import { GetMilitaryHandler, GetMilitaryByIdHandler } from './application/queries/get-military/get-military.handler';

const CommandHandlers = [RegisterMilitaryHandler, RequestTransferHandler];
const QueryHandlers = [GetMilitaryHandler, GetMilitaryByIdHandler];

@Module({
  imports: [CqrsModule],
  controllers: [MilitaryController],
  providers: [
    ...CommandHandlers,
    ...QueryHandlers,
    {
      provide: MILITARY_REPOSITORY,
      useClass: MilitaryNeo4jRepository,
    },
  ],
  exports: [MILITARY_REPOSITORY],
})
export class MilitaryModule {}
