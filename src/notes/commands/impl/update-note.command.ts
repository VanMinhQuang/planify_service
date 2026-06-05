import { NoteDto } from '../../dto/note.dto';

export class UpdateNoteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly noteId: string,
    public readonly input: NoteDto,
  ) {}
}
