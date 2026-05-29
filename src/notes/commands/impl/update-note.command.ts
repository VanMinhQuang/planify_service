export class UpdateNoteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly noteId: string,
    public readonly content: string,
  ) {}
}
