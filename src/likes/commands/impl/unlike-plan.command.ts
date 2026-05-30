export class UnlikePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
