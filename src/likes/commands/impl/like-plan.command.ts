export class LikePlanCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
