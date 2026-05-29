export class CreateInviteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
  ) {}
}
