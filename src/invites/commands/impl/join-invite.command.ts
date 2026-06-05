export class JoinInviteCommand {
  constructor(
    public readonly userId: string,
    public readonly code: string,
  ) {}
}
