import { ICommand } from '@nestjs/cqrs';

export class ReprocessSubgraphCommand implements ICommand {
  constructor(
    public readonly rejectedCycleId: string,
    public readonly requestedBy: string,
  ) {}
}
