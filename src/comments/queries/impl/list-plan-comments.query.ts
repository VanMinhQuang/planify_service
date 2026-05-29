export class ListPlanCommentsQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
