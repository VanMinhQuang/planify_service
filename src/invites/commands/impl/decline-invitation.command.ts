export class DeclineInvitationCommand {
  constructor(
    public readonly userId: string,
    public readonly inviteId: string,
  ) {}
}
