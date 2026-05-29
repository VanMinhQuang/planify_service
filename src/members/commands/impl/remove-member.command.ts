export class RemoveMemberCommand {
  constructor(
    public readonly ownerId: string,
    public readonly planId: string,
    public readonly memberUserId: string,
  ) {}
}
