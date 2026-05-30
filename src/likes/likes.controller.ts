import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { LikePlanCommand } from './commands/impl/like-plan.command';
import { UnlikePlanCommand } from './commands/impl/unlike-plan.command';
import { GetPlanLikeSummaryQuery } from './queries/impl/get-plan-like-summary.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/likes')
export class LikesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  summary(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.queryBus.execute(new GetPlanLikeSummaryQuery(user.sub, planId));
  }

  @Post()
  like(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.commandBus.execute(new LikePlanCommand(user.sub, planId));
  }

  @Delete()
  unlike(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.commandBus.execute(new UnlikePlanCommand(user.sub, planId));
  }
}
