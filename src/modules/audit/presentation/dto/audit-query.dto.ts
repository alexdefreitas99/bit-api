import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { AuditEventType } from '../../../../infrastructure/mongodb/schemas/audit-event.schema';

export class AuditQueryDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  aggregateId?: string;

  @ApiPropertyOptional({ enum: ['MilitaryRegistered', 'TransferRequested', 'CycleDetected', 'CycleApproved', 'CycleRejected', 'ReprocessingRequested'] })
  @IsOptional()
  @IsString()
  eventType?: AuditEventType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  page: number = 1;

  @ApiPropertyOptional({ default: 50 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Type(() => Number)
  limit: number = 50;
}
