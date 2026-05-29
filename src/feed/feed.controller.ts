import { Controller, Get, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { ListFeedQuery } from './queries/impl/list-feed.query';

@UseGuards(JwtAuthGuard)
@Controller('feed')
export class FeedController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.queryBus.execute(new ListFeedQuery(user.sub));
  }
}
