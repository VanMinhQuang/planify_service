import { NoteDto } from '../../dto/note.dto';

export class CreateNoteCommand {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly input: NoteDto,
  ) {}
}
