import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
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
import { v4 as uuidv4 } from 'uuid';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { CurrentUser, JwtPayload } from '../../../../common/decorators/current-user.decorator';
import { CreateMilitaryDto } from '../dto/create-military.dto';
import { UpdateMilitaryDto } from '../dto/update-military.dto';
import { MilitaryResponseDto } from '../dto/military-response.dto';
import { RegisterMilitaryCommand } from '../../application/commands/register-military/register-military.command';
import { RequestTransferCommand } from '../../application/commands/request-transfer/request-transfer.command';
import { GetMilitaryByIdQuery, GetMilitaryQuery } from '../../application/queries/get-military/get-military.query';
import { MilitaryEntity } from '../../domain/entities/military.entity';
import { PaginatedResult } from '../../infrastructure/repositories/military.repository.interface';
import { MilitaryStatusValue } from '../../domain/value-objects/military-status.vo';

@ApiTags('military')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('military')
export class MilitaryController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiCreatedResponse({ type: MilitaryResponseDto })
  async create(
    @Body() dto: CreateMilitaryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.commandBus.execute(
      new RegisterMilitaryCommand(
        uuidv4(),
        dto.name,
        dto.cpf,
        dto.rank,
        dto.seniority,
        dto.specialty,
        dto.currentUnitId,
        dto.desiredUnitId,
        dto.priorityDeclared,
        dto.operationalUrgency,
        dto.operationalRestrictions,
        dto.location,
        user.sub,
      ),
    );
  }

  @Get()
  @ApiOkResponse()
  async findAll(
    @Query('status') status?: MilitaryStatusValue,
    @Query('specialty') specialty?: string,
    @Query('currentUnitId') currentUnitId?: string,
    @Query('location') location?: string,
    @Query('page') page = 1,
    @Query('limit') limit = 20,
  ): Promise<PaginatedResult<MilitaryResponseDto>> {
    const result: PaginatedResult<MilitaryEntity> = await this.queryBus.execute(
      new GetMilitaryQuery(
        { status, specialty, currentUnitId, location },
        { page: Number(page), limit: Number(limit) },
      ),
    );
    return {
      ...result,
      items: result.items.map(MilitaryResponseDto.fromEntity),
    };
  }

  @Get(':id')
  @ApiOkResponse({ type: MilitaryResponseDto })
  async findOne(@Param('id') id: string): Promise<MilitaryResponseDto> {
    const military: MilitaryEntity = await this.queryBus.execute(
      new GetMilitaryByIdQuery(id),
    );
    return MilitaryResponseDto.fromEntity(military);
  }

  @Patch(':id/transfer')
  @ApiOkResponse()
  async requestTransfer(
    @Param('id') id: string,
    @Body() dto: UpdateMilitaryDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    if (dto.desiredUnitId) {
      await this.commandBus.execute(
        new RequestTransferCommand(id, dto.desiredUnitId, user.sub),
      );
    }
  }
}
