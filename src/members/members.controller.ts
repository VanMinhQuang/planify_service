import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { LeavePlanCommand } from './commands/impl/leave-plan.command';
import { RemoveMemberCommand } from './commands/impl/remove-member.command';
import { UpdateMemberRoleCommand } from './commands/impl/update-member-role.command';
import { UpdateMemberRoleDto } from './dto/member.dto';
import { ListMembersQuery } from './queries/impl/list-members.query';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId')
export class MembersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get('members')
  list(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.queryBus.execute(new ListMembersQuery(user.sub, planId));
  }

  @Delete('members/:userId')
  remove(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('userId') memberUserId: string,
  ) {
    return this.commandBus.execute(
      new RemoveMemberCommand(user.sub, planId, memberUserId),
    );
  }

  @Patch('members/:userId/role')
  updateRole(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('userId') memberUserId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.commandBus.execute(
      new UpdateMemberRoleCommand(user.sub, planId, memberUserId, dto.role),
    );
  }

  @Post('leave')
  leave(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.commandBus.execute(new LeavePlanCommand(user.sub, planId));
  }
}
