export class SetPlanArchiveCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly isArchived: boolean,
  ) {}
}
