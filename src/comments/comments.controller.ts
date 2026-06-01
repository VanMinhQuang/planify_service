import { Body, Controller, Delete, Get, Param, Post, Query, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { CreatePlanCommentCommand } from './commands/impl/create-plan-comment.command';
import { DeletePlanCommentCommand } from './commands/impl/delete-plan-comment.command';
import { LikePlanCommentCommand } from './commands/impl/like-plan-comment.command';
import { UnlikePlanCommentCommand } from './commands/impl/unlike-plan-comment.command';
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
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.queryBus.execute(
      new ListPlanCommentsQuery(user.sub, planId, pagination),
    );
  }

  @Post()
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Body() dto: CreatePlanCommentDto,
  ) {
    return this.commandBus.execute(
      new CreatePlanCommentCommand(
        user.sub,
        planId,
        dto.content,
        dto.parentCommentId,
      ),
    );
  }

  @Post(':commentId/likes')
  like(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.commandBus.execute(
      new LikePlanCommentCommand(user.sub, planId, commentId),
    );
  }

  @Delete(':commentId/likes')
  unlike(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('commentId') commentId: string,
  ) {
    return this.commandBus.execute(
      new UnlikePlanCommentCommand(user.sub, planId, commentId),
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
