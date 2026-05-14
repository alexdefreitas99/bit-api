import { ICommand } from '@nestjs/cqrs';

export class RequestTransferCommand implements ICommand {
  constructor(
    public readonly militaryId: string,
    public readonly desiredUnitId: string,
    public readonly actor: string,
  ) {}
}
