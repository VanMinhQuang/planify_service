import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CommentsController } from './comments.controller';
import { CreatePlanCommentHandler } from './commands/handlers/create-plan-comment.handler';
import { DeletePlanCommentHandler } from './commands/handlers/delete-plan-comment.handler';
import { LikePlanCommentHandler } from './commands/handlers/like-plan-comment.handler';
import { UnlikePlanCommentHandler } from './commands/handlers/unlike-plan-comment.handler';
import { ListPlanCommentsHandler } from './queries/handlers/list-plan-comments.handler';

const CommandHandlers = [
  CreatePlanCommentHandler,
  DeletePlanCommentHandler,
  LikePlanCommentHandler,
  UnlikePlanCommentHandler,
];
const QueryHandlers = [ListPlanCommentsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [CommentsController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class CommentsModule {}
