import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AcceptFriendRequestHandler } from './commands/handlers/accept-friend-request.handler';
import { CreateFriendRequestHandler } from './commands/handlers/create-friend-request.handler';
import { RemoveFriendHandler } from './commands/handlers/remove-friend.handler';
import { RejectFriendRequestHandler } from './commands/handlers/reject-friend-request.handler';
import { FriendsController } from './friends.controller';
import { ListFriendsHandler } from './queries/handlers/list-friends.handler';
import { SearchFriendsHandler } from './queries/handlers/search-friends.handler';

const CommandHandlers = [
  CreateFriendRequestHandler,
  AcceptFriendRequestHandler,
  RejectFriendRequestHandler,
  RemoveFriendHandler,
];
const QueryHandlers = [ListFriendsHandler, SearchFriendsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [FriendsController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class FriendsModule {}
