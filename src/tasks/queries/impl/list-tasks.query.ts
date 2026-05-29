export class ListTasksQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
