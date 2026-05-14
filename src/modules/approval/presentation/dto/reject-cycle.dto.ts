import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RejectCycleDto {
  @ApiProperty({ description: 'Motivo da rejeição pelo comando' })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiPropertyOptional({ default: true, description: 'Disparar reprocessamento automático do subgrafo' })
  @IsOptional()
  @IsBoolean()
  triggerReprocess?: boolean = true;
}
