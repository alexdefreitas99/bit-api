import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CycleEntity } from '../../domain/entities/cycle.entity';
import { CycleStatusValue } from '../../domain/value-objects/cycle-status.vo';

export class CycleResponseDto {
  @ApiProperty() id: string;
  @ApiProperty() memberIds: string[];
  @ApiProperty() score: number;
  @ApiProperty() status: CycleStatusValue;
  @ApiProperty() size: number;
  @ApiProperty() isPartialReprocess: boolean;
  @ApiProperty() parentCycleIds: string[];
  @ApiProperty() detectedAt: Date;
  @ApiPropertyOptional() approvedAt: Date | null;
  @ApiPropertyOptional() rejectedAt: Date | null;
  @ApiPropertyOptional() approvedBy: string | null;
  @ApiPropertyOptional() rejectedBy: string | null;
  @ApiPropertyOptional() rejectionReason: string | null;

  static fromEntity(entity: CycleEntity): CycleResponseDto {
    const dto = new CycleResponseDto();
    dto.id = entity.id;
    dto.memberIds = entity.memberIds;
    dto.score = entity.score;
    dto.status = entity.status;
    dto.size = entity.size;
    dto.isPartialReprocess = entity.isPartialReprocess;
    dto.parentCycleIds = entity.parentCycleIds;
    dto.detectedAt = entity.detectedAt;
    dto.approvedAt = entity.approvedAt;
    dto.rejectedAt = entity.rejectedAt;
    dto.approvedBy = entity.approvedBy;
    dto.rejectedBy = entity.rejectedBy;
    dto.rejectionReason = entity.rejectionReason;
    return dto;
  }
}

export class DetectCyclesResponseDto {
  @ApiProperty() queued: boolean;
  @ApiProperty() jobId: string;
}
