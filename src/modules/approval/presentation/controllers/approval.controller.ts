import { Body, Controller, Param, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiTags } from '@nestjs/swagger';
import { CommandBus } from '@nestjs/cqrs';
import { JwtAuthGuard } from '../../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../../common/guards/roles.guard';
import { Roles } from '../../../../common/decorators/roles.decorator';
import { CurrentUser, JwtPayload } from '../../../../common/decorators/current-user.decorator';
import { ApproveCycleCommand } from '../../application/commands/approve-cycle/approve-cycle.command';
import { RejectCycleCommand } from '../../application/commands/reject-cycle/reject-cycle.command';
import { ApproveCycleDto } from '../dto/approve-cycle.dto';
import { RejectCycleDto } from '../dto/reject-cycle.dto';

@ApiTags('approval')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('approval')
export class ApprovalController {
  constructor(private readonly commandBus: CommandBus) {}

  @Patch('cycles/:id/approve')
  @Roles('COMMANDER', 'ADMIN')
  @ApiOkResponse({ description: 'Ciclo aprovado. Militares bloqueados para nova permuta.' })
  async approve(
    @Param('id') id: string,
    @Body() _dto: ApproveCycleDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.commandBus.execute(new ApproveCycleCommand(id, user.sub));
  }

  @Patch('cycles/:id/reject')
  @Roles('COMMANDER', 'ADMIN')
  @ApiOkResponse({ description: 'Ciclo rejeitado. Subgrafo será reprocessado automaticamente.' })
  async reject(
    @Param('id') id: string,
    @Body() dto: RejectCycleDto,
    @CurrentUser() user: JwtPayload,
  ): Promise<void> {
    await this.commandBus.execute(
      new RejectCycleCommand(
        id,
        user.sub,
        dto.reason,
        dto.triggerReprocess ?? true,
      ),
    );
  }
}
