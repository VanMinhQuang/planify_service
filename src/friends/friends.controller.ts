import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { AcceptFriendRequestCommand } from './commands/impl/accept-friend-request.command';
import { CreateFriendRequestCommand } from './commands/impl/create-friend-request.command';
import { RejectFriendRequestCommand } from './commands/impl/reject-friend-request.command';
import { CreateFriendRequestDto } from './dto/friend.dto';
import { ListFriendsQuery } from './queries/impl/list-friends.query';

@UseGuards(JwtAuthGuard)
@Controller('friends')
export class FriendsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  list(@CurrentUser() user: CurrentUserPayload) {
    return this.queryBus.execute(new ListFriendsQuery(user.sub));
  }

  @Post('requests')
  createRequest(
    @CurrentUser() user: CurrentUserPayload,
    @Body() dto: CreateFriendRequestDto,
  ) {
    return this.commandBus.execute(
      new CreateFriendRequestCommand(user.sub, dto.addresseeId),
    );
  }

  @Patch('requests/:id/accept')
  accept(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.commandBus.execute(new AcceptFriendRequestCommand(user.sub, id));
  }

  @Patch('requests/:id/reject')
  reject(@CurrentUser() user: CurrentUserPayload, @Param('id') id: string) {
    return this.commandBus.execute(new RejectFriendRequestCommand(user.sub, id));
  }
}
