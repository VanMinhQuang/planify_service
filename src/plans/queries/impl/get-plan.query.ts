export class GetPlanQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
