import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { CreateInviteCommand } from './commands/impl/create-invite.command';
import { JoinInviteCommand } from './commands/impl/join-invite.command';
import { GetInviteQuery } from './queries/impl/get-invite.query';

@UseGuards(JwtAuthGuard)
@Controller()
export class InvitesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('plans/:planId/invites')
  create(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
  ) {
    return this.commandBus.execute(new CreateInviteCommand(user.sub, planId));
  }

  @Get('invites/:code')
  get(@Param('code') code: string) {
    return this.queryBus.execute(new GetInviteQuery(code));
  }

  @Post('invites/:code/join')
  join(@CurrentUser() user: CurrentUserPayload, @Param('code') code: string) {
    return this.commandBus.execute(new JoinInviteCommand(user.sub, code));
  }
}
