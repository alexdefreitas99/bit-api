import {
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { Roles } from '../../../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../../../common/decorators/current-user.decorator';
import { QUEUE_CYCLE_DETECTION } from '../../../../infrastructure/redis/redis.module';
import { JOB_DETECT_ALL } from '../../infrastructure/workers/cycle-detection.worker';
import {
  GetCycleByIdQuery,
  GetCyclesByMilitaryQuery,
  GetCyclesByStatusQuery,
} from '../../application/queries/get-cycles/get-cycles.query';
import { CycleResponseDto, DetectCyclesResponseDto } from '../dto/cycle-response.dto';
import { CycleEntity } from '../../domain/entities/cycle.entity';
import { CycleStatusValue } from '../../domain/value-objects/cycle-status.vo';
import { CyclePaginatedResult } from '../../infrastructure/repositories/cycle.repository.interface';

@ApiTags('exchange')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('exchange')
export class ExchangeController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @InjectQueue(QUEUE_CYCLE_DETECTION) private readonly detectionQueue: Queue,
  ) {}

  @Post('detect')
  @Roles('ADMIN', 'OPERATOR')
  @ApiCreatedResponse({ type: DetectCyclesResponseDto })
  async triggerDetection(
    @CurrentUser() user: JwtPayload,
  ): Promise<DetectCyclesResponseDto> {
    const job = await this.detectionQueue.add(
      JOB_DETECT_ALL,
      { requestedBy: user.sub },
      { attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    );
    return { queued: true, jobId: String(job.id) };
  }

  @Get('cycles')
  @ApiOkResponse()
  async getCycles(
    @Query('status') status: CycleStatusValue = 'PENDING',
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ): Promise<Omit<CyclePaginatedResult, 'items'> & { items: CycleResponseDto[] }> {
    const result: CyclePaginatedResult = await this.queryBus.execute(
      new GetCyclesByStatusQuery(status, {
        page: Number(page),
        limit: Number(limit),
      }),
    );
    return {
      ...result,
      items: result.items.map(CycleResponseDto.fromEntity),
    };
  }

  @Get('cycles/:id')
  @ApiOkResponse({ type: CycleResponseDto })
  async getCycleById(@Param('id') id: string): Promise<CycleResponseDto> {
    const cycle: CycleEntity = await this.queryBus.execute(
      new GetCycleByIdQuery(id),
    );
    return CycleResponseDto.fromEntity(cycle);
  }

  @Get('military/:militaryId/cycles')
  @ApiOkResponse({ type: [CycleResponseDto] })
  async getCyclesByMilitary(
    @Param('militaryId') militaryId: string,
  ): Promise<CycleResponseDto[]> {
    const cycles: CycleEntity[] = await this.queryBus.execute(
      new GetCyclesByMilitaryQuery(militaryId),
    );
    return cycles.map(CycleResponseDto.fromEntity);
  }
}
