import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { AuditService } from '../../application/services/audit.service';
import { AuditQueryDto } from '../dto/audit-query.dto';
import { PaginatedAuditResult, AuditEventRecord } from '../../infrastructure/repositories/audit.repository.interface';

@ApiTags('audit')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('audit')
export class AuditController {
  constructor(private readonly auditService: AuditService) {}

  @Get()
  @ApiOkResponse({ description: 'Lista de eventos de auditoria' })
  async query(@Query() dto: AuditQueryDto): Promise<PaginatedAuditResult> {
    return this.auditService.query({
      aggregateId: dto.aggregateId,
      eventType: dto.eventType,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      page: dto.page,
      limit: dto.limit,
    });
  }

  @Get('cycles/:cycleId')
  @ApiOkResponse({ description: 'Histórico completo de um ciclo' })
  async getCycleHistory(
    @Param('cycleId') cycleId: string,
  ): Promise<AuditEventRecord[]> {
    return this.auditService.getCycleHistory(cycleId);
  }

  @Get('military/:militaryId')
  @ApiOkResponse({ description: 'Histórico completo de um militar' })
  async getMilitaryHistory(
    @Param('militaryId') militaryId: string,
  ): Promise<AuditEventRecord[]> {
    return this.auditService.getMilitaryHistory(militaryId);
  }
}
