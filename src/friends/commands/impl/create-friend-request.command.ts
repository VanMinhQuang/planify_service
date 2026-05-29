export class CreateFriendRequestCommand {
  constructor(
    public readonly requesterId: string,
    public readonly addresseeId: string,
  ) {}
}
