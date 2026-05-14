import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class ApproveCycleDto {
  @ApiPropertyOptional({ description: 'Observações do aprovador' })
  @IsOptional()
  @IsString()
  notes?: string;
}
