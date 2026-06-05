export class AcceptFriendRequestCommand {
  constructor(
    public readonly userId: string,
    public readonly requestId: string,
  ) {}
}
