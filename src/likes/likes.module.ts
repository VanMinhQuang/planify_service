import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LikePlanHandler } from './commands/handlers/like-plan.handler';
import { UnlikePlanHandler } from './commands/handlers/unlike-plan.handler';
import { LikesController } from './likes.controller';
import { GetPlanLikeSummaryHandler } from './queries/handlers/get-plan-like-summary.handler';

const CommandHandlers = [LikePlanHandler, UnlikePlanHandler];
const QueryHandlers = [GetPlanLikeSummaryHandler];

@Module({
  imports: [CqrsModule],
  controllers: [LikesController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class LikesModule {}
