export class CreateNoteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly content: string,
  ) {}
}
