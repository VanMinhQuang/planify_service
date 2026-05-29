import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateInviteHandler } from './commands/handlers/create-invite.handler';
import { JoinInviteHandler } from './commands/handlers/join-invite.handler';
import { InvitesController } from './invites.controller';
import { GetInviteHandler } from './queries/handlers/get-invite.handler';

const CommandHandlers = [CreateInviteHandler, JoinInviteHandler];
const QueryHandlers = [GetInviteHandler];

@Module({
  imports: [CqrsModule],
  controllers: [InvitesController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class InvitesModule {}
