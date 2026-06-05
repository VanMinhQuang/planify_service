import { ListNotesQueryDto } from '../../dto/note.dto';

export class ListNotesQuery {
  constructor(
    public readonly userId: string,
    public readonly planId: string,
    public readonly query: ListNotesQueryDto,
  ) {}
}
