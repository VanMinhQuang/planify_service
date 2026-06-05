import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { NotificationsModule } from '../notifications/notifications.module';
import { AcceptInvitationHandler } from './commands/handlers/accept-invitation.handler';
import { CreateInviteHandler } from './commands/handlers/create-invite.handler';
import { DeclineInvitationHandler } from './commands/handlers/decline-invitation.handler';
import { JoinInviteHandler } from './commands/handlers/join-invite.handler';
import { InvitesController } from './invites.controller';
import { GetInvitationHandler } from './queries/handlers/get-invitation.handler';
import { GetInviteHandler } from './queries/handlers/get-invite.handler';
import { ListInvitationsHandler } from './queries/handlers/list-invitations.handler';

const CommandHandlers = [
  CreateInviteHandler,
  JoinInviteHandler,
  AcceptInvitationHandler,
  DeclineInvitationHandler,
];
const QueryHandlers = [
  GetInviteHandler,
  ListInvitationsHandler,
  GetInvitationHandler,
];

@Module({
  imports: [CqrsModule, NotificationsModule],
  controllers: [InvitesController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class InvitesModule {}
