import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { PaginationQueryDto } from '../common/pagination/pagination.dto';
import { ListActivityQuery } from './queries/impl/list-activity.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId/activity')
export class ActivityController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  list(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.queryBus.execute(
      new ListActivityQuery(user.sub, planId, pagination),
    );
  }
}
