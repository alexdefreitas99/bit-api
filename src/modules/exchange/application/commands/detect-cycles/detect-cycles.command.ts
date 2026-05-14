import { ICommand } from '@nestjs/cqrs';

export class DetectCyclesCommand implements ICommand {
  constructor(
    public readonly requestedBy: string,
    public readonly subgraphMilitaryIds?: string[],
    public readonly parentCycleIds?: string[],
  ) {}
}
