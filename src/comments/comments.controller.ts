import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { CreatePlanCommentCommand } from './commands/impl/create-plan-comment.command';
import { DeletePlanCommentCommand } from './commands/impl/delete-plan-comment.command';
import { CreatePlanCommentDto } from './dto/comment.dto';
import { ListPlanCommentsQuery } from './queries/impl/list-plan-comments.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/comments')
export class CommentsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.queryBus.execute(new ListPlanCommentsQuery(user.sub, planId));
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: CreatePlanCommentDto,
  ) {
    return this.commandBus.execute(
      new CreatePlanCommentCommand(user.sub, planId, dto.content),
    );
  }

  @Delete(':commentId')
  delete(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.commandBus.execute(
      new DeletePlanCommentCommand(user.sub, planId, commentId),
    );
  }
}
