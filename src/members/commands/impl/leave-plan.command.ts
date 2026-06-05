export class LeavePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
