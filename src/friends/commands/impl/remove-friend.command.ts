export class RemoveFriendCommand {
  constructor(
    public readonly userId: string,
    public readonly friendUserId: string,
  ) {}
}
