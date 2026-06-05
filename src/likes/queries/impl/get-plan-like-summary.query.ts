export class GetPlanLikeSummaryQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
