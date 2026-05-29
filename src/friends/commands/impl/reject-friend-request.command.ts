export class RejectFriendRequestCommand {
  constructor(
    public readonly userId: string,
    public readonly requestId: string,
  ) {}
}
