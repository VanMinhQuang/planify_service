import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LeavePlanHandler } from './commands/handlers/leave-plan.handler';
import { RemoveMemberHandler } from './commands/handlers/remove-member.handler';
import { UpdateMemberRoleHandler } from './commands/handlers/update-member-role.handler';
import { MembersController } from './members.controller';
import { ListMembersHandler } from './queries/handlers/list-members.handler';

const CommandHandlers = [
  RemoveMemberHandler,
  LeavePlanHandler,
  UpdateMemberRoleHandler,
];
const QueryHandlers = [ListMembersHandler];

@Module({
  imports: [CqrsModule],
  controllers: [MembersController],
  providers: [...CommandHandlers, ...QueryHandlers],
})
export class MembersModule {}
