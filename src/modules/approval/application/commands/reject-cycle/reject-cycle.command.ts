import { ICommand } from '@nestjs/cqrs';

export class RejectCycleCommand implements ICommand {
  constructor(
    public readonly cycleId: string,
    public readonly rejectedBy: string,
    public readonly reason: string,
    public readonly triggerReprocess: boolean = true,
  ) {}
}
