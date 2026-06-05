export class DeletePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
