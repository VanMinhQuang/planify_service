export class GetInvitationQuery {
  constructor(
    public readonly userId: string,
    public readonly inviteId: string,
  ) {}
}
