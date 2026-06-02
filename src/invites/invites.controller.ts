import {
  Body,
  Controller,
  Get,
  Param,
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
import { AcceptInvitationCommand } from './commands/impl/accept-invitation.command';
import { CreateInviteCommand } from './commands/impl/create-invite.command';
import { DeclineInvitationCommand } from './commands/impl/decline-invitation.command';
import { JoinInviteCommand } from './commands/impl/join-invite.command';
import { CreateInviteDto } from './dto/invite.dto';
import { GetInvitationQuery } from './queries/impl/get-invitation.query';
import { GetInviteQuery } from './queries/impl/get-invite.query';
import { ListInvitationsQuery } from './queries/impl/list-invitations.query';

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
    @Body() dto: CreateInviteDto = {},
  ) {
    return this.commandBus.execute(
      new CreateInviteCommand(user.sub, planId, dto.inviteeId, dto.role),
    );
  }

  @Get('invitations')
  listInvitations(
    @CurrentUser() user: CurrentUserPayload,
    @Query() pagination: PaginationQueryDto,
  ) {
    return this.queryBus.execute(
      new ListInvitationsQuery(user.sub, pagination),
    );
  }

  @Get('invitations/:inviteId')
  getInvitation(
    @CurrentUser() user: CurrentUserPayload,
    @Param('inviteId') inviteId: string,
  ) {
    return this.queryBus.execute(new GetInvitationQuery(user.sub, inviteId));
  }

  @Post('invitations/:inviteId/accept')
  acceptInvitation(
    @CurrentUser() user: CurrentUserPayload,
    @Param('inviteId') inviteId: string,
  ) {
    return this.commandBus.execute(
      new AcceptInvitationCommand(user.sub, inviteId),
    );
  }

  @Post('invitations/:inviteId/decline')
  declineInvitation(
    @CurrentUser() user: CurrentUserPayload,
    @Param('inviteId') inviteId: string,
  ) {
    return this.commandBus.execute(
      new DeclineInvitationCommand(user.sub, inviteId),
    );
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
