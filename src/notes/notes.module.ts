import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateNoteHandler } from './commands/handlers/create-note.handler';
import { DeleteNoteHandler } from './commands/handlers/delete-note.handler';
import { UpdateNoteHandler } from './commands/handlers/update-note.handler';
import { NotesController } from './notes.controller';
import { ListNotesHandler } from './queries/handlers/list-notes.handler';

const CommandHandlers = [
  CreateNoteHandler,
  UpdateNoteHandler,
  DeleteNoteHandler,
];
const QueryHandlers = [ListNotesHandler];

@Module({
  imports: [CqrsModule],
  controllers: [NotesController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class NotesModule {}
