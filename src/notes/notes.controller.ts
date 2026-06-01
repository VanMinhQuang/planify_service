import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { CreateNoteCommand } from './commands/impl/create-note.command';
import { DeleteNoteCommand } from './commands/impl/delete-note.command';
import { UpdateNoteCommand } from './commands/impl/update-note.command';
import { NoteDto } from './dto/note.dto';
import { ListNotesQuery } from './queries/impl/list-notes.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/notes')
export class NotesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.queryBus.execute(new ListNotesQuery(user.sub, planId, pagination));
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: NoteDto,
  ) {
    return this.commandBus.execute(
      new CreateNoteCommand(user.sub, planId, dto.content),
    );
  }

  @Patch(':noteId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('noteId') noteId: string,
    @Body() dto: NoteDto,
  ) {
    return this.commandBus.execute(
      new UpdateNoteCommand(user.sub, planId, noteId, dto.content),
    );
  }

  @Delete(':noteId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('noteId') noteId: string,
  ) {
    return this.commandBus.execute(
      new DeleteNoteCommand(user.sub, planId, noteId),
    );
  }
}
