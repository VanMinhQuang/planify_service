import { Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import {
  CurrentUser,
  CurrentUserPayload,
} from '../common/auth/current-user.decorator';
import { JwtAuthGuard } from '../common/auth/jwt-auth.guard';
import { MembersService } from './members.service';

@UseGuards(JwtAuthGuard)
@Controller('plans/:planId')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Get('members')
  list(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.membersService.list(user.sub, planId);
  }

  @Delete('members/:userId')
  remove(
    @CurrentUser() user: CurrentUserPayload,
    @Param('planId') planId: string,
    @Param('userId') memberUserId: string,
  ) {
    return this.membersService.remove(user.sub, planId, memberUserId);
  }

  @Post('leave')
  leave(@CurrentUser() user: CurrentUserPayload, @Param('planId') planId: string) {
    return this.membersService.leave(user.sub, planId);
  }
}
