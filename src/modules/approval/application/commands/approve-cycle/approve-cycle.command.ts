import { ICommand } from '@nestjs/cqrs';

export class ApproveCycleCommand implements ICommand {
  constructor(
    public readonly cycleId: string,
    public readonly approvedBy: string,
  ) {}
}
