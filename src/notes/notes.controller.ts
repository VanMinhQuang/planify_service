import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { IsString } from 'class-validator';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { NotesService } from './notes.service';

class NoteDto {
  @IsString()
  content!: string;
}

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/notes')
export class NotesController {
  constructor(private readonly notesService: NotesService) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.notesService.list(user.sub, planId);
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: NoteDto,
  ) {
    return this.notesService.create(user.sub, planId, dto.content);
  }

  @Patch(':noteId')
  update(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('noteId') noteId: string,
    @Body() dto: NoteDto,
  ) {
    return this.notesService.update(user.sub, planId, noteId, dto.content);
  }

  @Delete(':noteId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('noteId') noteId: string,
  ) {
    return this.notesService.delete(user.sub, planId, noteId);
  }
}
