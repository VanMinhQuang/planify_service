import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AcceptFriendRequestHandler } from './commands/handlers/accept-friend-request.handler';
import { CreateFriendRequestHandler } from './commands/handlers/create-friend-request.handler';
import { RejectFriendRequestHandler } from './commands/handlers/reject-friend-request.handler';
import { FriendsController } from './friends.controller';
import { ListFriendsHandler } from './queries/handlers/list-friends.handler';

const CommandHandlers = [
  CreateFriendRequestHandler,
  AcceptFriendRequestHandler,
  RejectFriendRequestHandler,
];
const QueryHandlers = [ListFriendsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [FriendsController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class FriendsModule {}
