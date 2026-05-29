export class ListMembersQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
